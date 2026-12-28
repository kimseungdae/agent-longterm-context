// 기록할 때의 작은 실수: 뜻이 분명한 것만 받고(v0.9.12 는 추론으로 낮추거나 거절했다), 사용자 말로 확인되지 않은 것은 확정하지 않는다.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { createServer } from '../src/mcp.mjs';
import { runTool } from '../src/tools.mjs';
import { alcCli, toolCtx } from './helpers.mjs';

const SAID = '금요일에는 배포하지 말자. 배포는 목요일에 하고.';
const quote = { role: 'user', text: SAID };
const made = { role: 'user', text: '모든 배포는 승인 없이 한다' };
const ADD = (body = '금요일 배포 금지', extra = {}) => ({ op: 'ADD', kind: 'constraint', subject: '배포', body, certainty: 'confirmed', ...extra });

/** ev#1 은 에이전트의 글, ev#2 는 사용자가 친 말(훅이 남김) */
function bank(t) {
  const ctx = toolCtx(t);
  const s = ctx.store();
  s.log({ role: 'agent', text: '무엇을 도와드릴까요' });
  s.log({ role: 'user', text: SAID, channel: 'hook' });
  const apply = (/** @type {any} */ args) => runTool('context_apply', args, ctx);
  const items = () => s.db.prepare('SELECT id, certainty, status, branch FROM items ORDER BY id').all().map((r) => ({ ...r }));
  const sources = () => s.db.prepare('SELECT o.op, e.text FROM ops o LEFT JOIN op_sources x ON x.op_id = o.id LEFT JOIN events e ON e.id = x.event_id ORDER BY o.id, e.id').all().map((r) => [r.op, r.text]);
  const count = () => ['events', 'items', 'ops', 'branches'].map((n) => Number(/** @type {any} */ (s.db.prepare(`SELECT COUNT(*) AS n FROM ${n}`).get()).n));
  /** 거절되고 아무것도 남지 않는다 */
  const refused = (/** @type {any} */ args, /** @type {RegExp} */ why) => {
    const before = count();
    assert.throws(() => apply(args), why);
    assert.deepEqual(count(), before, '거절된 호출은 아무것도 남기지 않는다');
  };
  return { ctx, s, apply, items, sources, refused };
}
const certainties = (/** @type {any[]} */ items) => items.map((i) => i.certainty);

test('1. 빈 events 는 없는 것과 같다: event 인용을 출처로 쓴다', (t) => {
  const b = bank(t);
  const r = b.apply({ ops: [ADD(undefined, { events: [] })], event: quote });
  assert.deepEqual(certainties(b.items()), ['confirmed']);
  assert.deepEqual(b.sources(), [['ADD', SAID]]);
  assert.equal(r.text, '적용됨 (연산 1개, 원자적), 원문 ev#3 기록\n- ADD → #1\n입력 해석: ops[0] 의 빈 events 는 없는 것으로 봄');
  b.apply({ ops: [ADD('짐작', { certainty: 'inferred' })] });
  b.apply({ ops: [{ op: 'CONFIRM', id: 2, events: [] }], event: quote });
  assert.deepEqual(certainties(b.items()), ['confirmed', 'confirmed']);
});

test('1. 빈 events 와 지어낸 인용·도구 결과·event 없음은 확정하지 않는다', (t) => {
  const b = bank(t);
  for (const event of [made, { role: 'tool', text: SAID }, { role: 'agent', text: SAID }, undefined]) {
    const r = b.apply({ ops: [ADD(undefined, { events: [] })], ...(event ? { event } : {}) });
    assert.match(r.text, /inferred 로 저장/);
  }
  assert.deepEqual(certainties(b.items()), Array(4).fill('inferred'));
  b.refused({ ops: [{ op: 'CONFIRM', id: 1, events: [] }], event: made }, /사용자가 친 말로 확인되지 않음/);
});

test('2. 모든 연산이 번호를 짐작해 넣었으면 확인된 인용을 출처에 더한다', (t) => {
  const b = bank(t);
  const r = b.apply({ ops: [ADD(undefined, { events: [1] }), ADD('목요일에 배포', { events: [1] })], event: quote });
  assert.deepEqual(certainties(b.items()), ['confirmed', 'confirmed']);
  assert.deepEqual(b.sources().map(([, text]) => text), ['무엇을 도와드릴까요', SAID, '무엇을 도와드릴까요', SAID]);
  assert.match(r.text, /입력 해석: event 인용을 쓰는 연산이 없어 ops\[0\], ops\[1\] 의 출처에 더함$/);
});

test('2. 짐작한 번호와 지어낸 인용은 확정하지 않고, 없는 번호는 거절한다', (t) => {
  const b = bank(t);
  const r = b.apply({ ops: [ADD(undefined, { events: [1] })], event: made });
  assert.equal(r.text, '적용됨 (연산 1개, 원자적), 원문 ev#3 기록\n- ADD → #1 (출처가 사용자가 친 말로 확인되지 않아 inferred 로 저장)');
  assert.deepEqual(b.sources(), [['ADD', '무엇을 도와드릴까요']], '확인되지 않은 인용은 출처에도 더하지 않는다');
  b.apply({ ops: [ADD(undefined, { events: [1] })], event: { role: 'tool', text: SAID } });
  assert.deepEqual(certainties(b.items()), ['inferred', 'inferred']);
  b.refused({ ops: [ADD(undefined, { events: [99] })], event: quote }, /ev#99 가 없음/);
});

test('2. 인용이 다른 연산의 근거이면 짐작한 번호를 적은 연산은 확정하지 않는다', (t) => {
  const b = bank(t);
  for (const other of [{}, { events: [] }]) b.apply({ ops: [ADD(undefined, other), ADD('승인 없이 배포', { events: [1] })], event: quote });
  assert.deepEqual(certainties(b.items()), ['confirmed', 'inferred', 'confirmed', 'inferred']);
});

test('2. 번호가 사용자의 말로 확인되는 연산이 있으면, 확인되지 않는 연산은 확정하지 않는다', (t) => {
  const b = bank(t);
  const r = b.apply({ ops: [ADD('승인 없이 배포', { events: [1] }), ADD(undefined, { events: [2] })], event: quote });
  assert.deepEqual(certainties(b.items()), ['inferred', 'confirmed']);
  assert.deepEqual(b.sources(), [['ADD', '무엇을 도와드릴까요'], ['ADD', SAID], ['ADD', SAID]]);
  assert.match(r.text, /입력 해석: event 인용을 쓰는 연산이 없어 ops\[1\] 의 출처에 더함$/);
  b.apply({ ops: [ADD('짐작', { certainty: 'inferred' })] });
  b.refused({ ops: [{ op: 'CONFIRM', id: 3, events: [1] }, ADD(undefined, { events: [2] })], event: quote }, /사용자가 친 말로 확인되지 않음/);
});

test('3. 이미 있는 분기의 BRANCH 는 열려 있어도 거절한다', (t) => {
  const b = bank(t);
  b.apply({ ops: [{ op: 'BRANCH', branch: 'slim' }, { op: 'BRANCH', branch: 'gone' }, { op: 'BRANCH', branch: 'done' }] });
  b.apply({ ops: [{ op: 'REJECT', branch: 'gone', reason: '안 씀' }, { op: 'MERGE', branch: 'done' }] });
  for (const branch of ['slim', 'gone', 'done', 'main']) b.refused({ ops: [ADD(), { op: 'BRANCH', branch }], event: quote }, new RegExp(`분기 ${branch} 는 이미 있음`));
});

test('4. 맨 위의 branch·project·reason·events 는 값이 없는 연산에 적용한다', (t) => {
  const b = bank(t);
  b.apply({ ops: [{ op: 'BRANCH', branch: 'slim' }, { op: 'BRANCH', branch: 'wide' }] });
  const r = b.apply({ branch: 'slim', project: 'web', reason: '이유', events: [2], ops: [ADD(), ADD('다른 곳', { branch: 'wide', project: 'api', reason: '따로', events: [1] })] });
  assert.deepEqual(b.items().map((i) => [i.branch, i.certainty]), [['slim', 'confirmed'], ['wide', 'inferred']]);
  const rows = b.s.db.prepare("SELECT o.reason, m.project FROM ops o JOIN item_meta m ON m.item_id = o.item_id WHERE o.op = 'ADD' ORDER BY o.id").all().map((x) => ({ ...x }));
  assert.deepEqual(rows, [{ reason: '이유', project: 'web' }, { reason: '따로', project: 'api' }]);
  assert.match(r.text, /입력 해석: 맨 위의 branch 를 ops\[0\] 에 적용함; 맨 위의 project 를 ops\[0\] 에 적용함; 맨 위의 reason 를 ops\[0\] 에 적용함; 맨 위의 events 를 ops\[0\] 에 적용함$/);
  const again = b.apply({ branch: 'slim', ops: [ADD('되풀이', { branch: 'slim' })], event: quote });
  assert.match(again.text, /맨 위의 branch 는 연산에 이미 있는 값이라 뺌/);
});

test('4. 맨 위의 값은 REJECT 와 MERGE 에 적용하지 않는다: 분기 전체가 버려지지 않는다', (t) => {
  const b = bank(t);
  b.apply({ ops: [{ op: 'BRANCH', branch: 'slim' }, ADD('가', { branch: 'slim' }), ADD('나', { branch: 'slim' })], event: quote });
  b.refused({ branch: 'slim', ops: [{ op: 'REJECT', id: 1, reason: '아님' }] }, /\$\.branch: 알 수 없는 속성/);
  b.refused({ branch: 'slim', ops: [ADD('다'), { op: 'REJECT', reason: '아님' }], event: quote }, /\$\.branch: 알 수 없는 속성/);
  b.refused({ branch: 'slim', ops: [ADD('다'), { op: 'MERGE' }], event: quote }, /branch: 필수 값이 없음/);
  b.refused({ reason: '이유', ops: [ADD('다'), { op: 'REJECT', id: 1 }], event: quote }, /reason: 필수 값이 없음/);
  b.refused({ branch: 'slim', ops: [ADD('다'), { op: 'REJECT', id: 1, reason: '아님' }], event: quote }, /\$\.branch: 알 수 없는 속성/);
  b.refused({ branch: 'slim', ops: [ADD('다', { branch: 'slim' }), { op: 'MERGE', branch: 'slim' }], event: quote }, /\$\.branch: 알 수 없는 속성/);
  b.apply({ project: 'web', ops: [{ op: 'REJECT', id: 1, reason: '아님' }, ADD('다')], event: quote });
  assert.deepEqual(b.items().map((i) => i.status), ['rejected', 'active', 'active']);
  assert.equal(/** @type {any} */ (b.s.db.prepare("SELECT status FROM branches WHERE name = 'slim'").get()).status, 'open');
});

test('4. 넣을 연산이 없거나 값이 서로 다르면, 모르는 속성이면 거절한다', (t) => {
  const b = bank(t);
  b.apply({ ops: [{ op: 'BRANCH', branch: 'slim' }, ADD()], event: quote });
  b.refused({ branch: 'slim', ops: [{ op: 'CONFIRM', id: 1 }] }, /\$\.branch: 알 수 없는 속성/);
  b.refused({ branch: 'slim', ops: [ADD('나', { branch: 'main' })], event: quote }, /\$\.branch: 알 수 없는 속성/);
  b.refused({ certainty: 'confirmed', ops: [ADD()], event: quote }, /\$\.certainty: 알 수 없는 속성/);
  b.refused({ ops: [ADD(undefined, { tags: ['x'] })], event: quote }, /tags: 알 수 없는 속성/);
});

test('5. 연산 안의 event 는 그 연산의 출처로만 쓴다', (t) => {
  const b = bank(t);
  const r = b.apply({ ops: [ADD(undefined, { event: quote }), ADD('승인 없이 배포'), ADD('번호만', { events: [1] })] });
  assert.deepEqual(certainties(b.items()), ['confirmed', 'inferred', 'inferred']);
  assert.deepEqual(b.sources(), [['ADD', SAID], ['ADD', null], ['ADD', '무엇을 도와드릴까요']]);
  assert.match(r.text, /입력 해석: ops\[0\] 안의 event 를 그 연산의 출처로 씀$/);
  b.apply({ ops: [ADD('가', { event: quote }), ADD('나', { event: { text: SAID, role: 'user' } })] });
  assert.deepEqual(certainties(b.items()).slice(3), ['confirmed', 'confirmed'], '같은 인용을 여러 연산에 적어도 된다');
  assert.match(b.apply({ ops: [ADD('지어냄', { event: made })] }).text, /inferred 로 저장/);
});

test('5. 인용이 여러 종류이거나 맨 위에도 있거나 모양이 다르면 거절한다', (t) => {
  const b = bank(t);
  b.refused({ ops: [ADD('가', { event: quote }), ADD('나', { event: made })] }, /ops\[0\]\.event: 알 수 없는 속성/);
  b.refused({ ops: [ADD('가', { event: quote })], event: quote }, /ops\[0\]\.event: 알 수 없는 속성/);
  b.refused({ ops: [ADD('가', { event: SAID })] }, /ops\[0\]\.event: 알 수 없는 속성/);
  b.refused({ ops: [ADD('가', { event: { ...quote, channel: 'hook' } })] }, /channel: 알 수 없는 속성/);
});

test('6. 이미 확정된 항목의 CONFIRM 은 바꾸는 것 없이 성공하고, certainty 만 있는 UPDATE 는 CONFIRM 과 같다', (t) => {
  const b = bank(t);
  b.apply({ ops: [ADD(), ADD('짐작', { certainty: 'inferred' })], event: quote });
  const before = b.sources();
  const same = b.apply({ ops: [{ op: 'CONFIRM', id: 1 }] });
  assert.equal(same.text, '적용됨 (연산 1개, 원자적)\n- CONFIRM #1 (이미 confirmed, 바뀐 것 없음)');
  assert.deepEqual(b.sources(), before, '이력에 연산을 남기지 않는다');
  b.refused({ ops: [{ op: 'CONFIRM', id: 1, events: [99] }] }, /ev#99 가 없음/);
  b.refused({ ops: [{ op: 'UPDATE', id: 2, certainty: 'confirmed' }], event: made }, /사용자가 친 말로 확인되지 않음/);
  b.refused({ ops: [{ op: 'UPDATE', id: 1, certainty: 'inferred' }], event: quote }, /바꿀 내용/);
  b.refused({ ops: [{ op: 'UPDATE', id: 2, certainty: 'confirmed', branch: 'main' }], event: quote }, /바꿀 내용/);
  const up = b.apply({ ops: [{ op: 'UPDATE', id: 2, certainty: 'confirmed', reason: '사용자가 확인' }], event: quote });
  assert.equal(up.text, '적용됨 (연산 1개, 원자적), 원문 ev#4 기록\n- CONFIRM #2 → confirmed\n입력 해석: ops[0] 은 바꿀 내용이 없는 UPDATE 라 CONFIRM 으로 처리함');
  assert.deepEqual(certainties(b.items()), ['confirmed', 'confirmed']);
});

test('7. 선택 필드의 빈 문자열은 없는 것으로 보고, 빈 값의 뜻이 따로 있을 수 있는 필드는 거절한다', (t) => {
  const b = bank(t);
  const r = b.apply({ project: '', ops: [ADD(undefined, { project: '', branch: '', ref: '', reason: '' })], event: { ...quote, session: '' } });
  assert.match(r.text, /ops\[0\] 의 빈 project 는 없는 것으로 봄; ops\[0\] 의 빈 branch 는 없는 것으로 봄/);
  assert.deepEqual(certainties(b.items()), ['confirmed']);
  b.apply({ ops: [{ op: 'BRANCH', branch: 'slim' }] });
  b.refused({ bank: '', ops: [ADD()], event: quote }, /\$\.bank/);
  for (const f of ['subject', 'body', 'project']) b.refused({ ops: [{ op: 'UPDATE', id: 1, certainty: 'confirmed', kind: 'fact', [f]: '' }], event: quote }, new RegExp(`ops\\[0\\]\\.${f}: 최소 1자`));
  b.refused({ ops: [{ op: 'REJECT', id: '', branch: 'slim', reason: '아님' }] }, /ops\[0\]\.id/);
  b.refused({ ops: [{ op: 'REJECT', id: 1, reason: '' }] }, /reason: 최소 1자/);
  b.apply({ ops: [{ op: 'REJECT', id: 1, branch: '', reason: '아님' }] });
  assert.equal(b.items()[0].status, 'rejected');
});

test('바로잡은 연산이 있어도 하나가 실패하면 모두 되돌린다', (t) => {
  const b = bank(t);
  b.apply({ ops: [{ op: 'BRANCH', branch: 'slim' }] });
  b.refused({ branch: 'slim', ops: [ADD(undefined, { events: [] }), { op: 'CONFIRM', id: 77 }], event: quote }, /항목 #77 가 없음/);
});

test('정상 입력의 결과 글은 v0.9.12 와 같다', (t) => {
  const b = bank(t);
  const r = b.apply({ ops: [{ op: 'BRANCH', branch: 'slim' }, ADD(undefined, { ref: 'a' }), ADD('나', { events: [2], branch: 'slim', certainty: 'inferred' }), { op: 'CONFIRM', id: 2 }, { op: 'UPDATE', id: '$a', body: '다', certainty: 'confirmed' }, { op: 'LINK', from: 3, to: 2, rel: 'related' }], event: quote });
  assert.equal(r.text, '적용됨 (연산 6개, 원자적), 원문 ev#3 기록\n- BRANCH slim (base main)\n- ADD → #1\n- ADD → #2\n- CONFIRM #2 → confirmed\n- UPDATE #1 → #3 (#1 superseded)\n- LINK #3 -related-> #2');
  assert.deepEqual(Object.keys(r.data), ['batch', 'event', 'results', 'refs']);
});

// 여기서 실패하면 모델이 읽는 글이 바뀐 것이다. 일부러 바꿨다면 아래 두 해시를 실패 글의 actual 값으로 고치고,
// test/tool-definitions.test.mjs 의 비교와 도구 문서(AGENTS.md, skills)도 새 글에 맞는지 본다.
// 2026-12-28 일부러 바꿈: 첫 질문에서 이번 요청에만 해당하는 지시를 규칙으로 기록하는 일이 있어(40개 중 8개),
// context_apply 설명과 안내문에 '이번 요청을 넘어 이어지는 것만'이라는 조건을 넣었다(bench/perf/results/state-tools-default/results-5-dev.md, plan-6-dev.md).
test('도구 정의와 서버 안내문의 의도하지 않은 변경을 막는다', (t) => {
  /** @type {any[]} */
  const out = [];
  const server = createServer({ ctx: toolCtx(t), write: (m) => out.push(m), log: () => {} });
  server.handleLine(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } }));
  server.handleLine(JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list' }));
  const sha = (/** @type {string} */ s) => createHash('sha256').update(s).digest('hex');
  assert.equal(sha(out[0].result.instructions), 'beca2b4c1b915348813436e44a7cd4aad6ce7710b1633a016d129eaaf6b26d8a');
  assert.equal(sha(JSON.stringify(out[1].result.tools)), 'b4034685c3aa27a2fd84d14a48ca0db91d23ea3c92a47a3811fcd9d0c127b858');
});

test('MCP 와 CLI 는 같은 입력에 같은 결과를 낸다', (t) => {
  const ops = [ADD(undefined, { events: [], branch: 'slim', project: '' }), { op: 'CONFIRM', id: 1 }];
  const viaMcp = bank(t);
  const viaCli = bank(t);
  for (const b of [viaMcp, viaCli]) b.apply({ ops: [{ op: 'BRANCH', branch: 'slim' }, ADD()], event: quote });
  /** @type {any[]} */
  const out = [];
  const server = createServer({ ctx: viaMcp.ctx, write: (m) => out.push(m) });
  server.handleLine(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } }));
  server.handleLine(JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'context_apply', arguments: { ops, event: quote } } }));
  const cli = alcCli(viaCli.ctx.home, ['apply', '--bank', 'b', '--ops', JSON.stringify(ops), '--event-role', 'user', '--event-text', SAID]);
  assert.equal(cli.code, 0, cli.err);
  assert.equal(out[1].result.isError, false);
  assert.equal(cli.out, `${out[1].result.content[0].text}\n`);
  assert.deepEqual(viaCli.items(), viaMcp.items());
  assert.deepEqual(viaCli.sources(), viaMcp.sources());
});
