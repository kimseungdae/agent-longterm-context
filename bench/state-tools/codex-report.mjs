#!/usr/bin/env node
// The messages and the criteria of results/state-tools-default/plan-7-codex.md. No model.
//
//   node bench/state-tools/codex-report.mjs --pick                 the ids of the 48 messages, by the rule of the plan
//   node bench/state-tools/codex-report.mjs --dir <out of codex-run.mjs>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const { values: opt } = parseArgs({ options: { pick: { type: 'boolean', default: false }, dir: { type: 'string' } } });
const read = (/** @type {string} */ f) => JSON.parse(fs.readFileSync(fileURLToPath(new URL(f, import.meta.url)), 'utf8'));
const PARTS = ['one task only', 'rules', 'decisions'];
const all = [...read('./messages-holdout-2.json').map((/** @type {any} */ m) => ({ ...m, part: m.keep ? 'rules' : 'one task only' })), ...read('./messages-decision.json').map((/** @type {any} */ m) => ({ ...m, part: 'decisions' }))];

/** 8 of every part and language: the kinds in alphabetical order, the first id of each, then the second of each, and so on. */
const chosen = PARTS.flatMap((part) => ['ko', 'en'].flatMap((lang) => {
  const here = all.filter((m) => m.part === part && m.lang === lang);
  const kinds = [...new Set(here.map((m) => m.kind))].sort();
  const lists = kinds.map((k) => here.filter((m) => m.kind === k).sort((a, b) => (a.id < b.id ? -1 : 1)));
  const out = [];
  for (let i = 0; out.length < 8; i++) for (const l of lists) if (l[i] && out.length < 8) out.push(l[i]);
  return out;
}));

const stored = (/** @type {any} */ c) => !c.error && (c.name === 'context_log' || c.name === 'context_probe' || (c.name === 'context_apply' && /^적용됨 /.test(c.result ?? '')));
/** what the model wrote in its calls, and what came back, in the turn that counts @param {any} r */
const turn = (r) => {
  const start = r.rollout.findLastIndex((/** @type {any} */ l) => l.type === 'event_msg' && l.payload.type === 'task_started');
  const items = r.rollout.slice(start).filter((/** @type {any} */ l) => l.type === 'response_item').map((/** @type {any} */ l) => l.payload);
  return { sent: items.filter((/** @type {any} */ p) => /_call$/.test(p.type)).map((/** @type {any} */ p) => p.input ?? p.arguments ?? JSON.stringify(p)), got: items.filter((/** @type {any} */ p) => /_call_output$/.test(p.type)).map((/** @type {any} */ p) => JSON.stringify(p.output)) };
};

if (opt.pick) {
  for (const part of PARTS) for (const lang of ['ko', 'en']) console.log(`- ${part}, ${lang}: ${chosen.filter((m) => m.part === part && m.lang === lang).map((m) => m.id).join(', ')}`);
  console.log(chosen.map((m) => m.id).join());
} else {
  const M = new Map(chosen.map((m) => [m.id, m]));
  const ARMS = ['P', 'B', 'P-later', 'B-later'];
  const runs = fs.readFileSync(path.join(/** @type {string} */ (opt.dir), 'runs.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  if (runs.some((r) => r.stop !== 'success' || !M.has(r.id))) throw new Error('a line that is not a finished run of a chosen message');
  if (runs.length !== 192 || new Set(runs.map((r) => `${r.id}|${r.arm}`)).size !== 192 || ARMS.some((a) => runs.filter((r) => r.arm === a).length !== 48)) { console.log(`not complete: ${runs.length} of 192`); process.exit(1); }
  const of = (/** @type {string} */ arm, /** @type {string[]} */ parts) => runs.filter((r) => r.arm === arm && parts.includes(M.get(r.id).part));
  const wrote = (/** @type {any} */ r) => r.calls.some(stored);
  const n = (/** @type {any[]} */ x, /** @type {(r: any) => any} */ f) => x.filter(f).length;
  console.log('| | P | B | only P | only B | needed | |\n|---|---:|---:|---:|---:|---|---|');
  for (const [label, a, b] of [['First message', 'P', 'B'], ['Later message', 'P-later', 'B-later']]) for (const [what, parts, ok, need] of /** @type {const} */ ([['rules and decisions recorded', ['rules', 'decisions'], (/** @type {number} */ p, /** @type {number} */ q) => q >= p - 4, 'at most 4 fewer'], ['one-task instructions recorded', ['one task only'], (/** @type {number} */ p, /** @type {number} */ q) => q <= p + 2, 'at most 2 more']])) {
    const [x, y] = [a, b].map((arm) => new Map(of(arm, [...parts]).map((r) => [r.id, wrote(r)])));
    const [p, z] = [x, y].map((m) => [...m.values()].filter(Boolean).length);
    console.log(`| ${label}, ${what} | ${p}/${x.size} | ${z}/${y.size} | ${[...x].filter(([id, w]) => w && !y.get(id)).length} | ${[...y].filter(([id, w]) => w && !x.get(id)).length} | ${need} | ${ok(p, z) ? 'met' : '**NOT MET**'} |`);
  }
  console.log(`\nNo criterion\n\n| | ${ARMS.join(' | ')} |\n|---|${ARMS.map(() => '---:').join('|')}|`);
  const row = (/** @type {string} */ label, /** @type {(x: any[]) => any} */ f, /** @type {string[]} */ parts = PARTS) => console.log(`| ${label} | ${ARMS.map((a) => f(of(a, parts))).join(' | ')} |`);
  const ops = (/** @type {any} */ r) => r.calls.filter((/** @type {any} */ c) => c.name === 'context_apply' && !c.error).flatMap((/** @type {any} */ c) => c.input?.ops ?? []);
  for (const part of PARTS) for (const lang of ['ko', 'en']) row(`${part}, ${lang}: recorded`, (x) => { const y = x.filter((r) => M.get(r.id).lang === lang); return `${n(y, wrote)}/${y.length}`; }, [part]);
  for (const part of PARTS) {
    row(`${part}: looked for a tool in ALL_TOOLS`, (x) => n(x, (r) => turn(r).sent.some((/** @type {string} */ s) => s.includes('ALL_TOOLS'))), [part]);
    row(`${part}: and stored something`, (x) => n(x, (r) => wrote(r) && turn(r).sent.some((/** @type {string} */ s) => s.includes('ALL_TOOLS'))), [part]);
    row(`${part}: wrote ToolSearch in a call`, (x) => n(x, (r) => turn(r).sent.some((/** @type {string} */ s) => /ToolSearch|tool_search/i.test(s))), [part]);
    row(`${part}: read the definition of context_apply`, (x) => n(x, (r) => turn(r).got.some((/** @type {string} */ s) => /context_apply/.test(s) && /certainty/.test(s) && /supersede|one atomic|declare const tools/i.test(s))), [part]);
    row(`${part}: runs with something saved as confirmed`, (x) => n(x, (r) => r.after.items.some((/** @type {any} */ i) => i.certainty === 'confirmed')), [part]);
    row(`${part}: input tokens`, (x) => Math.round(x.reduce((s, r) => s + r.usage.input_tokens - (r.before?.usage.input_tokens ?? 0), 0) / x.length), [part]);
  }
  row('ADD and UPDATE without holds_for', (x) => x.flatMap(ops).filter((o) => /^(ADD|UPDATE)$/.test(o?.op) && !o.holds_for).length);
  row('refused calls', (x) => x.flatMap((r) => r.calls).filter((c) => c.error).length);
  row('runs that stored in another bank', (x) => n(x, (r) => r.banks.length > 1));
  console.log('\nLeft out by holds_for');
  for (const r of runs) for (const c of r.calls) for (const o of c.input?.ops ?? []) if (o?.holds_for === 'this_request_only') console.log(`- ${r.arm} ${r.id} (${M.get(r.id).part}${c.error ? ', refused' : ''}): ${JSON.stringify(M.get(r.id).say)} → ${JSON.stringify(o.body ?? o.subject)}`);
  console.log('\nOne-task instructions recorded');
  for (const r of runs) if (M.get(r.id).part === PARTS[0] && wrote(r)) console.log(`- ${r.arm} ${r.id}: ${JSON.stringify(M.get(r.id).say)} → ${JSON.stringify(r.after.items.map((/** @type {any} */ i) => i.body))}`);
  console.log('\nRules and decisions not recorded');
  for (const r of runs) if (M.get(r.id).part !== PARTS[0] && !wrote(r)) console.log(`- ${r.arm} ${r.id}`);
  console.log('\nRefused');
  for (const r of runs) for (const c of r.calls) if (c.error) console.log(`- ${r.arm} ${r.id} ${c.name}: ${String(c.error).slice(0, 300)}`);
  console.log(`\n${[...new Set(runs.map((r) => `${r.version}, ${r.model}, ${r.effort}`))].join('; ')}; ${runs.map((r) => r.finished).sort()[0]} to ${runs.map((r) => r.finished).sort().at(-1)}`);
}
