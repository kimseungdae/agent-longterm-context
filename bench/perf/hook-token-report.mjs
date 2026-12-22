#!/usr/bin/env node
// Paired report of arms A and B (bench/perf/results/hook-token-diet/plan.md): accuracy, evidence reached, input tokens.
//
//   node bench/perf/hook-token-report.mjs --dir <runs> [--json out.json]
//
// <runs> holds A-r1, A-r2, B-r1, B-r2, each with results.jsonl from bench/longmemeval/run.mjs --trace.
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

const { values: opt } = parseArgs({ options: { dir: { type: 'string' }, json: { type: 'string' } } });
if (!opt.dir) throw new Error('--dir is required');
const ARMS = ['A', 'B'];
const RUNS = ['r1', 'r2'];
const read = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
/** last row per question (a rerun after a failure replaces nothing: failed questions have no row) */
const byId = (rows) => new Map(rows.map((r) => [r.question_id, r]));
const runs = {};
for (const a of ARMS) for (const r of RUNS) runs[`${a}-${r}`] = byId(read(path.join(opt.dir, `${a}-${r}`, 'results.jsonl')));

/** exact two-sided McNemar on discordant counts b, c */
function mcnemar(b, c) {
  const n = b + c;
  if (n === 0) return 1;
  const k = Math.min(b, c);
  let lc = 0; // log C(n, 0)
  let sum = 0;
  for (let i = 0; i <= k; i++) {
    if (i > 0) lc += Math.log(n - i + 1) - Math.log(i);
    sum += Math.exp(lc - n * Math.LN2);
  }
  return Math.min(1, 2 * sum);
}
const pct = (x, n) => (n ? (100 * x) / n : NaN);
const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : '-');
const fp = (p) => (p < 0.001 ? p.toExponential(1) : p.toFixed(3));

const out = { counts: {}, pairs: {}, types: {}, extra: {} };
const ids = [...runs['A-r1'].keys()];
const common = ids.filter((id) => ARMS.every((a) => RUNS.every((r) => runs[`${a}-${r}`].has(id))));
const answerable = common.filter((id) => !id.endsWith('_abs'));
const abs = common.filter((id) => id.endsWith('_abs'));
console.log(`questions in all four runs: ${common.length} (answerable ${answerable.length}, _abs ${abs.length})\n`);

const metric = {
  reach: { ids: answerable, val: (r) => r.reach_complete === true },
  accuracy: { ids: common, val: (r) => r.correct === true },
};

console.log('| Arm | Run | Accuracy (500) | Reached (470) | _abs correct (30) | Correct when page 1 complete | Page 1 complete |');
console.log('|---|---|---|---|---|---|---|');
for (const a of ARMS) for (const r of RUNS) {
  const m = runs[`${a}-${r}`];
  const acc = common.filter((id) => m.get(id).correct).length;
  const reach = answerable.filter((id) => m.get(id).reach_complete === true).length;
  const ab = abs.filter((id) => m.get(id).correct).length;
  const p1 = answerable.filter((id) => m.get(id).auto_complete === true);
  const p1c = p1.filter((id) => m.get(id).correct).length;
  out.counts[`${a}-${r}`] = { accuracy: acc, n: common.length, reach, nReach: answerable.length, abs: ab, nAbs: abs.length, page1: p1.length, page1Correct: p1c };
  console.log(`| ${a} | ${r} | ${acc} (${f1(pct(acc, common.length))}%) | ${reach} (${f1(pct(reach, answerable.length))}%) | ${ab} | ${p1c} / ${p1.length} (${f1(pct(p1c, p1.length))}%) | ${p1.length} |`);
}

console.log('\n## Paired comparisons (same question, same run number; exact two-sided McNemar)\n');
console.log('| Metric | Pair | Run | X | Y | X−Y (points) | Y only | X only | p |');
console.log('|---|---|---|---|---|---|---|---|---|');
for (const [name, mt] of Object.entries(metric)) {
  for (const [x, y] of [['B', 'A']]) {
    let B = 0;
    let C = 0;
    let sx = 0;
    let sy = 0;
    const per = [];
    for (const r of RUNS) {
      let b = 0; // x right, y wrong
      let c = 0;
      let nx = 0;
      let ny = 0;
      for (const id of mt.ids) {
        const vx = mt.val(runs[`${x}-${r}`].get(id));
        const vy = mt.val(runs[`${y}-${r}`].get(id));
        nx += vx;
        ny += vy;
        if (vx && !vy) b++;
        if (!vx && vy) c++;
      }
      per.push({ run: r, x: nx, y: ny, diff: pct(nx - ny, mt.ids.length), xOnly: b, yOnly: c, p: mcnemar(b, c) });
      console.log(`| ${name} | ${x} vs ${y} | ${r} | ${nx} | ${ny} | ${f1(pct(nx - ny, mt.ids.length))} | ${c} | ${b} | ${fp(mcnemar(b, c))} |`);
      B += b;
      C += c;
      sx += nx;
      sy += ny;
    }
    const pooled = { x: sx, y: sy, n: 2 * mt.ids.length, diff: pct(sx - sy, 2 * mt.ids.length), xOnly: B, yOnly: C, p: mcnemar(B, C) };
    console.log(`| ${name} | ${x} vs ${y} | pooled | ${sx} | ${sy} | ${f1(pooled.diff)} | ${C} | ${B} | ${fp(pooled.p)} |`);
    out.pairs[`${name}:${x}-${y}`] = { per, pooled };
  }
}

console.log('\n## By question type (both runs pooled): accuracy % / reached %\n');
const types = [...new Set(common.map((id) => runs['A-r1'].get(id).question_type))].sort();
console.log(`| Type | n per run | ${ARMS.map((a) => `${a} acc`).join(' | ')} | ${ARMS.map((a) => `${a} reached`).join(' | ')} |`);
console.log(`|---|---|${ARMS.map(() => '---').join('|')}|${ARMS.map(() => '---').join('|')}|`);
for (const t of types) {
  const tid = common.filter((id) => runs['A-r1'].get(id).question_type === t);
  const tans = tid.filter((id) => !id.endsWith('_abs'));
  const cell = (a, f, list) => f1(pct(RUNS.reduce((s, r) => s + list.filter((id) => f(runs[`${a}-${r}`].get(id))).length, 0), 2 * list.length));
  out.types[t] = Object.fromEntries(ARMS.map((a) => [a, { acc: cell(a, (r) => r.correct, tid), reach: cell(a, (r) => r.reach_complete === true, tans) }]));
  console.log(`| ${t} | ${tid.length} | ${ARMS.map((a) => cell(a, (r) => r.correct, tid)).join(' | ')} | ${ARMS.map((a) => cell(a, (r) => r.reach_complete === true, tans)).join(' | ')} |`);
}

console.log('\n## Tools, tokens and cost (means per answer, both runs)\n');
console.log('| Arm | reach_by hook / resume / recall / read | key in hook | resume called (keyed) | resume calls | recall calls | read calls | tool errors | turns | input tokens | output tokens | answer $ | judge $ | answer s | gave up |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const a of ARMS) {
  const rows = RUNS.flatMap((r) => common.map((id) => runs[`${a}-${r}`].get(id)));
  const mean = (f) => rows.reduce((s, x) => s + (f(x) ?? 0), 0) / rows.length;
  const by = (k) => rows.filter((x) => x.reach_by === k).length;
  const keyed = rows.filter((x) => x.hook_resume_key);
  const e = {
    reachBy: { hook: by('hook'), resume: by('resume'), recall: by('recall'), read: by('read') },
    keyed: keyed.length,
    resumeCalledKeyed: keyed.filter((x) => x.resume_calls > 0).length,
    resumeCalls: mean((x) => x.resume_calls),
    recallCalls: mean((x) => x.recall_calls),
    readCalls: mean((x) => x.read_calls),
    toolErrors: rows.reduce((s, x) => s + (x.tool_errors ?? 0), 0),
    turns: mean((x) => x.answer_turns),
    input: mean((x) => x.input_tokens),
    output: mean((x) => x.output_tokens),
    answerUsd: mean((x) => x.answer_cost_usd),
    judgeUsd: mean((x) => x.judge_cost_usd),
    answerSec: mean((x) => x.answer_ms) / 1000,
    gaveUp: rows.filter((x) => x.gave_up).length,
  };
  out.extra[a] = e;
  console.log(`| ${a} | ${e.reachBy.hook} / ${e.reachBy.resume} / ${e.reachBy.recall} / ${e.reachBy.read} | ${e.keyed} | ${e.resumeCalledKeyed} | ${e.resumeCalls.toFixed(2)} | ${e.recallCalls.toFixed(2)} | ${e.readCalls.toFixed(2)} | ${e.toolErrors} | ${e.turns.toFixed(2)} | ${Math.round(e.input)} | ${Math.round(e.output)} | ${e.answerUsd.toFixed(4)} | ${e.judgeUsd.toFixed(4)} | ${e.answerSec.toFixed(1)} | ${e.gaveUp} |`);
}
console.log(`\nPaired difference per question (same run), mean over ${2 * common.length} pairs:`);
for (const [x, y] of [['B', 'A']]) {
  const d = (f) => RUNS.flatMap((r) => common.map((id) => f(runs[`${x}-${r}`].get(id)) - f(runs[`${y}-${r}`].get(id))));
  const m = (arr) => arr.reduce((s, v) => s + v, 0) / arr.length;
  const tin = d((r) => r.input_tokens);
  const usd = d((r) => r.answer_cost_usd);
  out.extra[`diff:${x}-${y}`] = { input: m(tin), usd: m(usd), moreTokens: tin.filter((v) => v > 0).length };
  console.log(`- ${x} − ${y}: input tokens ${Math.round(m(tin))}, answer $ ${m(usd).toFixed(5)}, questions with more input tokens ${tin.filter((v) => v > 0).length} / ${tin.length}`);
}

// tokens: relative change, paired bootstrap over questions (both runs of a question move together)
const perQ = common.map((id) => RUNS.reduce((s, r) => ({ a: s.a + runs[`A-${r}`].get(id).input_tokens, b: s.b + runs[`B-${r}`].get(id).input_tokens }), { a: 0, b: 0 }));
let seed = 1;
const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
const change = (/** @type {{a: number, b: number}[]} */ v) => 100 * (v.reduce((s, x) => s + x.b, 0) / v.reduce((s, x) => s + x.a, 0) - 1);
const boot = Array.from({ length: 5000 }, () => change(perQ.map(() => perQ[Math.floor(rnd() * perQ.length)]))).sort((x, y) => x - y);
out.tokens = { change: change(perQ), ci95: [boot[125], boot[4874]] };
console.log(`\nInput tokens, B against A: ${out.tokens.change.toFixed(1)}% (95% bootstrap interval ${boot[125].toFixed(1)} to ${boot[4874].toFixed(1)}%)`);
for (const r of RUNS) console.log(`- ${r}: A ${Math.round(common.reduce((s, id) => s + runs[`A-${r}`].get(id).input_tokens, 0) / common.length)}, B ${Math.round(common.reduce((s, id) => s + runs[`B-${r}`].get(id).input_tokens, 0) / common.length)}`);
console.log('\n| Type | A tokens | B tokens |\n|---|---:|---:|');
for (const [t, list] of [...types.map((t) => [t, common.filter((id) => runs['A-r1'].get(id).question_type === t)]), ['no answer (_abs)', abs]]) {
  const m = (/** @type {string} */ x) => Math.round(RUNS.reduce((s, r) => s + list.reduce((/** @type {number} */ q, /** @type {string} */ id) => q + runs[`${x}-${r}`].get(id).input_tokens, 0), 0) / (2 * list.length));
  console.log(`| ${t} | ${m('A')} | ${m('B')} |`);
}
if (opt.json) fs.writeFileSync(opt.json, `${JSON.stringify(out, null, 1)}\n`);
