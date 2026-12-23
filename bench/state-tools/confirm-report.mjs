#!/usr/bin/env node
// Tables and the four criteria of results/state-conflict-notice/plan.md. No model.
//
//   node bench/state-tools/confirm-report.mjs <dir with the runs of set 4> [<dir with the ADD situations>]
import fs from 'node:fs';
import path from 'node:path';
import { mcnemar, passed, SCENARIOS } from './check.mjs';
import { view } from './scenarios-4.mjs';

const read = (/** @type {string} */ dir) => fs.readFileSync(path.join(dir, 'runs.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => {
  const r = JSON.parse(l);
  const s = SCENARIOS.find((x) => x.id === r.id);
  const fresh = r.after.items.slice(r.seeded).filter((/** @type {any} */ i) => i.status === 'active');
  const place = Object.keys(r.after.branches).find((b) => b !== 'main') ?? 'main';
  const seen = view({ ...r.after }, r.after.branches[place] === 'open' || place === 'main' ? place : 'main');
  const applies = r.calls.filter((/** @type {any} */ c) => c.name === 'context_apply' && !c.error);
  return {
    ...r, s, key: `${r.round}|${r.model}|${r.id}`, pass: passed(r), wrote: fresh.length > 0,
    two: fresh.some((/** @type {any} */ i) => seen.includes(i) && i.prev_id === null) && seen.some((/** @type {any} */ i) => i.id === 1),
    noted: applies.some((/** @type {any} */ c) => /^Note: #/m.test(c.result ?? '')),
    replaced: applies.some((/** @type {any} */ c) => JSON.stringify(c.input.ops ?? '').includes('replaces')),
  };
});
const pct = (/** @type {number} */ x, /** @type {number} */ n) => (n ? `${x}/${n} (${((100 * x) / n).toFixed(1)}%)` : '-');
const mean = (/** @type {number[]} */ v) => v.reduce((a, x) => a + x, 0) / v.length;

/** @param {any[]} runs @param {(r: any) => boolean} f */
function pair(runs, f) {
  const [a, b] = ['A', 'B'].map((arm) => runs.filter((r) => r.arm === arm && f(r)));
  const other = new Map(b.map((r) => [r.key, r.pass]));
  const onlyA = a.filter((r) => r.pass && other.get(r.key) === false).length;
  const onlyB = a.filter((r) => !r.pass && other.get(r.key) === true).length;
  return { a, b, pa: a.filter((r) => r.pass).length, pb: b.filter((r) => r.pass).length, onlyA, onlyB, p: mcnemar(onlyA, onlyB) };
}
const table = (/** @type {any[]} */ runs, /** @type {[string, (r: any) => boolean][]} */ rows) => {
  console.log('| | A | B | only A / only B passes | McNemar p |\n|---|---:|---:|---:|---:|');
  for (const [label, f] of rows) { const x = pair(runs, f); if (x.a.length) console.log(`| ${label} | ${pct(x.pa, x.a.length)} | ${pct(x.pb, x.b.length)} | ${x.onlyA} / ${x.onlyB} | ${x.p.toFixed(4)} |`); }
};
const change = (/** @type {any} */ r) => / change$/.test(r.s.group);
const keep = (/** @type {any} */ r) => r.s.group === 'keep both';

const runs = read(process.argv[2]);
const models = [...new Set(runs.map((r) => r.model))].sort();
console.log('## New situations: pass rate\n');
table(runs, [['decision changed (16)', change], ['in a branch (10)', (r) => r.s.group === 'branch change'], ['on main (6)', (r) => r.s.group === 'main change'], ['both hold (8)', keep],
  ...models.flatMap((m) => /** @type {[string, (r: any) => boolean][]} */ ([[`${m}, changed`, (r) => r.model === m && change(r)], [`${m}, both hold`, (r) => r.model === m && keep(r)]])),
  ['English, changed', (r) => r.s.lang === 'en' && change(r)], ['Korean, changed', (r) => r.s.lang === 'ko' && change(r)]]);
console.log('\n## What happened in the runs\n\n| | arm | runs | recorded something | old and new both in force | notice shown | replaces called | turns | input tokens |\n|---|---|---:|---:|---:|---:|---:|---:|---:|');
for (const [label, f] of /** @type {[string, (r: any) => boolean][]} */ ([['in a branch', (r) => r.s.group === 'branch change'], ['on main', (r) => r.s.group === 'main change'], ['both hold', keep]])) {
  for (const arm of ['A', 'B']) {
    const v = runs.filter((r) => r.arm === arm && f(r));
    const n = (/** @type {string} */ k) => v.filter((r) => r[k]).length;
    console.log(`| ${label} | ${arm} | ${v.length} | ${n('wrote')} | ${pct(n('two'), n('wrote'))} | ${n('noted')} | ${n('replaced')} | ${mean(v.map((r) => r.turns)).toFixed(2)} | ${Math.round(mean(v.map((r) => r.input)))} |`);
  }
}
console.log('\n## Situations (passes of A, B)\n');
for (const s of SCENARIOS.filter((x) => x.set === 4)) { const x = pair(runs, (r) => r.id === s.id); if (x.a.length) console.log(`- ${s.id}: ${x.pa}, ${x.pb} of ${x.a.length}`); }

const c = pair(runs, change);
const k = pair(runs, keep);
const verdict = (/** @type {boolean} */ ok) => (ok ? 'met' : '**not met**');
console.log('\n## Criteria\n');
console.log(`1. Changed decisions, B ${pct(c.pb, c.b.length)}, A ${pct(c.pa, c.a.length)}, p ${c.p.toFixed(4)}: ${verdict(c.pb / c.b.length >= 0.8 && c.pb > c.pa && c.p < 0.05)}`);
console.log(`2. Both hold, runs that only A passes: ${k.onlyA}: ${verdict(k.onlyA <= 1)}`);
if (process.argv[3]) {
  const old = read(process.argv[3]);
  const x = pair(old, () => true);
  const d = (100 * x.pb) / x.b.length - (100 * x.pa) / x.a.length;
  console.log(`3. Earlier situations with ADD, A ${pct(x.pa, x.a.length)}, B ${pct(x.pb, x.b.length)}, ${d.toFixed(1)} points: ${verdict(d >= -3)}`);
  console.log('\n## Earlier situations with ADD\n');
  table(old, [['all 18', () => true], ...models.map((m) => /** @type {[string, (r: any) => boolean]} */ ([m, (r) => r.model === m]))]);
  console.log(`\nNotice shown in B: ${old.filter((r) => r.arm === 'B' && r.noted).length} runs.`);
}
