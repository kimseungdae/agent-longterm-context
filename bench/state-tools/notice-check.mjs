#!/usr/bin/env node
// How exact is the notice of context_apply ("this branch now holds #2 and #1")? No model. Every pair goes through Store.apply with notice on, as in the tool.
// The notice exists only on a branch, so every new item is added to a branch and the old items are on main.
//
//   node bench/state-tools/notice-check.mjs <runs.jsonl> [...] [--bank <copy of a real bank>]
//
// changed    new branch items the models wrote for a decision the user changed (saved records, each text once): the notice must name the old item
// both hold  the same for the situations where the old decision stays valid
// unrelated  the seeded items of all situations of one language in one bank; each one is added on a branch to those of the other situations: no notice
// sibling    each seeded item added to the other items of its own situation only (close topics, both valid)
// --bank     replays the ADD and UPDATE operations of a bank in order, each on a new branch. For an UPDATE the notice must name the replaced item. Prints totals only
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { parseArgs } from 'node:util';
import { Store } from '../../src/store.mjs';
import { similarNotice } from '../../src/tools.mjs';
import { estimateTokens } from '../../src/tokens.mjs';
import { SCENARIOS } from './check.mjs';

const { values: opt, positionals } = parseArgs({ allowPositionals: true, options: { bank: { type: 'string' } } });
const memory = () => new Store({ file: ':memory:', bank: 'check' });
const longest = { tokens: 0 };
/** @returns {any} the notice of one call */
const notice = (/** @type {Store} */ s, /** @type {any[]} */ ops) => {
  const n = s.apply({ ops, notice: true }).similar ?? null;
  if (n) longest.tokens = Math.max(longest.tokens, estimateTokens(similarNotice(n)));
  return n;
};
const pct = (/** @type {number} */ x, /** @type {number} */ n) => `${x}/${n} (${n ? ((100 * x) / n).toFixed(1) : '-'}%)`;
const table = [];
const seedOf = (/** @type {any} */ s) => (s.seed?.steps ?? []).flatMap((/** @type {any} */ [, ops]) => ops);

/** adds the item on a new branch, returns the notice, then drops the branch */
let branches = 0;
const tryOnBranch = (/** @type {Store} */ s, /** @type {any} */ { kind, subject, body }, name = `try-${++branches}`) => {
  s.apply({ ops: [{ op: 'BRANCH', branch: name }] });
  const n = notice(s, [{ op: 'ADD', kind, subject, body, certainty: 'confirmed', branch: name }]);
  s.apply({ ops: [{ op: 'REJECT', branch: name, reason: 'only a try' }] });
  return n;
};

// ── changed and both hold: texts of the models
const CHANGED = /^(en|ko)[24]?-branch-/;
/** @type {Map<string, any>} */
const texts = new Map();
for (const file of positionals) {
  for (const r of fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))) {
    const s = SCENARIOS.find((x) => x.id === r.id);
    const keep = s.group === 'keep both';
    if (!CHANGED.test(r.id) && !keep) continue;
    const linked = r.calls.some((/** @type {any} */ c) => /replaces->/.test(c.result ?? ''));
    for (const i of r.after.items.slice(r.seeded)) {
      if (i.branch === 'main' || (i.prev_id !== null && i.prev_id !== 1)) continue;
      const key = JSON.stringify([r.id, i.branch, i.subject, i.body]);
      if (!texts.has(key)) texts.set(key, { s, i, how: keep ? 'keep' : i.prev_id === null || linked ? 'ADD' : 'UPDATE' });
    }
  }
}
for (const [how, label] of [['ADD', 'changed, the model used ADD'], ['UPDATE', 'changed, the model used UPDATE (replayed as ADD)'], ['keep', 'both hold, texts of the models']]) {
  const v = [...texts.values()].filter((x) => x.how === how);
  let named = 0;
  let other = 0;
  for (const { s, i } of v) {
    const store = memory();
    store.apply({ ops: seedOf(s).filter((/** @type {any} */ o) => o.op === 'ADD' && (o.branch ?? 'main') === 'main') });
    const n = tryOnBranch(store, i, i.branch);
    if (n) n.old === 1 ? named++ : other++;
    store.close();
  }
  if (v.length) table.push([label, v.length, pct(named, v.length), pct(other, v.length)]);
}

// ── unrelated and sibling: the seeds
const count = { far: 0, farFired: 0, near: 0, nearFired: 0 };
for (const lang of ['en', 'ko']) {
  const items = SCENARIOS.filter((s) => s.lang === lang).flatMap((s) => seedOf(s).filter((/** @type {any} */ o) => o.op === 'ADD').map(({ kind, subject, body }) => ({ o: { op: 'ADD', kind, subject, body, certainty: 'confirmed' }, id: s.id })));
  for (const x of items) {
    for (const near of [false, true]) {
      const rest = items.filter((y) => y !== x && (y.id === x.id) === near).map((y) => y.o);
      if (rest.length === 0) continue;
      const store = memory();
      for (let k = 0; k < rest.length; k += 50) store.apply({ ops: rest.slice(k, k + 50) });
      const n = tryOnBranch(store, x.o);
      count[near ? 'near' : 'far']++;
      if (n) count[near ? 'nearFired' : 'farFired']++;
      store.close();
    }
  }
}
table.push(['unrelated: seeds of the other situations in one bank', count.far, '-', pct(count.farFired, count.far)], ['sibling: seeds of the same situation', count.near, '-', pct(count.nearFired, count.near)]);

if (opt.bank) {
  const db = new DatabaseSync(opt.bank, { readOnly: true });
  const store = memory();
  const seen = { add: 0, addFired: 0, update: 0, named: 0, other: 0 };
  /** @type {Map<number, number>} id in the bank → id in the replay */
  const ids = new Map();
  for (const o of /** @type {any[]} */ (db.prepare('SELECT op, item_id, from_item_id FROM ops ORDER BY id').all())) {
    if (o.op !== 'ADD' && o.op !== 'UPDATE') throw new Error(`replay of ${o.op} is not written`);
    const i = /** @type {any} */ (db.prepare('SELECT * FROM items WHERE id = ?').get(o.item_id));
    const n = tryOnBranch(store, i);
    const id = store.apply({ ops: [{ op: 'ADD', kind: i.kind, subject: i.subject, body: i.body, certainty: 'confirmed' }] }).results[0].item;
    ids.set(o.item_id, id);
    if (o.op === 'ADD') { seen.add++; if (n) seen.addFired++; continue; }
    seen.update++;
    if (n) n.old === ids.get(o.from_item_id) ? seen.named++ : seen.other++;
    store.apply({ ops: [{ op: 'LINK', from: id, to: ids.get(o.from_item_id), rel: 'replaces' }] });
  }
  table.push(['real bank, UPDATE replayed as ADD', seen.update, pct(seen.named, seen.update), pct(seen.other, seen.update)], ['real bank, ADD', seen.add, '-', pct(seen.addFired, seen.add)]);
  db.close();
  store.close();
}
console.log('| pairs | n | notice names the old item | notice names another item, or should not be there |\n|---|---:|---:|---:|');
for (const r of table) console.log(`| ${r.join(' | ')} |`);
console.log(`\nLongest notice: ${longest.tokens} tokens (estimate of tokens.mjs).`);
