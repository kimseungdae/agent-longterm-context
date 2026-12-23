// The 24 situations of bench/state-tools/scenarios-4.mjs without a model: the reference calls pass, doing nothing fails, and so does the mistake each one is about.
import assert from 'node:assert/strict';
import test from 'node:test';
import { SCENARIOS } from '../bench/state-tools/check.mjs';
import { REFERENCE_4, SCENARIOS_4, WRONG_4 } from '../bench/state-tools/scenarios-4.mjs';
import { runTool } from '../src/tools.mjs';
import { memStore } from './helpers.mjs';

function result(/** @type {any} */ t, /** @type {any} */ s, /** @type {any[]} */ calls) {
  const store = memStore(t);
  const ctx = /** @type {any} */ ({ store: () => store, config: {} });
  for (const [, ops] of s.seed.steps) store.apply({ ops });
  const seeded = store.db.prepare('SELECT count(*) AS n FROM items').get().n;
  for (const [name, input] of calls) runTool(name, input, ctx);
  const items = store.db.prepare('SELECT id, kind, subject, body, certainty, status, branch, prev_id FROM items ORDER BY id').all();
  return s.check({ items, fresh: items.slice(seeded), calls });
}

test('scenarios-4: 24 situations, 12 per language, new ids and new messages', () => {
  assert.equal(SCENARIOS_4.length, 24);
  assert.equal(SCENARIOS_4.filter((s) => s.lang === 'ko').length, 12);
  const count = (/** @type {string} */ g) => SCENARIOS_4.filter((s) => s.group === g).length;
  assert.deepEqual([count('branch change'), count('main change'), count('keep both')], [10, 6, 8]);
  assert.equal(new Set(SCENARIOS.map((s) => s.id)).size, SCENARIOS.length);
  assert.equal(new Set(SCENARIOS.map((s) => s.say)).size, SCENARIOS.length);
});

for (const s of SCENARIOS_4) {
  test(`scenarios-4 ${s.id}: reference passes, nothing and the mistake fail`, (t) => {
    assert.equal(result(t, s, REFERENCE_4[s.id]), true, 'reference');
    assert.equal(result(t, s, []), false, 'nothing');
    assert.equal(result(t, s, WRONG_4[s.id]), false, 'mistake');
  });
}
