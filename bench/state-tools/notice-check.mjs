#!/usr/bin/env node
// How exact is the notice of context_apply ("#1 also still holds here")? No model. Every pair goes through Store.apply with notice on, as in the tool.
//
//   node bench/state-tools/notice-check.mjs <runs.jsonl> [...] [--bank <copy of a real bank>]
//
// changed    new items the models wrote for a decision the user changed (saved records, each text once), added next to the old item: the notice must name it
// unrelated  the seeded items of all situations in one bank per language; each one is added to the others: no notice
// set 4      the situations of scenarios-4.mjs with their reference texts
// --bank     replays the ADD and UPDATE operations of a bank in order. An UPDATE is replayed as ADD: the notice must name the replaced item. Prints totals only
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { parseArgs } from 'node:util';
import { Store } from '../../src/store.mjs';
import { similarNotice } from '../../src/tools.mjs';
import { estimateTokens } from '../../src/tokens.mjs';
import { SCENARIOS } from './check.mjs';
import { REFERENCE_4, WRONG_4 } from './scenarios-4.mjs';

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

// ── changed: texts of the models
const CHANGED = /^(en|ko)[24]?-(branch|main)-|^(en|ko)-update-/;
/** @type {Map<string, any>} */
const texts = new Map();
for (const file of positionals) {
  for (const r of fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))) {
    const s = SCENARIOS.find((x) => x.id === r.id);
    if (!CHANGED.test(r.id) && s.group !== 'keep both') continue;
    for (const i of r.after.items.slice(r.seeded)) if (i.prev_id === null || i.prev_id === 1) texts.set(JSON.stringify([r.id, i.branch, i.subject, i.body]), { s, i, how: s.group === 'keep both' ? 'keep' : i.prev_id === null ? 'ADD' : 'UPDATE' });
  }
}
for (const [how, label] of [['ADD', 'changed, the model used ADD'], ['UPDATE', 'changed, the model used UPDATE (replayed as ADD)'], ['keep', 'both hold (set 4), texts of the models']]) {
  const v = [...texts.values()].filter((x) => x.how === how);
  let named = 0;
  let other = 0;
  for (const { s, i } of v) {
    const store = memory();
    store.apply({ ops: seedOf(s) });
    if (i.branch !== 'main' && !store.db.prepare('SELECT 1 FROM branches WHERE name = ?').get(i.branch)) store.apply({ ops: [{ op: 'BRANCH', branch: i.branch }] });
    const n = notice(store, [{ op: 'ADD', kind: i.kind, subject: i.subject, body: i.body, certainty: 'confirmed', branch: i.branch }]);
    if (n) n.old === 1 ? named++ : other++;
    store.close();
  }
  if (v.length) table.push([label, v.length, pct(named, v.length), pct(other, v.length)]);
}

// ── unrelated: seeds of different situations
const all = { old: 0, set4: 0 };
const fired = { old: 0, set4: 0 };
for (const lang of ['en', 'ko']) {
  const items = SCENARIOS.filter((s) => s.lang === lang).flatMap((s) => seedOf(s).filter((/** @type {any} */ o) => o.op === 'ADD').map(({ branch, ...o }) => ({ o, from: /** @type {'old'|'set4'} */ (s.set === 4 ? 'set4' : 'old') })));
  const store = memory();
  const ids = items.map(({ o }) => store.apply({ ops: [o] }).results[0].item);
  items.forEach(({ o, from }, k) => {
    store.apply({ ops: [{ op: 'REJECT', id: ids[k], reason: 'left out' }] });
    const r = store.apply({ ops: [o], notice: true });
    all[from]++;
    if (r.similar) fired[from]++;
    ids[k] = r.results[0].item;
  });
  store.close();
}
table.push(['unrelated: seeds of sets 1 and 2 in one bank with all others', all.old, '-', pct(fired.old, all.old)], ['unrelated: seeds of set 4, the same bank', all.set4, '-', pct(fired.set4, all.set4)]);

// ── set 4 with the reference texts
for (const [label, group, calls] of /** @type {[string, RegExp, any][]} */ ([['set 4, changed, reference text as ADD', /change$/, WRONG_4], ['set 4, both hold, reference text', /^keep/, REFERENCE_4]])) {
  const v = SCENARIOS.filter((s) => s.set === 4 && group.test(s.group));
  let named = 0;
  let other = 0;
  for (const s of v) {
    const store = memory();
    store.apply({ ops: seedOf(s) });
    const n = notice(store, calls[s.id][0][1].ops);
    if (n) n.old === 1 ? named++ : other++;
    store.close();
  }
  table.push([label, v.length, pct(named, v.length), pct(other, v.length)]);
}

if (opt.bank) {
  const db = new DatabaseSync(opt.bank, { readOnly: true });
  const store = memory();
  const count = { add: 0, addFired: 0, update: 0, named: 0, other: 0 };
  for (const o of /** @type {any[]} */ (db.prepare('SELECT op, item_id, from_item_id FROM ops ORDER BY id').all())) {
    if (o.op !== 'ADD' && o.op !== 'UPDATE') throw new Error(`replay of ${o.op} is not written`);
    const i = /** @type {any} */ (db.prepare('SELECT * FROM items WHERE id = ?').get(o.item_id));
    const r = store.apply({ ops: [{ op: 'ADD', kind: i.kind, subject: i.subject, body: i.body, certainty: 'confirmed' }], notice: true });
    if (r.results[0].item !== o.item_id) throw new Error('the replay lost the ids');
    if (r.similar) longest.tokens = Math.max(longest.tokens, estimateTokens(similarNotice(r.similar)));
    if (o.op === 'ADD') { count.add++; if (r.similar) count.addFired++; continue; }
    count.update++;
    if (r.similar) r.similar.old === o.from_item_id ? count.named++ : count.other++;
    store.apply({ ops: [{ op: 'LINK', from: o.item_id, to: o.from_item_id, rel: 'replaces' }] });
  }
  table.push(['real bank, UPDATE replayed as ADD', count.update, pct(count.named, count.update), pct(count.other, count.update)], ['real bank, ADD', count.add, '-', pct(count.addFired, count.add)]);
  db.close();
  store.close();
}
console.log('| pairs | n | notice names the old item | notice names another item, or should not be there |\n|---|---:|---:|---:|');
for (const r of table) console.log(`| ${r.join(' | ')} |`);
console.log(`\nLongest notice: ${longest.tokens} tokens (estimate of tokens.mjs).`);
