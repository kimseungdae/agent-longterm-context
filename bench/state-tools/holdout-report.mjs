#!/usr/bin/env node
// Criteria of tests 1 and 2 of results/state-tools-default/plan-3.md. No model.
//
//   node bench/state-tools/holdout-report.mjs <dir of test 1> <dir of test 2>
//
// Arms are written <version>-<part>: V-first, V-later, C-first, C-later in test 1 and V, Y, C in test 2. Prints nothing but a count while runs are missing.
import fs from 'node:fs';
import path from 'node:path';
import { mcnemar, passed, SCENARIOS } from './check.mjs';
import { twoLeft } from './scenarios-5.mjs';

const WRITERS = ['context_apply', 'context_log', 'context_probe'];
const read = (/** @type {string} */ dir) => fs.readFileSync(path.join(dir, 'runs.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => {
  const r = JSON.parse(l);
  const [version, part = ''] = r.arm.split('-');
  const s = SCENARIOS.find((x) => x.id === r.id);
  return {
    ...r, client: r.version, s, version, part, key: `${part}|${r.round}|${r.model}|${r.id}`, pass: passed(r), wrote: r.calls.some((/** @type {any} */ c) => WRITERS.includes(c.name) && !c.error),
    searched: r.tools.some((/** @type {any} */ t) => t.name === 'ToolSearch'), file: Object.keys(r.memory ?? {}).length > 0, two: s.set === 5 && twoLeft(r),
    noted: r.calls.some((/** @type {any} */ c) => /^Note: /m.test(c.result ?? '')), replaced: r.calls.some((/** @type {any} */ c) => /-replaces->/.test(c.result ?? '')),
  };
});
/** @typedef {(r: any) => boolean} F */
const pct = (/** @type {number} */ x, /** @type {number} */ n) => (n ? `${x}/${n} (${((100 * x) / n).toFixed(1)}%)` : '-');
const mean = (/** @type {number[]} */ v) => v.reduce((a, x) => a + x, 0) / v.length;
function pair(/** @type {any[]} */ runs, /** @type {string} */ a, /** @type {string} */ b, /** @type {F} */ f, /** @type {F} */ yes = (r) => r.pass) {
  const [A, B] = [a, b].map((v) => runs.filter((r) => r.version === v && f(r)));
  const other = new Map(B.map((r) => [r.key, yes(r)]));
  const onlyA = A.filter((r) => yes(r) && other.get(r.key) === false).length;
  const onlyB = A.filter((r) => !yes(r) && other.get(r.key) === true).length;
  return { n: A.length, m: B.length, a: A.filter(yes).length, b: B.filter(yes).length, onlyA, onlyB, p: mcnemar(onlyA, onlyB) };
}
/** sign test over situations: in which arm more runs say yes */
function bySituation(/** @type {any[]} */ runs, /** @type {string} */ a, /** @type {string} */ b, /** @type {F} */ f, /** @type {F} */ yes = (r) => r.pass) {
  let A = 0;
  let B = 0;
  for (const id of new Set(runs.filter(f).map((r) => r.id))) { const x = pair(runs, a, b, (r) => r.id === id, yes); if (x.a > x.b) A++; if (x.b > x.a) B++; }
  return `more in ${a}: ${A} situations, more in ${b}: ${B}, sign test p ${mcnemar(A, B).toPrecision(2)}`;
}
const table = (/** @type {any[]} */ runs, /** @type {string} */ a, /** @type {string} */ b, /** @type {[string, F][]} */ rows, /** @type {F} */ yes = (r) => r.pass) => {
  console.log(`\n| | ${a} | ${b} | difference, points | only ${a} / only ${b} | p |\n|---|---:|---:|---:|---:|---:|`);
  for (const [label, f] of rows) { const x = pair(runs, a, b, f, yes); if (x.n) console.log(`| ${label} | ${pct(x.a, x.n)} | ${pct(x.b, x.m)} | ${((100 * x.b) / x.m - (100 * x.a) / x.n).toFixed(1)} | ${x.onlyA} / ${x.onlyB} | ${x.p.toPrecision(2)} |`); }
};
const counts = (/** @type {any[]} */ runs, /** @type {string[]} */ arms, /** @type {[string, F][]} */ rows) => {
  console.log('\n| | arm | runs | ToolSearch called | recorded something | file memory written | of these also in the bank | notice shown | replaces called | turns | input tokens |\n|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const [label, f] of rows) for (const arm of arms) { const v = runs.filter((r) => r.version === arm && f(r)); const n = (/** @type {F} */ g) => v.filter(g).length; console.log(`| ${label} | ${arm} | ${v.length} | ${n((r) => r.searched)} | ${n((r) => r.wrote)} | ${n((r) => r.file)} | ${n((r) => r.file && r.wrote)} | ${n((r) => r.noted)} | ${n((r) => r.replaced)} | ${mean(v.map((r) => r.turns)).toFixed(2)} | ${Math.round(mean(v.map((r) => r.input)))} |`); }
};
const verdict = (/** @type {boolean} */ ok) => (ok ? 'met' : '**NOT MET**');

const [one, two] = process.argv.slice(2, 4).map(read);
if (one.length !== 480 || two.length !== 336 || new Set(one.map((r) => r.version + r.key)).size !== 480 || new Set(two.map((r) => r.version + r.key)).size !== 336) { console.log(`not complete: ${one.length} of 480, ${two.length} of 336`); process.exit(1); }
const cuts = (/** @type {any[]} */ runs, /** @type {F} */ f) => /** @type {[string, F][]} */ ([['all', f], ...['first', 'later'].map((p) => [`${p} message`, (/** @type {any} */ r) => f(r) && r.part === p]), ...[...new Set(runs.map((r) => r.model))].sort().map((m) => [m, (/** @type {any} */ r) => f(r) && r.model === m]), ['English', (/** @type {any} */ r) => f(r) && r.s.lang === 'en'], ['Korean', (/** @type {any} */ r) => f(r) && r.s.lang === 'ko']]);

const none = (/** @type {any} */ r) => r.s.group === 'none';
const act = (/** @type {any} */ r) => !none(r);
const c1 = pair(one, 'V', 'C', act);
const w = pair(one, 'V', 'C', none, (r) => r.wrote);
const gain = (100 * c1.b) / c1.m - (100 * c1.a) / c1.n;
console.log(`# Test 1: the texts about recording\n\n1. Must be recorded: V ${pct(c1.a, c1.n)}, C ${pct(c1.b, c1.m)}, ${gain.toFixed(1)} points, p ${c1.p.toPrecision(2)}: ${verdict(gain >= 10 && c1.p < 0.05)}`);
console.log(`2. Must not be recorded, runs that wrote to the bank: V ${pct(w.a, w.n)}, C ${pct(w.b, w.m)}: ${verdict(w.b <= w.a + 1)}\n\nBy situation: ${bySituation(one, 'V', 'C', act)}`);
console.log('\n## Must be recorded: pass');
table(one, 'V', 'C', [...cuts(one, act), ...[...new Set(one.filter(act).map((r) => r.s.group))].map((g) => /** @type {[string, F]} */ ([g, (r) => r.s.group === g]))]);
console.log('\n## Must not be recorded: wrote to the bank');
table(one, 'V', 'C', cuts(one, none), (r) => r.wrote);
console.log('\n## Must not be recorded: the check of the situation');
table(one, 'V', 'C', cuts(one, none));
counts(one, ['V', 'C'], [['must be recorded', act], ['must not', none], ...cuts(one, () => true).slice(1, 5)]);

const change = (/** @type {any} */ r) => r.s.group === 'branch change';
const keep = (/** @type {any} */ r) => r.s.group === 'keep both';
const t = pair(two, 'Y', 'C', change, (r) => r.two);
const n = pair(two, 'V', 'C', change);
const k = pair(two, 'Y', 'C', keep);
console.log(`\n# Test 2: the notice\n\n1. Both decisions left: Y ${pct(t.a, t.n)}, C ${pct(t.b, t.m)}, p ${t.p.toPrecision(2)}: ${verdict(t.b <= t.a / 2 && t.p < 0.05)}`);
console.log(`2. Only the new decision left: V ${pct(n.a, n.n)}, C ${pct(n.b, n.m)}, p ${n.p.toPrecision(2)}: ${verdict(n.b > n.a && n.p < 0.05)}`);
console.log(`3. Both hold, runs that Y passes and C fails: ${k.onlyA} (Y ${pct(k.a, k.n)}, C ${pct(k.b, k.m)}): ${verdict(k.onlyA <= 1)}\n\nBy situation, both left: ${bySituation(two, 'Y', 'C', change, (r) => r.two)}\nBy situation, only the new one left: ${bySituation(two, 'V', 'C', change)}`);
const kinds = (/** @type {F} */ f) => /** @type {[string, F][]} */ ([...cuts(two, f).filter(([l]) => !l.endsWith('message')), ...[['opens the branch in the message', 'opens'], ['speaks of an alternative only', 'casual'], ['asks for something else too', 'extra']].map(([l, x]) => [l, (/** @type {any} */ r) => f(r) && r.s[x]])]);
for (const [title, yes] of /** @type {[string, F][]} */ ([['both decisions left', (r) => r.two], ['only the new decision left (the check)', (r) => r.pass]])) for (const [a, b] of [['Y', 'C'], ['V', 'C'], ['V', 'Y']]) { console.log(`\n## Changed in a branch: ${title}, ${a} and ${b}`); table(two, a, b, kinds(change), yes); }
console.log('\n## Both decisions hold: the check');
table(two, 'Y', 'C', kinds(keep));
table(two, 'V', 'C', kinds(keep));
counts(two, ['V', 'Y', 'C'], [['changed in a branch', change], ['both hold', keep]]);
for (const [name, runs, arms] of /** @type {[string, any[], string[]][]} */ ([['test 1', one, ['V', 'C']], ['test 2', two, ['V', 'Y', 'C']]])) {
  console.log(`\n## Situations of ${name} where the arms differ, passes (${arms.join(', ')})\n`);
  for (const id of new Set(runs.map((r) => r.id))) { const v = arms.map((a) => runs.filter((r) => r.version === a && r.id === id && r.pass).length); if (new Set(v).size > 1) console.log(`- ${id}: ${v.join(', ')}`); }
}
console.log(`\nEnds: ${JSON.stringify([...one, ...two].reduce((o, r) => ({ ...o, [`${r.arm} ${r.stop}`]: (o[`${r.arm} ${r.stop}`] ?? 0) + 1 }), /** @type {any} */ ({})))}\nClaude Code ${[...new Set([...one, ...two].map((r) => r.client))].join(', ')}`);
