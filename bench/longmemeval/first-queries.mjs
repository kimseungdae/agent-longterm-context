#!/usr/bin/env node
// Follow-up to the paraphrase test: keyword sets written for the FIRST search, before any miss.
// For every question in the paraphrase set, an agent model sees only one question (the original, then separately the
// paraphrase) and is told it is about to search. It writes 2–3 keyword sets to send as context_recall `queries` with that
// first call. Nothing about a failed search is said, unlike AGENT_PROMPT in paraphrase.mjs.
// No memory is involved here. Scoring is LLM-free: first-queries-retrieval.mjs.
//
//   node bench/longmemeval/first-queries.mjs --data longmemeval_s_cleaned.json --set bench/longmemeval/results/paraphrase-s.jsonl --out bench/longmemeval/results/first-queries-s.jsonl [--concurrency 6] [--limit N]
//
// Resumable: rows already in --out are skipped. Runs on the Claude CLI (`claude -p`), no settings, hooks or tools.

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { elements } from './data.mjs';

const { values: opt } = parseArgs({
  options: {
    data: { type: 'string' },
    set: { type: 'string' },
    out: { type: 'string' },
    concurrency: { type: 'string', default: '6' },
    limit: { type: 'string' },
    'agent-model': { type: 'string', default: 'claude-haiku-5-5' },
  },
});
if (!opt.data || !opt.set || !opt.out) throw new Error('--data, --set and --out are required');
process.env.ALC_AUTO_RECALL = 'off';
const CLEAN_CWD = fs.mkdtempSync(path.join(os.tmpdir(), 'alc-firstq-'));
const BASE_ARGS = ['-p', '--output-format', 'json', '--setting-sources', '', '--disable-slash-commands', '--no-session-persistence', '--tools', '', '--max-turns', '1'];

export const FIRST_PROMPT = `You are an assistant with a long-term memory of the user's past conversations. The memory search matches words, not meaning: past messages may use other words than the question.

You are about to search the memory for the question below. The question itself is searched as written. Write 2 or 3 extra keyword sets to send with this same search: synonyms, broader or narrower terms, and concrete names or items the user may have mentioned. Each set has 1 to 4 words.

Question (asked on {d}): {q}

Reply with JSON only: {"queries": ["...", "..."]}`;

function claude(model, input) {
  return new Promise((resolve, reject) => {
    const child = spawn('claude', [...BASE_ARGS, '--model', model], { cwd: CLEAN_CWD, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env } });
    let out = '';
    let err = '';
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (err += d));
    child.on('error', reject);
    child.on('close', (code) => {
      if (code !== 0) return reject(new Error(`claude exited ${code}: ${err.slice(0, 300)} ${out.slice(0, 300)}`));
      resolve(JSON.parse(out).result);
    });
    child.stdin.end(input);
  });
}

/** Keyword sets from a model reply: the first {...} object, 1–3 non-empty strings. */
function sets(text) {
  const m = /\{[\s\S]*?\}/.exec(text);
  if (!m) throw new Error(`no JSON in reply: ${text.slice(0, 200)}`);
  const q = (JSON.parse(m[0]).queries ?? []).filter((x) => typeof x === 'string' && x.trim()).slice(0, 3);
  if (q.length === 0) throw new Error(`no queries in reply: ${text.slice(0, 200)}`);
  return q;
}

const ask = (d, q) => claude(opt['agent-model'], FIRST_PROMPT.replace('{d}', d).replace('{q}', q)).then(sets);

const set = new Map(fs.readFileSync(opt.set, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).map((r) => [r.question_id, r]));
const done = new Set(fs.existsSync(opt.out) ? fs.readFileSync(opt.out, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l).question_id) : []);
const todo = [];
for (const q of elements(opt.data)) {
  const p = set.get(q.question_id);
  if (!p || done.has(q.question_id)) continue;
  todo.push({ question_id: q.question_id, question: q.question, paraphrase: p.paraphrase, question_date: q.question_date });
  if (opt.limit && todo.length >= Number(opt.limit)) break;
}
console.log(`${done.size} done, ${todo.length} to build`);
let next = 0;
let fails = 0;
async function worker() {
  while (next < todo.length) {
    const q = todo[next++];
    for (let attempt = 1; ; attempt++) {
      try {
        const [original, paraphrase] = await Promise.all([ask(q.question_date, q.question), ask(q.question_date, q.paraphrase)]);
        fs.appendFileSync(opt.out, `${JSON.stringify({ question_id: q.question_id, queries: { original, paraphrase } })}\n`);
        break;
      } catch (e) {
        if (attempt >= 3) { fails++; console.error(`${q.question_id}: ${e.message}`); break; }
      }
    }
  }
}
await Promise.all(Array.from({ length: Number(opt.concurrency) }, worker));
console.log(`finished, ${fails} failed`);
