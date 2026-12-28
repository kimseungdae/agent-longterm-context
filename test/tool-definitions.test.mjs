// 공개 도구 정의(tools/list): 여섯 도구는 원래 스키마에서 제한값만 빼고 알리고, 입력 검증은 원래 스키마 그대로다
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { validate } from '../src/schema.mjs';
import { createContext, runTool, toolList, TOOLS } from '../src/tools.mjs';
import { tmpHome } from './helpers.mjs';

const LIMITS = new Set(['minLength', 'maxLength', 'minItems', 'maxItems', 'minimum', 'maximum', 'pattern']);
const FULL = ['context_recall', 'context_read'];
/** v0.9.10 의 tools/list 결과 @type {any[]} */
const before = JSON.parse(fs.readFileSync(new URL('./fixtures/tool-definitions-v0.9.10.json', import.meta.url), 'utf8'));

/** ADD·UPDATE 의 holds_for(v0.9.12 뒤에 더한 선택 필드)를 뺀 사본. 필수가 아니므로 예전 입력은 그대로 통과한다. @param {any} schema @returns {any} */
function withoutHoldsFor(schema) {
  const s = structuredClone(schema);
  for (const op of s.properties.ops?.items.oneOf ?? []) {
    assert.equal('holds_for' in op.properties, ['ADD', 'UPDATE'].includes(op.properties.op.const));
    assert.ok(!op.required.includes('holds_for'));
    delete op.properties.holds_for;
  }
  return s;
}

/** 설명(글)을 빼고, limits 면 제한값도 뺀 사본. properties 의 이름은 그대로 둔다. @param {any} s @param {boolean} limits @returns {any} */
function shape(s, limits, names = false) {
  if (Array.isArray(s)) return s.map((x) => shape(x, limits));
  if (s === null || typeof s !== 'object') return s;
  return Object.fromEntries(Object.entries(s)
    .filter(([k]) => names || (k !== 'description' && !(limits && LIMITS.has(k))))
    .map(([k, v]) => [k, shape(v, limits, !names && k === 'properties')]));
}

test('공개 정의: 여섯 도구는 v0.9.10 에서 제한값 키워드와 설명, holds_for 만 다르고, recall·read 는 글자까지 같다', () => {
  const now = toolList();
  assert.deepEqual(now.map((t) => t.name), before.map((t) => t.name));
  now.forEach((t, i) => {
    if (FULL.includes(t.name)) {
      assert.equal(JSON.stringify(t), JSON.stringify(before[i]), t.name);
      return;
    }
    assert.deepEqual(t.inputSchema, shape0(t.inputSchema), `${t.name}: 제한값이 남았다`);
    assert.deepEqual(shape(withoutHoldsFor(t.inputSchema), false), shape(before[i].inputSchema, true), t.name);
    assert.deepEqual({ title: t.title, annotations: t.annotations }, { title: before[i].title, annotations: before[i].annotations });
  });
  /** 제한값만 뺀 사본(설명은 둔다) @param {any} s @returns {any} */
  function shape0(s, names = false) {
    if (Array.isArray(s)) return s.map((x) => shape0(x));
    if (s === null || typeof s !== 'object') return s;
    return Object.fromEntries(Object.entries(s).filter(([k]) => names || !LIMITS.has(k)).map(([k, v]) => [k, shape0(v, !names && k === 'properties')]));
  }
});

test('입력 검증은 holds_for 를 더한 것 말고는 v0.9.10 의 스키마 그대로다', () => {
  TOOLS.forEach((t, i) => assert.deepEqual(shape(withoutHoldsFor(t.inputSchema), false), shape(before[i].inputSchema, false), t.name));
});

test('받던 입력은 그대로 받고, 막던 입력은 같은 오류로 막는다(오류가 상한을 알려 준다)', (t) => {
  const x = (/** @type {number} */ n) => '가'.repeat(n);
  const add = (/** @type {object} */ o) => ({ ops: [{ op: 'ADD', kind: 'fact', subject: 's', body: 'b', certainty: 'inferred', ...o }] });
  /** @type {[string, any, RegExp | null][]} */
  const cases = [
    ['context_apply', add({}), null],
    ['context_apply', add({ subject: x(200), body: x(4000), reason: x(1000), ref: 'a_-1' }), null],
    ['context_apply', { ops: [...add({ ref: 'a' }).ops, { op: 'UPDATE', id: '$a', body: 'c', certainty: 'inferred' }, { op: 'BRANCH', branch: 'try-1.x_y' }], event: { role: 'user', text: x(20000) } }, null],
    ['context_state', { budget: 100 }, null],
    ['context_log', { role: 'user', text: 'a', session: x(200) }, null],
    ['context_probe', { question: x(1000), note: x(2000) }, null],
    ['context_apply', add({ subject: x(201) }), /subject: 최대 200자 \(받은 길이 201\)/],
    ['context_apply', add({ body: x(4001) }), /body: 최대 4000자/],
    ['context_apply', add({ reason: x(1001) }), /reason: 최대 1000자/],
    ['context_apply', { ops: [{ op: 'LINK', from: 1, to: 2, rel: 'causes', note: x(2001) }] }, /note: 최대 2000자/],
    ['context_apply', { ...add({}), event: { role: 'user', text: x(20001) } }, /event\.text: 최대 20000자/],
    ['context_apply', { ops: Array.from({ length: 51 }, () => add({}).ops[0]) }, /ops: 최대 50개/],
    ['context_apply', { ops: [] }, /ops: 최소 1개/],
    ['context_apply', add({ events: Array.from({ length: 51 }, () => 1) }), /events: 최대 50개/],
    ['context_apply', { ops: [{ op: 'BRANCH', branch: '한글' }] }, /branch: 형식 \^\[a-z0-9\]/],
    ['context_apply', { ops: [{ op: 'CONFIRM', id: '#1' }] }, /id: .*integer 이어야 함.*형식 \^\\\$/],
    ['context_apply', { ops: [{ op: 'REJECT', id: 1 }] }, /reason: 필수 값이 없음/],
    ['context_state', { budget: 99 }, /budget: 100 이상/],
    ['context_state', { budget: 50001 }, /budget: 50000 이하/],
    ['context_state', { bank: '한글' }, /bank: 형식/],
    ['context_log', { role: 'user', text: x(20001) }, /text: 최대 20000자/],
    ['context_probe', { question: x(1001) }, /question: 최대 1000자/],
    ['context_probe', { question: 'q', items: Array.from({ length: 21 }, () => 1) }, /items: 최대 20개/],
    ['context_history', { id: 0 }, /id: 1 이상/],
  ];
  const ctx = createContext({ home: tmpHome(), defaultBank: 'h' });
  t.after(() => ctx.close());
  for (const [name, input, error] of cases) {
    const old = validate(before.find((d) => d.name === name).inputSchema, input);
    assert.deepEqual(validate(/** @type {any} */ (TOOLS.find((d) => d.name === name)).inputSchema, input), old, name);
    assert.equal(old.length > 0, error !== null, `${name}: ${old.join(' ')}`);
    if (error) assert.throws(() => runTool(name, input, ctx), (/** @type {any} */ e) => e.code === 'INVALID_INPUT' && error.test(e.message), `${name} ${error}`);
    else runTool(name, input, ctx);
  }
});
