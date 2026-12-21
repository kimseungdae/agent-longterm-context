#!/usr/bin/env node
// Resume while another session keeps writing (no LLM, no cost).
//
// For --n questions whose hook output was cut (rows of evidence-loss.mjs --resume, banks from its --cache), on a copy of
// the bank: run the hook, then follow its resume key to the end with no writer (reference). Then start a writer process
// (one 300-character chat line every --write-ms ms through Store.log, another session) and follow the same key to the end
// --repeat times (default 10) while it writes. Reports errors, how often the rebuilt ledger was flagged as changed, whether every ev of the
// reference pages still appears (in the hook output or the pages under the writer), and wall times.
//
//   node bench/perf/resume-writer.mjs --data longmemeval_s_cleaned.json --cache <dir> --rows resume.jsonl --n 50 --out writer.json
//
// --home <dir> --bank <name> instead uses one large bank (e.g. the 50k bank of resume-latency.mjs, copied once): the first
// --n LongMemEval-S questions whose hook output there has a resume key, at the real clock. The writer's lines stay in the
// copy, so the bank grows through the run (reported as writes).

import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { elements, lmeDate } from '../longmemeval/data.mjs';
import { createContext, runTool } from '../../src/tools.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const { values: opt } = parseArgs({ options: { data: { type: 'string' }, cache: { type: 'string' }, rows: { type: 'string' }, n: { type: 'string', default: '50' }, 'write-ms': { type: 'string', default: '10' }, repeat: { type: 'string', default: '10' }, out: { type: 'string' }, writer: { type: 'string' }, home: { type: 'string' }, bank: { type: 'string', default: 'lme' } } });

// writer mode: log lines into the bank until killed
if (opt.writer) {
  const { Store } = await import('../../src/store.mjs');
  const { bankFile } = await import('../../src/paths.mjs');
  const s = new Store({ file: bankFile(opt.writer, opt.bank), bank: opt.bank });
  const words = 'release planner window budget garden recipe travel hiking camera piano invoice meeting reading coffee'.split(' ');
  let i = 0;
  setInterval(() => {
    const text = Array.from({ length: 50 }, (_, k) => words[(i * 7 + k * 3) % words.length]).join(' ').slice(0, 300);
    s.log({ role: i % 2 ? 'agent' : 'user', text: `${i} ${text}`, session: 'writer' });
    if (i === 0) process.stdout.write('ready\n');
    i++;
  }, Number(opt['write-ms']));
} else {
  process.env.ALC_TZ = 'UTC';
  const keyed = opt.home ? null : new Set(fs.readFileSync(opt.rows, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((r) => r.resumeall?.keyed).map((r) => r.question_id));
  const qs = [];
  for (const q of elements(opt.data)) if ((!keyed || keyed.has(q.question_id)) && qs.length < (keyed ? Number(opt.n) : Number(opt.n) * 3)) qs.push(q);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'alc-resume-writer-'));
  const shared = opt.home ? path.join(tmp, 'shared') : null;
  if (shared) {
    fs.mkdirSync(path.join(shared, 'banks'), { recursive: true });
    fs.copyFileSync(path.join(opt.home, 'banks', `${opt.bank}.db.orig`), path.join(shared, 'banks', `${opt.bank}.db`));
  }
  const ids = (t) => new Set([...t.matchAll(/ev#(\d+)/g)].map((m) => m[1]));
  const follow = (home, key) => {
    const ctx = createContext({ home });
    const texts = [];
    let changed = false;
    const t0 = performance.now();
    try {
      for (let i = 0; key && i < 20; i++) {
        const r = runTool('context_recall', { resume: key }, ctx);
        texts.push(r.text);
        if (!r.data.same) changed = true;
        key = r.data.next;
      }
    } finally {
      ctx.close();
    }
    return { texts, changed, ms: performance.now() - t0 };
  };
  const res = { questions: 0, errors: 0, errorMessages: /** @type {string[]} */ ([]), refSame: 0, changed: 0, covered: 0, identicalToRef: 0, ms: /** @type {number[]} */ ([]), refMs: /** @type {number[]} */ ([]), writes: 0 };
  for (const q of qs) {
    if (res.questions >= Number(opt.n)) break;
    const home = shared ?? path.join(tmp, q.question_id);
    if (!shared) {
      fs.cpSync(path.join(opt.cache, q.question_id), home, { recursive: true });
      fs.rmSync(path.join(home, 'resume'), { recursive: true, force: true });
    }
    const env = { ...process.env, ALC_HOME: home, ALC_TZ: 'UTC' };
    if (!shared) env.ALC_NOW = lmeDate(q.question_date);
    else delete env.ALC_NOW;
    delete env.ALC_AUTO_RECALL;
    const hook = spawnSync(process.execPath, [path.join(ROOT, 'bin/alc.mjs'), 'auto-recall', '--bank', opt.bank, '--prompt', q.question, '--budget', '8000'], { env, encoding: 'utf8', cwd: os.tmpdir(), windowsHide: true }).stdout;
    const key = /resume="([0-9a-f]{10})"/.exec(hook)?.[1];
    if (!key) continue;
    res.questions++;
    const ref = follow(home, key);
    res.refMs.push(ref.ms);
    if (follow(home, key).texts.join('\n') === ref.texts.join('\n')) res.refSame++;
    const before = Number(spawnSync(process.execPath, ['-e', `const {DatabaseSync}=require('node:sqlite');const d=new DatabaseSync(process.argv[1]);console.log(d.prepare('SELECT count(*) c FROM events').get().c)`, path.join(home, 'banks', `${opt.bank}.db`)], { encoding: 'utf8' }).stdout);
    const w = spawn(process.execPath, [fileURLToPath(import.meta.url), '--writer', home, '--bank', opt.bank, '--write-ms', opt['write-ms']], { stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true });
    await new Promise((r) => w.stdout.once('data', r));
    try {
      for (let k = 0; k < Number(opt.repeat); k++) {
        try {
          const r = follow(home, key);
          res.ms.push(r.ms);
          if (r.changed) res.changed++;
          if (r.texts.join('\n') === ref.texts.join('\n')) res.identicalToRef++;
          const got = ids([hook, ...r.texts].join('\n'));
          if ([...ids(ref.texts.join('\n'))].every((id) => got.has(id))) res.covered++;
        } catch (e) {
          res.errors++;
          res.errorMessages.push(String(e instanceof Error ? e.message : e).slice(0, 200));
        }
      }
    } finally {
      w.kill();
      await new Promise((r) => w.once('exit', r));
    }
    const after = Number(spawnSync(process.execPath, ['-e', `const {DatabaseSync}=require('node:sqlite');const d=new DatabaseSync(process.argv[1]);console.log(d.prepare('SELECT count(*) c FROM events').get().c)`, path.join(home, 'banks', `${opt.bank}.db`)], { encoding: 'utf8' }).stdout);
    res.writes += after - before;
    if (!shared) fs.rmSync(home, { recursive: true, force: true });
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  const pctl = (a, p) => Math.round([...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor((p / 100) * a.length))] ?? NaN);
  const out = { ...res, calls: res.ms.length, ms: { p50: pctl(res.ms, 50), p95: pctl(res.ms, 95), max: Math.round(Math.max(...res.ms)) }, refMs: { p50: pctl(res.refMs, 50), p95: pctl(res.refMs, 95) } };
  console.log(JSON.stringify(out, null, 2));
  if (opt.out) fs.writeFileSync(opt.out, `${JSON.stringify(out, null, 2)}\n`);
}
