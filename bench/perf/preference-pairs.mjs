#!/usr/bin/env node
// Criterion 5 of plan-r2.md: the single-session-preference questions of every run pair together. Free.
//   node bench/perf/preference-pairs.mjs --dir <folder with A-r1 … B-r6> [--abs]
// --abs: the questions with no answer instead (criterion 4 of results/release-v0.9.11/plan.md). A run without such questions is left out.
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

const { values: opt } = parseArgs({ options: { dir: { type: 'string' }, abs: { type: 'boolean', default: false } } });
if (!opt.dir) throw new Error('--dir is required');
/** @returns {Map<string, any>} */
const load = (/** @type {string} */ run) => new Map(fs.readFileSync(path.join(/** @type {string} */ (opt.dir), run, 'results.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((r) => (opt.abs ? r.abstention : r.question_type === 'single-session-preference' && !r.abstention)).map((r) => [r.question_id, r]));
const mcnemar = (/** @type {number} */ b, /** @type {number} */ c) => {
  let p = 0;
  let k = 1;
  for (let i = 0; i <= Math.min(b, c); i++) { p += k; k = (k * (b + c - i)) / (i + 1); }
  return Math.min(1, (2 * p) / 2 ** (b + c));
};
const runs = fs.readdirSync(opt.dir).filter((d) => /^A-r\d+$/.test(d)).map((d) => d.slice(3)).sort();
const all = { n: 0, a: 0, b: 0, onlyA: 0, onlyB: 0, inA: 0, inB: 0 };
/** @type {Map<string, number[]>} */
const byQ = new Map();
console.log('| run | pairs | A correct | B correct | B−A (points) | only A / only B | A tokens | B tokens |\n|---|---:|---:|---:|---:|---:|---:|---:|');
const line = (/** @type {string} */ label, /** @type {typeof all} */ s) => console.log(`| ${label} | ${s.n} | ${s.a} (${((100 * s.a) / s.n).toFixed(1)}%) | ${s.b} (${((100 * s.b) / s.n).toFixed(1)}%) | ${((100 * (s.b - s.a)) / s.n).toFixed(1)} | ${s.onlyA} / ${s.onlyB} | ${Math.round(s.inA / s.n)} | ${Math.round(s.inB / s.n)} |`);
for (const r of runs) {
  const [A, B] = [load(`A-r${r}`), load(`B-r${r}`)];
  if (A.size === 0 && B.size === 0) continue;
  if (A.size !== B.size) throw new Error(`run ${r}: ${A.size} questions in A, ${B.size} in B`);
  const s = { n: 0, a: 0, b: 0, onlyA: 0, onlyB: 0, inA: 0, inB: 0 };
  for (const [id, x] of A) {
    const y = B.get(id);
    if (!y) throw new Error(`run ${r}: ${id} has no pair`);
    const q = byQ.get(id) ?? [0, 0];
    s.n++;
    if (x.correct) { s.a++; q[0]++; }
    if (y.correct) { s.b++; q[1]++; }
    if (x.correct && !y.correct) s.onlyA++;
    if (!x.correct && y.correct) s.onlyB++;
    s.inA += x.input_tokens;
    s.inB += y.input_tokens;
    byQ.set(id, q);
  }
  line(r, s);
  for (const k of /** @type {(keyof typeof all)[]} */ (Object.keys(all))) all[k] += s[k];
}
line('all', all);
console.log(`\nMcNemar (exact, two-sided) over ${all.n} pairs: p = ${mcnemar(all.onlyA, all.onlyB).toFixed(3)}`);
const d = [...byQ.values()].map(([a, b]) => b - a);
console.log(`Questions (${d.length}) with more correct runs in A: ${d.filter((x) => x < 0).length}, in B: ${d.filter((x) => x > 0).length}, equal: ${d.filter((x) => x === 0).length}`);
