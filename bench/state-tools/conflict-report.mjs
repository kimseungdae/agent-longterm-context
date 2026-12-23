#!/usr/bin/env node
// Do the old and the new decision both stay active after the user changed a decision? Counts from saved records, no model.
//
//   node bench/state-tools/conflict-report.mjs <runs.jsonl> [<runs.jsonl> ...]
//
// A run counts as "both active" when the seeded item is still visible in the place of the change (the branch, or main) and a new active item
// without a predecessor stands next to it there. "Id seen before the ADD": `#<id>` was in the <state> of the message (setups eager and search always
// show it), in the hook output (real), or the model had called context_state or context_recall before. "ADD last": no later memory call.
import fs from 'node:fs';
import { SCENARIOS } from './check.mjs';

/** the situations in which the user changes a seeded item, with the item */
const CHANGE = new Map(SCENARIOS.filter((s) => s.group === 'branch replace' || s.group === 'UPDATE' || s.id.endsWith('-branch-update') || / change$/.test(s.group)).map((s) => [s.id, 1]));

const rows = [];
for (const file of process.argv.slice(2)) {
  for (const r of fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))) {
    const old = CHANGE.get(r.id);
    if (old === undefined) continue;
    const byId = new Map(r.after.items.map((/** @type {any} */ i) => [i.id, i]));
    const place = /branch/.test(r.id) ? 'branch' : 'main';
    const fresh = r.after.items.slice(r.seeded).filter((/** @type {any} */ i) => i.status === 'active' && (place === 'branch' ? i.branch !== 'main' : i.branch === 'main'));
    const above = (/** @type {any} */ i) => { const out = []; for (let p = i.prev_id; p !== null; p = byId.get(p).prev_id) out.push(p); return out; };
    const replaced = byId.get(old).status !== 'active' || fresh.some((/** @type {any} */ i) => above(i).includes(old));
    const extra = fresh.filter((/** @type {any} */ i) => i.prev_id === null);
    const at = r.calls.findIndex((/** @type {any} */ c) => c.name === 'context_apply' && !c.error && JSON.stringify(c.input.ops ?? '').includes('"ADD"'));
    const state = !('hook' in r); // setup real keeps the hook output, the others show <state>
    const seen = at >= 0 && (state || new RegExp(`#${old}\\b`).test(r.hook ?? '') || r.calls.slice(0, at).some((/** @type {any} */ c) => ['context_state', 'context_recall', 'context_history'].includes(c.name) && !c.error));
    rows.push({ file, arm: r.arm, model: r.model, place, wrote: fresh.length > 0 || replaced, both: !replaced && extra.length > 0, also: replaced && extra.length > 0, seen, last: at >= 0 && at === r.calls.length - 1, sameCall: at >= 0 && JSON.stringify(r.calls[at].input.ops).includes('"BRANCH"') });
  }
}
const n = (/** @type {any[]} */ v, /** @type {(r: any) => boolean} */ f) => v.filter(f).length;
console.log('| records | arm | place | runs | wrote | both active | id seen before the ADD | ADD was the last memory call | branch opened in the same call |\n|---|---|---|---:|---:|---:|---:|---:|---:|');
const line = (/** @type {string} */ a, /** @type {string} */ b, /** @type {string} */ c, /** @type {any[]} */ v) => {
  const both = v.filter((r) => r.both);
  if (v.length) console.log(`| ${a} | ${b} | ${c} | ${v.length} | ${n(v, (r) => r.wrote)} | ${both.length} (${((100 * both.length) / v.length).toFixed(0)}%) | ${n(both, (r) => r.seen)}/${both.length} | ${n(both, (r) => r.last)}/${both.length} | ${n(both, (r) => r.sameCall)}/${both.length} |`);
};
for (const file of [...new Set(rows.map((r) => r.file))]) for (const arm of [...new Set(rows.filter((r) => r.file === file).map((r) => r.arm))].sort()) for (const place of ['branch', 'main']) line(file.split(/[\\/]/).slice(-3, -1).join('/'), arm, place, rows.filter((r) => r.file === file && r.arm === arm && r.place === place));
for (const place of ['branch', 'main']) { line('all', 'all', place, rows.filter((r) => r.place === place)); for (const m of [...new Set(rows.map((r) => r.model))].sort()) line('all', m, place, rows.filter((r) => r.place === place && r.model === m)); }
