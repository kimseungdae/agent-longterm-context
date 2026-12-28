// holds_for: 모델이 이번 요청에만 해당한다고 고른 ADD·UPDATE 는 저장하지 않고 성공으로 답한다. 필드가 없는 호출은 전과 같다.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runTool } from '../src/tools.mjs';
import { alcCli, toolCtx } from './helpers.mjs';

const WHY = '이번 요청에만 해당하므로 저장하지 않았다. 다시 보내지 않아도 된다';
const SAID = '가격은 아직 넣지 마. 우리는 금요일에 배포 안 해.';
const quote = { role: 'user', text: SAID };
const ADD = (body, extra = {}) => ({ op: 'ADD', kind: 'constraint', subject: body, body, certainty: 'confirmed', ...extra });
const once = { holds_for: 'this_request_only' };
const lasting = { holds_for: 'other_requests' };

function bank(t) {
  const ctx = toolCtx(t);
  const s = ctx.store();
  const apply = (/** @type {any} */ args) => runTool('context_apply', args, ctx);
  const bodies = () => s.db.prepare('SELECT body FROM items ORDER BY id').all().map((r) => r.body);
  const count = () => ['events', 'items', 'ops', 'links', 'branches'].map((n) => Number(/** @type {any} */ (s.db.prepare(`SELECT COUNT(*) AS n FROM ${n}`).get()).n));
  return { ctx, s, apply, bodies, count };
}

test('이번 요청에만 해당하면 항목도 인용도 남기지 않고 성공으로 답한다', (t) => {
  const b = bank(t);
  const before = b.count();
  const r = b.apply({ ops: [ADD('가격 제외', once)], event: quote });
  assert.equal(r.text, `처리됨: ${WHY}\n- ADD 저장하지 않음 (ops[0])`);
  assert.deepEqual(r.data.results, []);
  assert.deepEqual(b.count(), before);
});

test('다른 요청에서도 유효하거나 필드가 없거나 비어 있으면 전과 같이 저장한다', (t) => {
  const b = bank(t);
  const plain = b.apply({ ops: [ADD('가')], event: quote });
  const marked = b.apply({ ops: [ADD('나', lasting)], event: quote });
  b.apply({ ops: [ADD('다', { holds_for: '' })], event: quote });
  assert.deepEqual(b.bodies(), ['가', '나', '다']);
  assert.equal(plain.text, '적용됨 (연산 1개, 원자적), 원문 ev#1 기록\n- ADD → #1');
  assert.equal(marked.text, '적용됨 (연산 1개, 원자적), 원문 ev#2 기록\n- ADD → #2');
  assert.deepEqual(Object.keys(marked.data), Object.keys(plain.data));
});

test('섞여 있으면 해당하는 연산만 빼고 나머지를 저장한다', (t) => {
  const b = bank(t);
  const r = b.apply({ ops: [ADD('가격 제외', once), ADD('금요일 배포 금지', lasting)], event: quote });
  assert.deepEqual(b.bodies(), ['금요일 배포 금지']);
  assert.match(r.text, /^적용됨 \(연산 1개, 원자적\), 원문 ev#1 기록\n- ADD → #1\n- ADD 저장하지 않음 \(ops\[0\]\)\n/);
  assert.ok(r.text.includes(WHY));
});

test('UPDATE 도 빼고, 뺀 항목을 $ref 로 가리키는 뒤 연산도 함께 뺀다', (t) => {
  const b = bank(t);
  b.apply({ ops: [ADD('처음')], event: quote });
  b.apply({ ops: [{ op: 'UPDATE', id: 1, body: '이번만', certainty: 'confirmed', ...once }], event: quote });
  const r = b.apply({ ops: [ADD('빠짐', { ref: 'a', ...once }), { op: 'UPDATE', id: '$a', body: '빠짐 2', certainty: 'inferred', ref: 'b' }, { op: 'LINK', from: 1, to: '$b', rel: 'related' }, ADD('남음')] });
  assert.deepEqual(b.bodies(), ['처음', '남음']);
  assert.equal(r.data.left.length, 3);
});

test('연산 안에 적은 인용은 그 연산이 빠지면 남기지 않고, 다른 연산을 확정하지도 않는다', (t) => {
  const b = bank(t);
  b.s.log({ role: 'user', text: SAID, channel: 'hook' });
  const r = b.apply({ ops: [ADD('가격 제외', { ...once, event: quote }), ADD('금요일 배포 금지', lasting)] });
  assert.equal(r.data.event, null);
  assert.equal(b.s.db.prepare('SELECT certainty FROM items').get().certainty, 'inferred');
  b.apply({ ops: [ADD('가격 제외', once), ADD('금요일 배포 금지', { ...lasting, event: quote })] });
  assert.equal(b.s.db.prepare('SELECT certainty FROM items WHERE id = 2').get().certainty, 'confirmed');
});

test('오류는 호출에 적힌 번호로 알리고, 남은 연산은 하나도 반영하지 않는다', (t) => {
  const b = bank(t);
  const before = b.count();
  assert.throws(() => b.apply({ ops: [ADD('빠짐', once), ADD('나'), { op: 'CONFIRM', id: 99 }], event: quote }), /^\S*Error.*ops\[2\] CONFIRM/s);
  assert.deepEqual(b.count(), before);
  assert.throws(() => b.apply({ ops: [ADD('나', { holds_for: 'maybe' })] }), /holds_for/);
});

test('바꿀 내용이 없는 UPDATE 는 holds_for 가 있어도 CONFIRM 과 같고, 이번 요청에만 해당하면 확정하지 않는다', (t) => {
  const b = bank(t);
  b.apply({ ops: [ADD('짐작', { certainty: 'inferred' })] });
  const certainty = () => b.s.db.prepare('SELECT certainty FROM items').get().certainty;
  b.apply({ ops: [{ op: 'UPDATE', id: 1, certainty: 'confirmed', ...once }], event: quote });
  assert.equal(certainty(), 'inferred');
  assert.match(b.apply({ ops: [{ op: 'UPDATE', id: 1, certainty: 'confirmed', ...lasting }], event: quote }).text, /CONFIRM #1 → confirmed/);
});

test('맨 위에 적은 holds_for 도 ADD 에 적용하고, CLI 도 같은 결과를 낸다', (t) => {
  const b = bank(t);
  b.apply({ ops: [ADD('빠짐')], ...once });
  assert.deepEqual(b.bodies(), []);
  const cli = alcCli(b.ctx.home, ['apply', '--bank', 'b', '--ops', JSON.stringify([ADD('빠짐', once)])]);
  assert.equal(cli.code, 0, cli.err);
  assert.match(cli.out, /^처리됨: /);
  assert.deepEqual(b.bodies(), []);
});
