#!/usr/bin/env node
// Where do the input tokens of the hook path go? No LLM: reads finished runs (bench/longmemeval/run.mjs --trace).
//
//   node bench/perf/hook-token-diag.mjs --runs <dir of s500-<arm>-<run>.jsonl> [--arms A,B0,B] [--pages pages.jsonl]
//
// Every tool call is one more model turn, and each turn sends everything again. So the input of an answer with t turns is
//   F*t (system prompt, guide, tool definitions) + a*(ledger chars)*t + b*Σ(result chars * turns that follow it)
// F, a and b are fitted by least squares over all answers. Shares are therefore estimates; the sum is checked against the
// measured mean. --pages: one row per question {id, ev, page1, resume} (hook output and its first resume page, replayed
// without a model) to split the resume page by what it repeats.
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

const { values: opt } = parseArgs({ options: { runs: { type: 'string' }, arms: { type: 'string', default: 'A,B0,B' }, pages: { type: 'string' } } });
if (!opt.runs) throw new Error('--runs is required');
const read = (/** @type {string} */ f) => fs.readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
/** @type {Record<string, any[]>} */
const arms = Object.fromEntries(opt.arms.split(',').map((a) => [a, ['r1', 'r2'].flatMap((r) => read(path.join(String(opt.runs), `s500-${a}-${r}.jsonl`)))]));

const X = [];
const Y = [];
for (const r of Object.values(arms).flat()) {
  const seq = r.tool_seq ?? [];
  if (seq.length !== r.answer_turns - 1) continue; // two calls in one turn: position unknown
  X.push([r.answer_turns, r.auto_chars * r.answer_turns, seq.reduce((s, t, i) => s + t.chars * (r.answer_turns - 1 - i), 0)]);
  Y.push(r.input_tokens);
}
const M = [0, 1, 2].map((i) => [...[0, 1, 2].map((j) => X.reduce((s, x) => s + x[i] * x[j], 0)), X.reduce((s, x, k) => s + x[i] * Y[k], 0)]);
for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) if (k !== i) {
  const f = M[k][i] / M[i][i];
  for (let j = 0; j < 4; j++) M[k][j] -= f * M[i][j];
}
const [F, a, b] = M.map((r, i) => r[3] / r[i]);
const rmse = Math.sqrt(X.reduce((s, x, k) => s + (Y[k] - F * x[0] - a * x[1] - b * x[2]) ** 2, 0) / X.length);
console.log(`fit over ${X.length} answers: F = ${F.toFixed(0)} tokens per turn, ledger ${a.toFixed(3)} and results ${b.toFixed(3)} tokens per character, rmse ${rmse.toFixed(0)}\n`);
console.log('| Arm | first turn: fixed | first turn: ledger | more turns: fixed again | more turns: ledger again | resume results | recall results | read results | sum | measured |');
console.log('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
for (const [name, rows] of Object.entries(arms)) {
  const p = { ff: 0, fl: 0, xf: 0, xl: 0, resume: 0, recall: 0, read: 0 };
  for (const r of rows) {
    const t = r.answer_turns;
    p.ff += F; p.fl += a * r.auto_chars; p.xf += F * (t - 1); p.xl += a * r.auto_chars * (t - 1);
    (r.tool_seq ?? []).forEach((/** @type {any} */ x, /** @type {number} */ i) => { p[/** @type {'resume'} */ (x.tool)] += b * x.chars * Math.max(1, t - 1 - i); });
  }
  const v = Object.values(p).map((x) => Math.round(x / rows.length));
  console.log(`| ${name} | ${v.join(' | ')} | ${v.reduce((s, x) => s + x, 0)} | ${Math.round(rows.reduce((s, r) => s + r.input_tokens, 0) / rows.length)} |`);
}
console.log('\n| Arm | answers that called resume | page 1 already complete | of those correct | page 1 complete, no resume: correct | resume brought new evidence | no-answer questions among callers |  tokens of resume calls made with page 1 complete, per answer over all |');
console.log('|---|---:|---:|---:|---:|---:|---:|---:|');
for (const [name, rows] of Object.entries(arms)) {
  const c = rows.filter((r) => r.resume_calls > 0);
  if (!c.length) continue;
  const done = c.filter((r) => r.auto_complete);
  const no = rows.filter((r) => r.auto_complete && !r.resume_calls);
  let extra = 0;
  for (const r of done) r.tool_seq.forEach((/** @type {any} */ x, /** @type {number} */ i) => { if (x.tool === 'resume') extra += F + a * r.auto_chars + b * x.chars * (r.answer_turns - 1 - i); });
  console.log(`| ${name} | ${c.length} | ${done.length} | ${done.filter((r) => r.correct).length} | ${no.filter((r) => r.correct).length} / ${no.length} | ${c.filter((r) => r.tool_seq.some((/** @type {any} */ x) => x.tool === 'resume' && x.new_evidence)).length} | ${c.filter((r) => r.abstention).length} | ${Math.round(extra / rows.length)} |`);
}
if (opt.pages) {
  const pages = read(opt.pages).filter((d) => d.resume);
  /** @type {Record<string, {chars: number, gold: number}>} */
  const parts = {};
  let total = 0;
  for (const d of pages) {
    const p1 = new Set([...d.page1.matchAll(/^[▶-] ev#(\d+) /gm)].map((m) => Number(m[1])));
    for (const l of d.resume.split('\n')) {
      const m = /^[▶-] ev#(\d+) (\w+)/.exec(l);
      const k = !m ? 'headings and notes' : `${p1.has(Number(m[1])) ? 'on page 1 already' : 'new'}, ${m[2]}`;
      const o = (parts[k] ??= { chars: 0, gold: 0 });
      o.chars += l.length + 1;
      total += l.length + 1;
      if (m && d.ev.includes(Number(m[1])) && !p1.has(Number(m[1]))) o.gold++;
    }
  }
  console.log(`\nFirst resume page, ${pages.length} questions, mean ${Math.round(total / pages.length)} characters:\n\n| lines | share of characters | evidence turns not on page 1 |\n|---|---:|---:|`);
  for (const [k, o] of Object.entries(parts).sort((x, y) => y[1].chars - x[1].chars)) console.log(`| ${k} | ${((100 * o.chars) / total).toFixed(1)}% | ${o.gold} |`);
}
