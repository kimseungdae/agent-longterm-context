// ADD 응답의 같은 주제 알림과 LINK rel=replaces
import assert from 'node:assert/strict';
import test from 'node:test';
import { estimateTokens } from '../src/tokens.mjs';
import { NOTICE_TOKENS, runTool, similarNotice } from '../src/tools.mjs';
import { add, manualClock, memStore } from './helpers.mjs';

const tool = (/** @type {any} */ store, /** @type {any[]} */ ops, more = {}) => runTool('context_apply', { ops, ...more }, /** @type {any} */ ({ store: () => store, config: {} })).text;
const branch = (/** @type {string} */ name) => ({ op: 'BRANCH', branch: name });
const replaces = (/** @type {number} */ from, /** @type {number} */ to) => ({ op: 'LINK', from, to, rel: 'replaces' });
const NOTE = /^Note: /m;

test('분기에 같은 주제의 항목을 더하면 물려받은 main 항목과 바로 쓸 호출을 알린다', (t) => {
  const s = memStore(t);
  tool(s, [add('static files', 'Static files are served by nginx.'), branch('cdn')]);
  const out = tool(s, [add('static files (cdn branch)', 'On the cdn branch, static files are served by Cloudflare. Main is unchanged.', { branch: 'cdn' })]);
  assert.match(out, /Note: this branch now holds #2 and #1 "Static files are served by n…"\. To replace #1 in this branch only \(main does not change\), call context_apply with ops \[/);
  const ops = JSON.parse(/** @type {RegExpExecArray} */ (/ops (\[.*?\])\./.exec(out))[1]);
  assert.deepEqual(ops, [replaces(2, 1)]);
  assert.match(tool(s, ops), /LINK #2 -replaces-> #1 \(분기 안에서만 대체\)/);
  assert.deepEqual(s.state({ branch: 'cdn' }).items.map((i) => i.id), [2]);
  assert.deepEqual(s.state().items.map((i) => i.id), [1]);
  s.apply({ ops: [{ op: 'MERGE', branch: 'cdn' }] });
  assert.deepEqual(s.state().items.map((i) => i.body.includes('Cloudflare')), [true]);
});

test('main 에 더할 때는 알리지 않는다. 대신하면 UPDATE 와 같은 이력이 남는다', (t) => {
  const clock = manualClock();
  const s = memStore(t, clock);
  s.apply({ ops: [{ ...add('지도 서비스', '지도는 구글 지도를 쓴다.'), project: 'p' }] });
  clock.tick(60);
  assert.doesNotMatch(tool(s, [add('지도 서비스', '지도는 네이버 지도를 쓴다.')]), NOTE);
  clock.tick(60);
  assert.match(tool(s, [{ ...replaces(2, 1), note: '사용자가 바꿈' }]), /#1 superseded/);
  assert.equal(s.item(1).status, 'superseded');
  assert.equal(s.item(2).prev_id, 1);
  const h = s.history(2);
  assert.deepEqual(h.lineage.map((i) => i.id), [1, 2]);
  assert.deepEqual(h.ops.map((o) => [o.op, o.item_id, o.from_item_id, o.reason]), [['ADD', 1, null, null], ['ADD', 2, null, null], ['UPDATE', 2, 1, '사용자가 바꿈']]);
  assert.equal(h.links.length, 0);
  assert.equal(s.state({ project: 'other' }).items.length, 0, '프로젝트를 이어받는다');
});

test('알리지 않는 경우: 다른 주제, 같은 호출의 항목, 이미 대신함, 관계를 맺음, 추론이 확정을, 다른 프로젝트, 다른 분기', (t) => {
  const s = memStore(t);
  assert.doesNotMatch(tool(s, [branch('b'), add('session store', 'Sessions are kept in Postgres.', { branch: 'b' }), add('session store limit', 'Sessions are kept in Postgres for 7 days.', { branch: 'b' })]), NOTE);
  assert.doesNotMatch(tool(s, [add('dashboard theme', 'The dashboard is dark.', { branch: 'b' })]), NOTE);
  const other = add('session store', 'Sessions are kept in Redis.', { branch: 'b' });
  assert.match(tool(memSeed(t), [other]), NOTE);
  assert.doesNotMatch(tool(memSeed(t), [{ ...other, ref: 'n' }, { ...replaces(0, 1), from: '$n' }]), NOTE);
  assert.doesNotMatch(tool(memSeed(t), [{ ...other, ref: 'n' }, { op: 'LINK', from: '$n', to: 1, rel: 'supports' }]), NOTE);
  assert.match(tool(memSeed(t), [{ ...other, ref: 'n' }, { op: 'LINK', from: '$n', to: 1, rel: 'related' }]), NOTE);
  assert.match(tool(memSeed(t), [{ ...other, ref: 'n' }, { op: 'LINK', from: '$n', to: 1, rel: 'contradicts' }]), NOTE);
  assert.doesNotMatch(tool(memSeed(t), [{ ...other, certainty: 'inferred' }]), NOTE);
  assert.doesNotMatch(tool(memSeed(t), [{ ...other, kind: 'question' }]), NOTE);
  assert.doesNotMatch(tool(memSeed(t, { project: 'a' }), [{ ...other, project: 'b' }]), NOTE);
  const b = memStore(t);
  b.apply({ ops: [branch('x'), branch('y'), { ...other, branch: 'x' }] });
  assert.doesNotMatch(tool(b, [{ ...other, branch: 'y' }]), NOTE);
  assert.doesNotMatch(tool(memStore(t), [branch('b'), add('…', '!!!', { branch: 'b' }), add('?', '…', { branch: 'b' })]), NOTE);
});
function memSeed(/** @type {any} */ t, more = {}) {
  const s = memStore(t);
  s.apply({ ops: [{ ...add('session store', 'Sessions are kept in Postgres.'), ...more }, branch('b')] });
  return s;
}

test('알림은 도구 경로에서만, 호출 하나에 하나, 60토큰 이하', (t) => {
  assert.equal(memSeed(t).apply({ ops: [add('session store', 'Sessions are kept in Redis.', { branch: 'b' })] }).similar, undefined);
  const s = memSeed(t);
  s.apply({ ops: [add('font', 'The font is Inter.')] });
  assert.equal(tool(s, [add('session store', 'Sessions are kept in Redis.', { branch: 'b' }), add('font', 'The font is Arial.', { branch: 'b' })]).match(/Note: /g)?.length, 1);
  for (const body of ['x', 'word '.repeat(700), '가나다 '.repeat(900)]) for (const id of [2, 99999]) assert.ok(estimateTokens(similarNotice({ item: id + 1, old: id, body })) <= NOTICE_TOKENS);
});

test('LINK replaces 의 오류: 자기 자신, 비활성, 이미 새 버전, 다른 분기, 분기 안에서 이미 대체, 순환', (t) => {
  const s = memStore(t);
  s.apply({ ops: [add('a', 'one'), add('b', 'two'), branch('x'), branch('y'), add('c', 'three', { branch: 'x' }), add('d', 'four', { branch: 'y' }), add('e', 'five', { branch: 'x' })] });
  const bad = (/** @type {number} */ from, /** @type {number} */ to, /** @type {RegExp} */ re) => assert.throws(() => s.apply({ ops: [replaces(from, to)] }), re);
  bad(1, 1, /자기 자신/);
  bad(4, 3, /다른 분기/);
  bad(1, 3, /다른 분기/);
  s.apply({ ops: [replaces(3, 1)] });
  bad(3, 2, /이미 #1 의 새 버전/);
  bad(5, 1, /이미 #3 로 대체됨/);
  bad(1, 3, /다른 분기/);
  s.apply({ ops: [replaces(2, 1)] });
  bad(4, 1, /superseded/);
  s.apply({ ops: [add('f', 'six'), { op: 'UPDATE', id: 6, body: 'seven', certainty: 'confirmed' }] });
  bad(6, 7, /superseded/);
});

test('분기에서 대신한 뒤 합치면 main 의 예전 항목은 superseded, 새 항목 하나만 활성이다', (t) => {
  const s = memStore(t);
  s.apply({ ops: [add('a', 'one'), branch('x'), add('b', 'two', { branch: 'x' }), replaces(2, 1)] });
  assert.deepEqual([s.item(1).status, s.item(1).branch, s.item(2).prev_id], ['active', 'main', 1]);
  assert.deepEqual(s.state().items.map((i) => i.id), [1]);
  s.apply({ ops: [{ op: 'MERGE', branch: 'x' }] });
  assert.deepEqual([1, 2, 3].map((id) => [s.item(id).branch, s.item(id).status, s.item(id).prev_id]), [['main', 'superseded', null], ['x', 'merged', 1], ['main', 'active', 2]]);
  assert.deepEqual(s.state().items.map((i) => [i.id, i.body]), [[3, 'two']]);
  assert.throws(() => s.apply({ ops: [add('c', 'three'), replaces(4, 1)] }), /superseded/);
});

test('추론 항목이 확정 항목을 대신하면 certainty 가 inferred 인 UPDATE 와 같은 상태가 된다', (t) => {
  for (const place of ['main', 'x']) {
    const next = { subject: 'a', body: 'two', certainty: 'inferred', branch: place };
    const [linked, updated] = [[{ op: 'ADD', kind: 'decision', ...next }, replaces(2, 1)], [{ op: 'UPDATE', id: 1, ...next }]].map((ops) => {
      const s = memStore(t, manualClock());
      s.apply({ ops: [{ ...add('a', 'one'), kind: 'decision' }, branch('x')] });
      s.apply({ ops });
      // created_op 는 연산 기록의 일련번호: ADD + LINK 는 연산이 둘이라 뒤 번호가 하나 밀린다
      const plain = (/** @type {any[]} */ items) => items.map(({ created_op: _, ...i }) => i);
      const seen = () => ({ items: plain([1, 2].map((id) => s.item(id))), main: plain(s.state().items) });
      const before = { ...seen(), x: plain(s.state({ branch: 'x' }).items) };
      s.apply({ ops: [{ op: 'MERGE', branch: 'x' }] });
      return { before, after: seen() };
    });
    assert.deepEqual(linked, updated, place);
    assert.deepEqual(linked.before.items.map((i) => [i.status, i.certainty]), [[place === 'main' ? 'superseded' : 'active', 'confirmed'], ['active', 'inferred']]);
  }
});
