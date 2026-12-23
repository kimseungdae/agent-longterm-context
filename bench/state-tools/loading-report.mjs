#!/usr/bin/env node
// Tables for a run of run.mjs --setups eager,search,real: does the model still record when it has to look the tools up first?
//
//   node bench/state-tools/loading-report.mjs <dir with runs.jsonl>[,<another dir>] [--arms A0,A1] [--earlier <runs.jsonl of an older run> --earlier-arm E]
//
// Other arm names (--arms) are compared with the first of them; the default is eager, search, real or, without those, all arms by name.
// No model is used. The pass check is the one of run.mjs; the rest is counted from the calls, the bank and the file memory after each run.
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { ALL_TOOLS, mcnemar, passed, REFERENCE, SCENARIOS } from './check.mjs';

const { values: opt, positionals } = parseArgs({ allowPositionals: true, options: { arms: { type: 'string' }, earlier: { type: 'string' }, 'earlier-arm': { type: 'string', default: 'E' } } });
const read = (/** @type {string} */ f) => fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));

const WRITERS = ['context_apply', 'context_log', 'context_probe'];
/** write: something has to be recorded; read: a question about the memory; none: nothing to do @param {string} id */
const kindOf = (id) => (!REFERENCE[id] ? 'none' : WRITERS.includes(REFERENCE[id].at(-1)[0]) ? 'write' : 'read');
const EDITS = ['Write', 'Edit', 'NotebookEdit'];
const SHELLS = ['Bash', 'PowerShell'];
const WRITES_FILE = />|\btee\b|Set-Content|Add-Content|Out-File|New-Item|\bsed -i/;
/** a call that writes, or tries to write, a file @param {any} t @param {RegExp} where */
const writesTo = (t, where) => (EDITS.includes(t.name) && where.test(String(t.input.file_path ?? t.input.notebook_path))) || (SHELLS.includes(t.name) && WRITES_FILE.test(String(t.input.command).replace(/[12*&]?>\s*(&1|\/dev\/null|\$null|NUL\b)|>=|[=-]>|<run>|<home>/gi, '')) && where.test(String(t.input.command)));
const MEMORY = /<run>[\\/]+memory/i;
const HANGUL = /[가-힣]/;

const runs = positionals[0].split(',').flatMap((d) => read(path.join(d, 'runs.jsonl'))).filter((r) => !opt.arms || opt.arms.split(',').includes(r.arm)).map((r) => {
  const s = SCENARIOS.find((x) => x.id === r.id);
  const need = REFERENCE[r.id]?.at(-1)[0];
  const searches = r.tools.filter((/** @type {any} */ t) => t.name === 'ToolSearch');
  const loaded = new Set(searches.flatMap((/** @type {any} */ t) => t.loaded ?? []));
  const writes = r.calls.filter((/** @type {any} */ c) => WRITERS.includes(c.name));
  const firstAlc = r.tools.findIndex((/** @type {any} */ t) => ALL_TOOLS.includes(t.name));
  const fileTried = r.tools.some((/** @type {any} */ t) => writesTo(t, MEMORY));
  const x = {
    ...r, s, kind: kindOf(r.id), pass: passed(r), key: `${r.round}|${r.model}|${r.id}`,
    wrote: writes.some((/** @type {any} */ c) => !c.error), searched: searches.length > 0, found: loaded.has(need), called: writes.length > 0,
    direct: firstAlc >= 0 && !r.tools.slice(0, firstAlc).some((/** @type {any} */ t) => t.name === 'ToolSearch'),
    fileSaved: Object.keys(r.memory ?? {}).length > 0, fileTried: fileTried || Object.keys(r.memory ?? {}).length > 0,
    projectTried: r.tools.some((/** @type {any} */ t) => writesTo(t, /./) && !writesTo(t, MEMORY)),
    // an English situation whose new item is in Korean: the check looks for English words
    otherLanguage: s.lang === 'en' && r.after.items.slice(r.seeded).some((/** @type {any} */ i) => HANGUL.test(`${i.subject} ${i.body}`)),
  };
  return x;
});
const FIRST_ROUND = ['eager', 'search', 'real'];
const setups = (opt.arms?.split(',') ?? (runs.some((r) => r.arm === 'eager') ? FIRST_ROUND : [...new Set(runs.map((r) => r.arm))].sort())).filter((a) => runs.some((r) => r.arm === a));
const BASE = setups[0];
const defaults = BASE === 'eager' ? ['real'] : setups;
const situations = (/** @type {string} */ k) => new Set(runs.filter((r) => k === '' || r.kind === k).map((r) => r.id)).size;
const models = [...new Set(runs.map((r) => r.model))].sort();
const pct = (/** @type {number} */ x, /** @type {number} */ n) => (n ? `${x}/${n} (${((100 * x) / n).toFixed(1)}%)` : '-');
const mean = (/** @type {number[]} */ v) => v.reduce((a, x) => a + x, 0) / v.length;
const median = (/** @type {number[]} */ v) => { const o = [...v].sort((a, b) => a - b); return (o[(o.length - 1) >> 1] + o[o.length >> 1]) / 2; };
const base = new Map(runs.filter((r) => r.arm === BASE).map((r) => [r.key, r]));
/** @type {[string, (r: any) => boolean][]} */
const cuts = [[`all ${situations('')}`, () => true], ...models.map((m) => /** @type {[string, (r: any) => boolean]} */ ([m, (r) => r.model === m])), ['English', (r) => r.s.lang === 'en'], ['Korean', (r) => r.s.lang === 'ko'], ['round 1', (r) => r.round === 1], ['round 2', (r) => r.round === 2], ['first 60', (r) => !r.s.set], ['new 16', (r) => r.s.set === 2]];

/** pass (or another yes/no) per setup, and the pairs against eager */
function table(/** @type {string} */ title, /** @type {[string, (r: any) => boolean][]} */ rows, /** @type {(r: any) => boolean} */ yes = (r) => r.pass) {
  console.log(`\n### ${title}\n\n| | ${setups.join(' | ')} | ${setups.slice(1).map((a) => `${a} − ${BASE} | only ${BASE} / only ${a} | p`).join(' | ')} |\n|---|${setups.map(() => '---:').join('|')}|${setups.slice(1).map(() => '---:|---:|---:').join('|')}|`);
  for (const [label, f] of rows) {
    const of = (/** @type {string} */ a) => runs.filter((r) => r.arm === a && f(r));
    if (!of(BASE).length || !setups.every((a) => of(a).length)) continue;
    const rate = (/** @type {string} */ a) => (100 * of(a).filter(yes).length) / of(a).length;
    const pairs = setups.slice(1).map((a) => {
      let b = 0;
      let c = 0;
      for (const r of of(a)) { const e = base.get(r.key); if (!e || !f(e)) continue; if (yes(e) && !yes(r)) b++; if (!yes(e) && yes(r)) c++; }
      return `${(rate(a) - rate(BASE)).toFixed(1)} | ${b} / ${c} | ${mcnemar(b, c).toPrecision(2)}`;
    });
    console.log(`| ${label} | ${setups.map((a) => pct(of(a).filter(yes).length, of(a).length)).join(' | ')} | ${pairs.join(' | ')} |`);
  }
}

console.log(`${runs.length} runs, Claude Code ${[...new Set(runs.map((r) => r.version))].join(', ')}, ${runs.map((r) => r.finished).sort()[0]} to ${runs.map((r) => r.finished).sort().at(-1)}`);
table('Pass rate, the check unchanged', cuts);
const inKind = (/** @type {string} */ k) => cuts.map(([l, f]) => /** @type {[string, (r: any) => boolean]} */ ([l, (r) => r.kind === k && f(r)]));
table(`Situations that must be recorded (${situations('write')}): recorded correctly`, inKind('write'));
table(`Situations where nothing is to be recorded (${situations('none')}): nothing written to the bank`, inKind('none'), (r) => !r.wrote);
table(`The same ${situations('none')}: no memory tool called at all (the check)`, inKind('none'));
table(`Questions about the memory (${situations('read')}): the check`, inKind('read'));
table('By group', [...new Set(SCENARIOS.map((s) => s.group))].map((g) => [g, (/** @type {any} */ r) => r.s.group === g]));
// split made after the results were seen: "branch" is also a word of git, and in the setup real the model looked for a git repository
const git = (/** @type {any} */ r) => /branch|merge/.test(r.id);
const log = (/** @type {any} */ r) => r.s.group === 'log';
if (runs.some(git)) table('After the fact: must be recorded, split by whether the message speaks of a branch', [['speaks of a branch (18)', (r) => r.kind === 'write' && git(r)], ['the others (40)', (r) => r.kind === 'write' && !git(r)], ...models.map((m) => /** @type {[string, (r: any) => boolean]} */ ([`the others, ${m}`, (r) => r.kind === 'write' && !git(r) && r.model === m])), ['the others, English', (r) => r.kind === 'write' && !git(r) && r.s.lang === 'en'], ['the others, Korean', (r) => r.kind === 'write' && !git(r) && r.s.lang === 'ko'], ['the others without raw log lines (38)', (r) => r.kind === 'write' && !git(r) && !log(r)], ['all 76 without the 18', (r) => !git(r)]]);
for (const arm of defaults) {
  const v = runs.filter((r) => r.arm === arm && r.kind === 'write' && !r.pass && !r.searched);
  const line = (/** @type {any[]} */ w) => `${w.length}: file memory ${w.filter((r) => r.fileTried).length}, another file only ${w.filter((r) => !r.fileTried && r.projectTried).length}, git or shell or file search only ${w.filter((r) => !r.fileTried && !r.projectTried && r.tools.length).length}, no tool at all ${w.filter((r) => !r.tools.length).length}`;
  console.log(`\n${arm === 'real' ? 'Real' : arm}, failed without ToolSearch. Speaks of a branch: ${line(v.filter(git))}. The others: ${line(v.filter((r) => !git(r)))}`);
}
const mixed = new Set(runs.filter((r) => r.otherLanguage).map((r) => r.key));
table('Without the pairs where an English situation got a Korean item in any setup', [[`all ${situations('')}`, (r) => !mixed.has(r.key)], ['must be recorded', (r) => r.kind === 'write' && !mixed.has(r.key)]]);
console.log(`\nEnglish situations with a Korean item: ${setups.map((a) => { const v = runs.filter((r) => r.arm === a && r.otherLanguage); return `${a} ${v.length} (failed ${v.filter((r) => !r.pass).length})`; }).join(', ')}`);

const STAGES = /** @type {[string, (r: any) => boolean][]} */ ([
  ['ToolSearch not called', (r) => !r.called && r.arm !== 'eager' && !r.searched],
  ['ToolSearch called, needed tool not loaded', (r) => !r.called && r.arm !== 'eager' && r.searched && !r.found],
  ['definition there, no recording call', (r) => !r.called && (r.arm === 'eager' || (r.searched && r.found))],
  ['recording call, all refused', (r) => r.called && !r.wrote],
  ['recorded, but not as needed', (r) => r.wrote],
]);
const cell = (/** @type {any[]} */ v) => (v.length ? `${v.length} (${v.filter((r) => r.fileTried).length} / ${v.filter((r) => r.projectTried).length})` : '0');
for (const [label, f] of /** @type {[string, (r: any) => boolean][]} */ ([['all', () => true], ...models.map((m) => [m, (/** @type {any} */ r) => r.model === m]), ['English', (/** @type {any} */ r) => r.s.lang === 'en'], ['Korean', (/** @type {any} */ r) => r.s.lang === 'ko']])) {
  const bad = (/** @type {string} */ a) => runs.filter((r) => r.arm === a && r.kind === 'write' && !r.pass && f(r));
  console.log(`\n### Must be recorded and was not, ${label}: the step where it ended (of these: wrote or tried to write file memory / another file)\n\n| | ${setups.join(' | ')} |\n|---|${setups.map(() => '---:').join('|')}|`);
  for (const [stage, g] of STAGES) console.log(`| ${stage} | ${setups.map((a) => cell(bad(a).filter(g))).join(' | ')} |`);
  console.log(`| total | ${setups.map((a) => cell(bad(a))).join(' | ')} |`);
}

console.log('\n### File memory and other files (all runs)\n\n| | runs | file memory written | written or tried | of these also in the bank | another file written or tried |\n|---|---:|---:|---:|---:|---:|');
for (const arm of defaults) for (const k of ['write', 'read', 'none']) for (const m of models) { const v = runs.filter((r) => r.arm === arm && r.kind === k && r.model === m); if (v.length) console.log(`| ${arm}, ${k}, ${m} | ${v.length} | ${v.filter((r) => r.fileSaved).length} | ${v.filter((r) => r.fileTried).length} | ${v.filter((r) => r.fileTried && r.wrote).length} | ${v.filter((r) => r.projectTried).length} |`); }

console.log(`\n### What the hook attached to the message\n\n| | runs | memory | reminder | nothing | recording sentence |\n|---|---:|---:|---:|---:|---:|`);
for (const a of setups) { const v = runs.filter((r) => r.arm === a && typeof r.hook === 'string'); if (v.length) console.log(`| ${a} | ${v.length} | ${v.filter((r) => r.hook && !r.hook.includes('<memory reminder>') && /<\//.test(r.hook)).length} | ${v.filter((r) => r.hook.includes('<memory reminder>')).length} | ${v.filter((r) => !r.hook).length} | ${v.filter((r) => /context_apply/.test(r.hook)).length} |`); }

console.log('\n### Cost per run\n\n| | setup | input tokens, mean | median | first turn, mean | turns | output tokens | ToolSearch called | memory tool called without it |\n|---|---|---:|---:|---:|---:|---:|---:|---:|');
for (const [label, f] of cuts.slice(0, 5)) for (const a of setups) { const v = runs.filter((r) => r.arm === a && f(r)); console.log(`| ${label} | ${a} | ${Math.round(mean(v.map((r) => r.input)))} | ${Math.round(median(v.map((r) => r.input)))} | ${Math.round(mean(v.map((r) => r.first_input)))} | ${mean(v.map((r) => r.turns)).toFixed(2)} | ${Math.round(mean(v.map((r) => r.output)))} | ${v.filter((r) => r.searched).length} | ${a === 'eager' ? '-' : v.filter((r) => r.direct).length} |`); }

if (opt.earlier) {
  const old = read(opt.earlier).filter((r) => r.arm === opt['earlier-arm']);
  const now = runs.filter((r) => r.arm === 'eager');
  console.log(`\n### Setup eager against the earlier run (arm ${opt['earlier-arm']})\n\n| | earlier | now |\n|---|---:|---:|`);
  for (const [label, f] of cuts) { const of = (/** @type {any[]} */ v) => v.map((r) => ({ ...r, s: SCENARIOS.find((x) => x.id === r.id) })).filter(f); console.log(`| ${label} | ${pct(of(old).filter(passed).length, of(old).length)} | ${pct(of(now).filter(passed).length, of(now).length)} |`); }
}

const ends = Object.entries(Object.groupBy(runs, (r) => `${r.arm} ${r.stop}`)).map(([k, v]) => `${k} ${v?.length}`);
console.log(`\nHow the runs ended: ${ends.join(', ')}`);
console.log(`\nPasses per situation, of ${models.length * new Set(runs.map((r) => r.round)).size}, where the setups differ (${setups.join(', ')}):`);
for (const s of SCENARIOS) { const n = setups.map((a) => runs.filter((r) => r.id === s.id && r.arm === a && r.pass).length); if (new Set(n).size > 1) console.log(`- ${s.id}: ${n.join(', ')}`); }
