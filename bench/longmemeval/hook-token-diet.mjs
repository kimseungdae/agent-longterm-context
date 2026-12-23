#!/usr/bin/env node
// Tokens and evidence of the hook path without a model: the hook output, its resume page(s), and one context_recall call
// (the question sentence as the query, default budget). Run the same script from each code variant and compare.
//
//   node bench/longmemeval/hook-token-diet.mjs --data longmemeval_s_cleaned.json --cache <dir> --out <file.jsonl> [--shard 0/8]
//   node bench/longmemeval/hook-token-diet.mjs --summary a=<file.jsonl>[+<file.jsonl>...],b=...
//
// --cache keeps one bank per question (ingest is most of the time); banks are only read after that, except for resume records.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { bankFile } from '../../src/paths.mjs';
import { Store } from '../../src/store.mjs';
import { estimateTokens } from '../../src/tokens.mjs';
import { createContext, runTool } from '../../src/tools.mjs';
import { elements, haystackRows, lmeDate } from './data.mjs';

process.env.ALC_TZ = 'UTC';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const BANK = 'lme';
const { values: opt } = parseArgs({ options: { data: { type: 'string' }, cache: { type: 'string' }, out: { type: 'string' }, shard: { type: 'string', default: '0/1' }, summary: { type: 'string' } } });

const evs = (/** @type {string[]} */ ...t) => new Set([...t.join('\n').matchAll(/^[▶-] ev#(\d+) /gm)].map((m) => Number(m[1])));

function measure() {
  if (!opt.data || !opt.cache || !opt.out) throw new Error('--data, --cache and --out are required (or --summary)');
  const [k, n] = opt.shard.split('/').map(Number);
  fs.writeFileSync(opt.out, '');
  let i = 0;
  for (const q of elements(opt.data)) {
    if (i++ % n !== k) continue;
    const home = path.join(opt.cache, q.question_id);
    const now = lmeDate(q.question_date);
    const evFile = path.join(home, 'evidence.json');
    if (!fs.existsSync(evFile)) {
      const store = new Store({ file: bankFile(home, BANK), bank: BANK, now: () => now });
      const { rows, meta } = haystackRows(q);
      const ids = store.importEvents(rows);
      store.close();
      fs.writeFileSync(evFile, JSON.stringify(ids.filter((_, j) => meta[j].hasAnswer)));
    }
    const evidence = JSON.parse(fs.readFileSync(evFile, 'utf8'));
    const env = { ...process.env, ALC_HOME: home, ALC_NOW: now };
    delete env.ALC_AUTO_RECALL;
    const r = spawnSync(process.execPath, [path.join(ROOT, 'bin/alc.mjs'), 'auto-recall', '--bank', BANK, '--prompt', q.question, '--budget', '8000'], { cwd: os.tmpdir(), env, encoding: 'utf8', windowsHide: true });
    if (r.status !== 0) throw new Error(`auto-recall failed: ${r.stderr.slice(0, 500)}`);
    const page1 = r.stdout;
    const ctx = createContext({ home, defaultBank: BANK, now: () => now });
    try {
      const pages = [];
      let key = /resume="([0-9a-f]{10})"/.exec(page1)?.[1] ?? null;
      while (key && pages.length < 20) {
        const p = runTool('context_recall', { resume: key }, ctx);
        pages.push(p.text);
        key = p.data.next;
      }
      const tool = runTool('context_recall', { query: q.question }, ctx);
      const rest = tool.data.resume ? runTool('context_recall', { resume: tool.data.resume }, ctx).text : '';
      const all = (/** @type {string[]} */ ...t) => { const s = evs(...t); return evidence.every((/** @type {number} */ e) => s.has(e)); };
      const size = (/** @type {string} */ t) => ({ chars: t.length, tokens: estimateTokens(t) });
      fs.appendFileSync(opt.out, `${JSON.stringify({ question_id: q.question_id, question_type: q.question_type, keyed: pages.length > 0, pages: pages.length, hook: { ...size(page1), complete: all(page1) }, resume1: { ...size(pages[0] ?? ''), complete: all(page1, pages[0] ?? '') }, resumeAll: { ...size(pages.join('\n')), complete: all(page1, ...pages) }, tool: { ...size(tool.text), complete: all(page1, tool.text), keyed: !!tool.data.resume }, toolRest: { ...size(rest), complete: all(page1, tool.text, rest) } })}\n`);
    } finally {
      ctx.close();
    }
  }
}

function summarize() {
  const read = (/** @type {string} */ f) => fs.readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  console.log('Questions with evidence: complete = every evidence turn printed in the hook output plus the named result. Tokens: mean over keyed questions (resume) or all (recall).');
  console.log('| variant | n | keyed | key on questions complete on page 1 | hook complete | + resume once | + resume to the end | resume tokens, one page / to the end | hook + one recall | recall tokens | + its resume page |');
  console.log('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const spec of String(opt.summary).split(',')) {
    const [name, files] = spec.split('=');
    const rows = files.split('+').flatMap(read).filter((r) => !r.question_id.endsWith('_abs'));
    const n = (/** @type {(r: any) => boolean} */ f) => rows.filter(f).length;
    const mean = (/** @type {any[]} */ rs, /** @type {(r: any) => number} */ f) => Math.round(rs.reduce((s, r) => s + f(r), 0) / Math.max(1, rs.length));
    const keyed = rows.filter((r) => r.keyed);
    console.log(`| ${name} | ${rows.length} | ${keyed.length} | ${n((r) => r.keyed && r.hook.complete)} | ${n((r) => r.hook.complete)} | ${n((r) => r.resume1.complete)} | ${n((r) => r.resumeAll.complete)} | ${mean(keyed, (r) => r.resume1.tokens)} / ${mean(keyed, (r) => r.resumeAll.tokens)} | ${n((r) => r.tool.complete)} | ${mean(rows, (r) => r.tool.tokens)} | ${n((r) => r.toolRest.complete)} |`);
  }
}

if (opt.summary) summarize();
else measure();
