// 모델이 bank 에 지어낸 이름을 적었을 때: MCP 서버는 기억이 다른 곳에 저장되거나 빈 뱅크가 생기지 않게 하고, CLI 는 적힌 이름을 그대로 쓴다.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from '../src/mcp.mjs';
import { listBanks } from '../src/paths.mjs';
import { TOOLS } from '../src/tools.mjs';
import { alcCli, tmpHome, toolCtx } from './helpers.mjs';

const ADD = { op: 'ADD', kind: 'fact', subject: '배포', body: '배포는 화요일에 한다', certainty: 'inferred', holds_for: 'other_requests' };
const READ = { context_state: {}, context_recall: { query: '화요일' }, context_read: { ids: [1] }, context_history: { id: 1 }, context_diff: { from: '2020-01-01' } };
const WRITE = { context_apply: { ops: [ADD] }, context_log: { role: 'user', text: '안녕' }, context_probe: { question: '왜 화요일이지?' } };

/** chat 서버. chat 에는 항목 하나와 원문 하나가 있다 */
function chatServer(t, defaultBank = 'chat') {
  const ctx = toolCtx(t, defaultBank);
  const out = [];
  const server = createServer({ ctx, write: (m) => out.push(m), log: () => {} });
  const send = (method, params) => { server.handleLine(JSON.stringify({ jsonrpc: '2.0', id: 1, method, params })); return out.pop().result; };
  send('initialize', { protocolVersion: '2025-06-18' });
  const call = (name, args) => { const r = send('tools/call', { name, arguments: args }); return { text: r.content[0].text, error: r.isError }; };
  assert.equal(call('context_apply', { ops: [ADD], event: { role: 'user', text: '배포는 화요일에 한다' } }).error, false);
  return { ctx, call, banks: () => listBanks(ctx.home) };
}
const noTime = (text) => text.replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/g, '<시각>');

test('시험이 도구 8개를 모두 다룬다', () => {
  assert.deepEqual(Object.keys(READ).sort(), TOOLS.filter((x) => x.readOnly).map((x) => x.name).sort());
  assert.deepEqual(Object.keys(WRITE).sort(), TOOLS.filter((x) => !x.readOnly).map((x) => x.name).sort());
});

for (const [name, args] of Object.entries({ ...READ, ...WRITE })) {
  test(`${name}: default 뱅크가 없으면 bank 를 비운 것과 같고 한 줄로 알린다`, (t) => {
    const s = chatServer(t);
    const r = s.call(name, { ...args, bank: 'default' });
    const plain = chatServer(t).call(name, args);
    assert.equal(r.error, false);
    assert.equal(noTime(r.text), `${noTime(plain.text)}\n뱅크: default 뱅크가 없거나 비어 있어서 이 서버의 뱅크(chat)로 불렀다. bank 는 비워 두면 된다`);
    assert.deepEqual(s.banks(), ['chat']);
  });

  test(`${name}: default 뱅크가 비어 있어도 없는 것과 같고, 빈 뱅크는 그대로 둔다`, (t) => {
    const s = chatServer(t);
    s.ctx.store('default');
    const r = s.call(name, { ...args, bank: 'default' });
    const missing = chatServer(t).call(name, { ...args, bank: 'default' });
    assert.equal(r.error, false);
    assert.equal(noTime(r.text), noTime(missing.text));
    assert.equal(s.ctx.store('default').isEmpty(), true);
  });

  test(`${name}: 이미 있는 뱅크, 서버의 뱅크는 이름을 적어도 그 뱅크를 쓰고, default 에 저장했을 때만 알린다`, (t) => {
    const s = chatServer(t);
    for (const bank of ['default', 'other']) s.ctx.store(bank).apply({ ops: [ADD], event: { role: 'user', text: '배포는 화요일에 한다' } });
    for (const bank of ['default', 'other', 'chat']) {
      const r = s.call(name, { ...args, bank });
      assert.equal(r.error, false);
      if (bank === 'default' && name in WRITE) assert.match(r.text, /\n뱅크: default 뱅크에 저장했다\. 이 서버의 뱅크는 chat 이다/);
      else assert.doesNotMatch(r.text, /뱅크:/);
      if (name in READ && name !== 'context_read') assert.match(r.text, new RegExp(`bank=${bank}\\b`));
    }
    if (name === 'context_apply') for (const bank of ['default', 'other', 'chat']) assert.equal(s.ctx.store(bank).state({ branch: 'main' }).items.length, 2, bank);
  });
}

for (const [name, args] of Object.entries(READ)) {
  test(`${name}: 없는 뱅크를 만들지 않고 없다고 알린다`, (t) => {
    const s = chatServer(t);
    const r = s.call(name, { ...args, bank: 'my-project' });
    assert.equal(r.error, true);
    assert.match(r.text, /NOT_FOUND.*뱅크 my-project 가 없음.*이 서버의 뱅크는 chat 이다/);
    assert.deepEqual(s.banks(), ['chat']);
  });
}

for (const [name, args] of Object.entries(WRITE)) {
  test(`${name}: 없는 뱅크는 만들어 저장하고, 만든 그 호출에서만 알린다`, (t) => {
    const s = chatServer(t);
    const first = s.call(name, { ...args, bank: 'my-project' });
    assert.equal(first.error, false);
    assert.match(first.text, /\n뱅크: 새 뱅크\(my-project\)를 만들었다\. 이 서버의 뱅크는 chat 이다/);
    assert.deepEqual(s.banks(), ['chat', 'my-project']);
    assert.doesNotMatch(s.call(name, { ...args, bank: 'my-project' }).text, /뱅크:/);
  });
}

test('없는 뱅크에 쓰다가 실패해도 새 뱅크가 생겼으면 알리고, 뱅크를 열지 않았으면 알리지 않는다', (t) => {
  const s = chatServer(t);
  const left = s.call('context_apply', { ops: [{ ...ADD, holds_for: 'this_request_only' }], bank: 'my-project' });
  assert.equal(left.error, false);
  assert.doesNotMatch(left.text, /뱅크:/);
  const invalid = s.call('context_apply', { ops: [{ op: 'ADD' }], bank: 'my-project' });
  assert.equal(invalid.error, true);
  assert.doesNotMatch(invalid.text, /뱅크:/);
  assert.deepEqual(s.banks(), ['chat']);
  const failed = s.call('context_apply', { ops: [{ op: 'CONFIRM', id: 99 }], bank: 'my-project' });
  assert.equal(failed.error, true);
  assert.match(failed.text, /항목 #99 가 없음[^\n]*\n뱅크: 새 뱅크\(my-project\)를 만들었다/);
});

test('default 로 부른 호출이 실패해도 어느 뱅크를 썼는지 알린다', (t) => {
  const s = chatServer(t);
  const r = s.call('context_history', { id: 99, bank: 'default' });
  assert.equal(r.error, true);
  assert.match(r.text, /\n뱅크: default 뱅크가 없거나 비어 있어서 이 서버의 뱅크\(chat\)로 불렀다/);
  assert.deepEqual(s.banks(), ['chat']);
});

test('원문, 분기, probe 가운데 하나만 있어도 default 뱅크는 비어 있지 않다', (t) => {
  const fill = { 원문: (b) => b.log({ role: 'user', text: '안녕' }), 분기: (b) => b.apply({ ops: [{ op: 'BRANCH', branch: 'alt' }] }), probe: (b) => b.probe({ question: '왜?' }), 항목: (b) => b.apply({ ops: [ADD] }) };
  for (const [what, put] of Object.entries(fill)) {
    const s = chatServer(t);
    put(s.ctx.store('default'));
    assert.match(s.call('context_state', { bank: 'default' }).text, /bank=default,/, what);
  }
});

test('내용이 있는 default 뱅크에 아무것도 저장하지 않았으면 저장했다고 알리지 않는다', (t) => {
  const s = chatServer(t);
  s.ctx.store('default').log({ role: 'user', text: '안녕' });
  for (const ops of [[{ ...ADD, holds_for: 'this_request_only' }], [{ op: 'CONFIRM', id: 99 }]]) assert.doesNotMatch(s.call('context_apply', { ops, bank: 'default' }).text, /뱅크:/);
});

test('비어 있는지는 default 를 적은 호출에서만 확인한다', (t) => {
  const s = chatServer(t);
  for (const bank of ['default', 'other']) s.ctx.store(bank).isEmpty = () => { throw new Error('확인하면 안 된다'); };
  for (const bank of [undefined, 'chat', 'other']) assert.equal(s.call('context_state', { bank }).error, false);
  assert.match(s.call('context_state', { bank: 'default' }).text, /확인하면 안 된다/);
});

test('--bank 없는 CLI 가 만든 빈 default 뱅크가 있어도 서버의 뱅크에 저장한다', (t) => {
  const s = chatServer(t);
  assert.equal(alcCli(s.ctx.home, ['state']).code, 0);
  assert.deepEqual(s.banks(), ['chat', 'default']);
  assert.match(s.call('context_apply', { ops: [ADD], bank: 'default' }).text, /ADD → #2\n뱅크: default 뱅크가 없거나 비어 있어서/);
});

test('서버의 뱅크가 default 이면 처음 부를 때도 알림 없이 쓴다', (t) => {
  const s = chatServer(t, 'default');
  assert.doesNotMatch(s.call('context_state', { bank: 'default' }).text, /뱅크:/);
  assert.deepEqual(s.banks(), ['default']);
});

test('형식에 맞지 않는 이름은 전처럼 오류이고 뱅크를 만들지 않는다', (t) => {
  const s = chatServer(t);
  for (const bank of ['없는-이름', '', 'Chat', '../x', 'con', 3, null]) for (const [name, args] of Object.entries({ ...READ, ...WRITE })) {
    const r = s.call(name, { ...args, bank });
    assert.equal(r.error, true, `${name} ${bank}`);
    assert.match(r.text, /INVALID_INPUT/);
  }
  assert.deepEqual(s.banks(), ['chat']);
});

test('이어 읽기(resume)는 적힌 bank 를 보지 않는다', (t) => {
  const s = chatServer(t);
  for (const bank of ['default', 'my-project']) assert.equal(s.call('context_recall', { resume: 'r0000000000', bank }).text, s.call('context_recall', { resume: 'r0000000000' }).text);
  assert.deepEqual(s.banks(), ['chat']);
});

test('CLI 의 --bank 는 적힌 이름을 그대로 쓰고 알림을 붙이지 않는다', () => {
  const home = tmpHome();
  const cli = (...args) => { const r = alcCli(home, args); assert.equal(r.code, 0, r.err); return r.out; };
  cli('log', '--bank', 'chat', '--role', 'user', '--text', '안녕');
  for (const bank of ['default', 'my-project']) {
    assert.match(cli('state', '--bank', bank), new RegExp(`bank=${bank},`));
    assert.doesNotMatch(cli('apply', '--bank', bank, '--ops', JSON.stringify([ADD])), /뱅크:/);
  }
  assert.deepEqual(listBanks(home), ['chat', 'default', 'my-project']);
});
