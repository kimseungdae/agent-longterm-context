#!/usr/bin/env node
// Resume note in the hook: does it cost the single hook any latency? (no LLM, no cost)
//
// The first --events events of LongMemEval-S's distinct sessions go into one bank (as parts.mjs did in v0.9.9's split-hook
// experiment). For each of --queries question texts, on new sessions:
//   baseline single hook (--base <dir>: an extracted older commit with bin/alc.mjs), first then later prompt;
//   this code's single hook (writes the resume record and note when the ledger is cut), first then later prompt;
//   when this code's first-prompt output has a resume key: `alc recall --resume <key>` (one call, default budget).
// Baseline and new code alternate prompt by prompt (odd prompts: new code first) so background load hits both alike.
// The hook's telemetry (on for both codes) gives the time of the resume work itself inside the new hook (resume_ms).
// Also records, for prompts whose output was not cut, whether the new output equals the baseline byte for byte, and for
// cut outputs the character count with the note.
//
//   node bench/perf/resume-latency.mjs --data longmemeval_s_cleaned.json --base <dir> --home <dir> --queries 100 --out latency.json

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { elements, lmeDate, EVENT_MAX } from '../longmemeval/data.mjs';
import { Store } from '../../src/store.mjs';
import { bankFile } from '../../src/paths.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const { values: opt } = parseArgs({
  options: {
    data: { type: 'string' },
    events: { type: 'string', default: '50000' },
    queries: { type: 'string', default: '100' },
    home: { type: 'string' },
    base: { type: 'string' },
    out: { type: 'string' },
  },
});
if (!opt.data || !opt.base) throw new Error('--data and --base are required');
const BANK = 'perf';

const sessions = new Map();
const questions = [];
for (const q of elements(opt.data)) {
  questions.push(q.question);
  q.haystack_sessions.forEach((s, i) => {
    const sid = String(q.haystack_session_ids[i]);
    if (!sessions.has(sid)) sessions.set(sid, { ts: lmeDate(q.haystack_dates[i]), turns: s });
  });
}
const home = path.resolve(opt.home ?? fs.mkdtempSync(path.join(os.tmpdir(), 'alc-resume-lat-')));
const file = bankFile(home, BANK);
const target = Number(opt.events);
const orig = `${file}.orig`;
if (!fs.existsSync(orig)) {
  const rows = [];
  let n = 0;
  for (const [, s] of [...sessions].sort((a, b) => a[1].ts.localeCompare(b[1].ts))) {
    const alias = `S${String(++n).padStart(6, '0')}`;
    for (const t of s.turns)
      for (let i = 0; i < t.content.length; i += EVENT_MAX) {
        const text = t.content.slice(i, i + EVENT_MAX);
        if (text.trim()) rows.push({ ts: s.ts, role: t.role === 'user' ? 'user' : 'agent', session: alias, text });
      }
  }
  fs.rmSync(file, { force: true });
  const store = Store.open({ home, bank: BANK });
  for (let i = 0; i < target; i += 5000) store.importEvents(rows.slice(i, Math.min(target, i + 5000)));
  store.db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
  store.close();
  fs.copyFileSync(file, orig);
}
for (const x of ['-wal', '-shm']) fs.rmSync(`${file}${x}`, { force: true });
fs.copyFileSync(orig, file);
for (const d of ['recalled', 'resume', 'logs']) fs.rmSync(path.join(home, d), { recursive: true, force: true });
fs.writeFileSync(path.join(home, 'config.json'), JSON.stringify({ banks: { [path.parse(home).root]: BANK } }));

function proc(args, input) {
  return new Promise((resolve, reject) => {
    const t0 = performance.now();
    const env = { ...process.env, ALC_HOME: home, ALC_AUTO_RECALL: 'on', ALC_TELEMETRY: 'on' };
    delete env.ALC_BANK;
    const child = spawn(process.execPath, args, { env, cwd: home, windowsHide: true });
    let out = '';
    let err = '';
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (err += d));
    child.on('error', reject);
    child.on('close', (code) => (code === 0 ? resolve({ out, ms: performance.now() - t0 }) : reject(new Error(`${args.slice(1, 6).join(' ')}: ${err.slice(0, 300)}`))));
    child.stdin.end(input ?? '');
  });
}
const hook = (dir, prompt, session) => proc([path.join(dir, 'bin/alc.mjs'), 'auto-recall', '--bank', BANK], JSON.stringify({ prompt, session_id: session, cwd: home }));
const pctl = (a, p) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor((p / 100) * a.length))];
const stat = (a) => ({ n: a.length, p50: Math.round(pctl(a, 50)), p95: Math.round(pctl(a, 95)), max: Math.round(Math.max(...a)) });

const t = { baseFirst: [], newFirst: [], baseLater: [], newLater: [], resume: [] };
const paired = (a, b) => {
  const d = a.map((x, i) => x - b[i]);
  return { medianDiff: Math.round(pctl(d, 50)), slower: d.filter((x) => x > 0).length, faster: d.filter((x) => x < 0).length };
};
let keyed = 0;
let uncutSame = 0;
let uncut = 0;
let maxCutChars = 0;
const Q = Math.min(Number(opt.queries), questions.length);
for (let i = 0; i < Q; i++) {
  const prompt = questions[i];
  const runs = [
    async () => {
      const s = `base-${i}`;
      const a = await hook(opt.base, prompt, s);
      t.baseFirst.push(a.ms);
      t.baseLater.push((await hook(opt.base, prompt, s)).ms);
      return a.out;
    },
    async () => {
      const s = `new-${i}`;
      const a = await hook(ROOT, prompt, s);
      t.newFirst.push(a.ms);
      t.newLater.push((await hook(ROOT, prompt, s)).ms);
      return a.out;
    },
  ];
  const order = i % 2 === 1 ? [1, 0] : [0, 1];
  const outs = [];
  for (const k of order) outs[k] = await runs[k]();
  const key = /resume="([0-9a-f]{10})"/.exec(outs[1])?.[1];
  if (key) {
    keyed++;
    maxCutChars = Math.max(maxCutChars, outs[1].length);
    t.resume.push((await proc([path.join(ROOT, 'bin/alc.mjs'), 'recall', '--resume', key])).ms);
  } else {
    uncut++;
    if (outs[1] === outs[0]) uncutSame++;
  }
  if ((i + 1) % 10 === 0) process.stderr.write(`${i + 1}/${Q}\n`);
}
const result = {
  node: process.version, platform: `${os.platform()} ${os.arch()}`, cpu: os.cpus()[0]?.model, events: target, queries: Q,
  baseFirst: stat(t.baseFirst), newFirst: stat(t.newFirst), baseLater: stat(t.baseLater), newLater: stat(t.newLater), resume: t.resume.length ? stat(t.resume) : null,
  keyed, uncut, uncutSameAsBase: uncutSame, maxCutChars,
  // per prompt, new minus baseline (ms): median, and how many prompts were slower / faster with the new code
  pairedFirst: paired(t.newFirst, t.baseFirst), pairedLater: paired(t.newLater, t.baseLater),
  ms: t,
};
// the hook's own measure of the resume work (compare the cut page with the uncapped ledger, write the record): telemetry
// lines of the new code carry resume_ms; ms is the whole hook call inside the process
const tel = fs.readFileSync(path.join(home, 'logs', 'auto-recall.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((x) => x.resume_ms !== undefined && x.resume_lines > 0);
result.resumeWork = tel.length ? { n: tel.length, ...Object.fromEntries(['resume_ms', 'ms'].map((k) => [k, { p50: pctl(tel.map((x) => x[k]), 50), p95: pctl(tel.map((x) => x[k]), 95), max: Math.max(...tel.map((x) => x[k])) }])) } : null;
const { ms: _raw, ...shown } = result;
console.log(JSON.stringify(shown, null, 2));
if (opt.out) fs.writeFileSync(opt.out, `${JSON.stringify(result, null, 2)}\n`);
