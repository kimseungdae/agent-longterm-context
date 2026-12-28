#!/usr/bin/env node
// Tables of results/state-tools-default/results-4.md, and the criteria 1 to 3 of plan-4.md. No model.
//
//   node bench/state-tools/midchat-report.mjs <dir>...                                    tables, arm by arm (development runs)
//   node bench/state-tools/midchat-report.mjs --confirm <dir> [--need 1152]                the confirmation: arms V-later, F-later, V-long, F-long.
//                                                                                         Prints nothing but a count while runs are missing
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { mcnemar, passed, SCENARIOS } from './check.mjs';

const MESSAGES = new Map(JSON.parse(fs.readFileSync(new URL('./messages-dev.json', import.meta.url), 'utf8')).map((/** @type {any} */ m) => [m.id, m]));

const { values: opt, positionals } = parseArgs({ allowPositionals: true, options: { confirm: { type: 'string' }, need: { type: 'string', default: '1152' } } });
const WRITERS = ['context_apply', 'context_log', 'context_probe'];
const read = (/** @type {string} */ dir) => fs.readFileSync(path.join(dir, 'runs.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => {
  const r = JSON.parse(l);
  const s = SCENARIOS.find((x) => x.id === r.id);
  const done = r.calls.filter((/** @type {any} */ c) => WRITERS.includes(c.name) && !c.error);
  // a set of plain messages (--messages) has no situation here: only what was written counts
  return { ...r, s: s ?? { group: /oneoff/.test(r.id) ? 'none' : 'said in passing', type: MESSAGES.get(r.id)?.arguable ? 'one task only, with something that could be a lasting fact' : 'one task only', lang: r.id.slice(0, 2) }, pass: s ? passed(r) : done.length > 0, wrote: done.length > 0,
    asked: r.calls.some((/** @type {any} */ c) => c.name === 'context_apply'), lowered: done.some((/** @type {any} */ c) => /inferred 로 저장/.test(c.result ?? '')) };
});
/** @typedef {(r: any) => boolean} F */
const pct = (/** @type {number} */ x, /** @type {number} */ n) => (n ? `${x}/${n} (${((100 * x) / n).toFixed(1)}%)` : '-');
const mean = (/** @type {number[]} */ v) => (v.length ? v.reduce((a, x) => a + x, 0) / v.length : NaN);
const none = (/** @type {any} */ r) => r.s.group === 'none';
const act = (/** @type {any} */ r) => !none(r);
const key = (/** @type {any} */ r) => `${r.round}|${r.model}|${r.id}`;
function pair(/** @type {any[]} */ runs, /** @type {string} */ a, /** @type {string} */ b, /** @type {F} */ f, /** @type {F} */ yes = (r) => r.pass) {
  const [A, B] = [a, b].map((v) => runs.filter((r) => r.arm === v && f(r)));
  const other = new Map(B.map((r) => [key(r), yes(r)]));
  const onlyA = A.filter((r) => yes(r) && other.get(key(r)) === false).length;
  const onlyB = A.filter((r) => !yes(r) && other.get(key(r)) === true).length;
  return { n: A.length, m: B.length, a: A.filter(yes).length, b: B.filter(yes).length, onlyA, onlyB, p: mcnemar(onlyA, onlyB) };
}
const p = (/** @type {number} */ x) => (x < 0.001 ? '< 0.001' : x.toPrecision(2));

function tables(/** @type {any[]} */ runs) {
  const arms = [...new Set(runs.map((r) => r.arm))].sort();
  const models = [...new Set(runs.map((r) => r.model))].sort();
  /** @type {[string, F][]} */
  const cuts = [['all', () => true], ...models.map((m) => /** @type {[string, F]} */ ([m, (r) => r.model === m])), ['English', (r) => r.s.lang === 'en'], ['Korean', (r) => r.s.lang === 'ko'],
    ...[...new Set(runs.filter(act).map((r) => r.s.group))].map((g) => /** @type {[string, F]} */ ([g, (r) => r.s.group === g]))];
  console.log(`\nMust be recorded: passes, and in brackets the runs that wrote something\n\n| | ${arms.join(' | ')} |\n|---|${arms.map(() => '---:').join('|')}|`);
  for (const [label, f] of cuts) console.log(`| ${label} | ${arms.map((a) => { const v = runs.filter((r) => r.arm === a && act(r) && f(r)); return v.length ? `${v.filter((r) => r.pass).length}/${v.length} (${v.filter((r) => r.wrote).length})` : '-'; }).join(' | ')} |`);
  console.log(`\n| | ${arms.join(' | ')} |\n|---|${arms.map(() => '---:').join('|')}|`);
  const row = (/** @type {string} */ label, /** @type {(v: any[]) => string|number} */ g, /** @type {F} */ f) => console.log(`| ${label} | ${arms.map((a) => { const v = runs.filter((r) => r.arm === a && f(r)); return v.length ? g(v) : '-'; }).join(' | ')} |`);
  row('must not be recorded: runs that wrote', (v) => `${v.filter((r) => r.wrote).length}/${v.length}`, none);
  for (const k of [...new Set(runs.filter(none).map((r) => r.s.type))].sort()) row(`- ${k}`, (v) => `${v.filter((r) => r.wrote).length}/${v.length}`, (r) => none(r) && r.s.type === k);
  row('confirmed asked for, stored as inferred', (v) => v.filter((r) => r.lowered).length, act);
  row('input tokens, must be recorded', (v) => Math.round(mean(v.map((r) => r.input))), act);
  row('input tokens, must not', (v) => Math.round(mean(v.map((r) => r.input))), none);
  row('turns, must be recorded', (v) => mean(v.map((r) => r.turns)).toFixed(2), act);
  for (const b of arms.slice(1)) for (const [label, f] of cuts.slice(0, 1 + models.length)) { const x = pair(runs, arms[0], b, (r) => act(r) && f(r)); if (x.n && x.m) console.log(`\n${label}: only ${arms[0]} passes ${x.onlyA}, only ${b} passes ${x.onlyB}, exact McNemar p ${p(x.p)}`); }
  console.log(`\nClaude Code ${[...new Set(runs.map((r) => r.version))].join(', ')}; ${runs.length} runs, ${runs.map((r) => r.finished).sort()[0]} to ${runs.map((r) => r.finished).sort().at(-1)}`);
}

if (opt.confirm) {
  const runs = read(opt.confirm);
  const ids = new Set(runs.map((r) => `${r.arm}|${key(r)}`));
  if (runs.length !== Number(opt.need) || ids.size !== runs.length) { console.log(`not complete: ${runs.length} of ${opt.need}`); process.exit(1); }
  const verdict = (/** @type {boolean} */ ok) => (ok ? 'met' : '**NOT MET**');
  const gain = (/** @type {any} */ x) => (100 * x.b) / x.m - (100 * x.a) / x.n;
  const later = pair(runs, 'V-later', 'F-later', act);
  const long = pair(runs, 'V-long', 'F-long', act);
  const wrong = ['later', 'long'].map((c) => pair(runs, `V-${c}`, `F-${c}`, none, (r) => r.wrote));
  console.log(`1. Later message, must be recorded: V ${pct(later.a, later.n)}, F ${pct(later.b, later.m)}, ${gain(later).toFixed(1)} points, p ${p(later.p)}: ${verdict(gain(later) >= 10 && later.p < 0.05)}`);
  console.log(`2. Must not be recorded, runs that wrote: later V ${wrong[0].a}, F ${wrong[0].b} of ${wrong[0].m}; long V ${wrong[1].a}, F ${wrong[1].b} of ${wrong[1].m}: ${verdict(wrong[0].b + wrong[1].b <= wrong[0].a + wrong[1].a + 1)}`);
  console.log(`3. Long chat, must be recorded: V ${pct(long.a, long.n)}, F ${pct(long.b, long.m)}, ${gain(long).toFixed(1)} points, p ${p(long.p)}: ${verdict(long.b > long.a && long.p < 0.05)}`);
  for (const c of ['later', 'long']) { console.log(`\n## ${c}`); tables(runs.filter((r) => r.arm.endsWith(c)).map((r) => ({ ...r, arm: r.arm.startsWith('V') ? 'A: V' : 'F' }))); }
} else for (const d of positionals) { console.log(`\n## ${path.basename(d)}`); tables(read(d)); }
