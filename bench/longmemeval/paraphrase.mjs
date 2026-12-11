#!/usr/bin/env node
// Paraphrase set for the lexical gap (roadmap item 4). Builds, for every answerable LongMemEval-S question:
//   1. paraphrase  — a rewrite that keeps the meaning and the answer but swaps the question's words that also occur in the
//                    evidence turns for synonyms, broader terms or descriptions (writer model sees the evidence: a stress test).
//   2. same        — a separate call checks that the rewrite still has the same correct answer (rows that fail are excluded).
//   3. queries     — a second model, seeing ONLY the paraphrased question, writes the 3–5 alternative keyword sets an agent
//                    would pass to context_recall `queries` when its first search came back without the answer.
// No memory is involved here. Scoring is LLM-free: paraphrase-retrieval.mjs.
//
//   node bench/longmemeval/paraphrase.mjs --data longmemeval_s_cleaned.json --out bench/longmemeval/results/paraphrase-s.jsonl [--concurrency 6] [--limit N]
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
    out: { type: 'string' },
    concurrency: { type: 'string', default: '6' },
    limit: { type: 'string' },
    'writer-model': { type: 'string', default: 'claude-sonnet-5-5' },
    'check-model': { type: 'string', default: 'claude-sonnet-5-5' },
    'agent-model': { type: 'string', default: 'claude-haiku-5-5' },
  },
});
if (!opt.data || !opt.out) throw new Error('--data and --out are required');
process.env.ALC_AUTO_RECALL = 'off';
const CLEAN_CWD = fs.mkdtempSync(path.join(os.tmpdir(), 'alc-paraphrase-'));
const BASE_ARGS = ['-p', '--output-format', 'json', '--setting-sources', '', '--disable-slash-commands', '--no-session-persistence', '--tools', '', '--max-turns', '1'];
const EVIDENCE_CHARS = 2500;

export const WRITER_PROMPT = `You rewrite questions for a retrieval test.

Rewrite the question so that it asks for exactly the same information and has exactly the same correct answer, but shares as few words as possible with the past conversation that contains the answer (the evidence below).
- Replace every content word of the question that also appears in the evidence (nouns, verbs, adjectives, names of things, places, products) with a synonym, a broader category, or a short description.
- Keep the meaning of time expressions ("how many days ago", "first", "most recently", "in March") and of counting ("how many").
- Do not reveal the answer and do not add facts taken from the evidence.
- Keep the same speaker and tone: the user is asking about their own past.
- If a word has no replacement that keeps the meaning, keep it.

Question: {q}

Evidence (the user's past messages that contain the answer):
{e}

Reply with JSON only: {"paraphrase": "..."}`;

export const CHECK_PROMPT = `Question A: {q}
Question B: {p}
Correct answer to A: {a}

Does B ask for the same information, so that the correct answer to A is also the correct and complete answer to B? A different wording is fine; a different scope, time frame, count or subject is not.
Reply with JSON only: {"same": true or false, "reason": "one short sentence"}`;

export const AGENT_PROMPT = `You are an assistant with a long-term memory of the user's past conversations. The memory search matches words, not meaning: past messages may use other words than the question. A first search with the question's own words did not find the answer.

Question (asked on {d}): {p}

Write 3 to 5 alternative keyword sets for a second search: synonyms, broader or narrower terms, and concrete names or items the user may have mentioned. Each set has 1 to 4 words.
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

/** First {...} object in a model reply. */
function json(text) {
  const m = /\{[\s\S]*\}/.exec(text);
  if (!m) throw new Error(`no JSON in reply: ${text.slice(0, 200)}`);
  return JSON.parse(m[0]);
}

/** Evidence shown to the writer: the user's answer turns, or every answer turn if none is the user's. */
function evidenceOf(q) {
  const turns = q.haystack_sessions.flat().filter((t) => t.has_answer === true);
  const user = turns.filter((t) => t.role === 'user');
  return (user.length ? user : turns).map((t) => `- ${t.content.slice(0, EVIDENCE_CHARS)}`).join('\n');
}

async function build(q) {
  const ev = q.evidence;
  const { paraphrase } = json(await claude(opt['writer-model'], WRITER_PROMPT.replace('{q}', q.question).replace('{e}', ev)));
  const check = json(await claude(opt['check-model'], CHECK_PROMPT.replace('{q}', q.question).replace('{p}', paraphrase).replace('{a}', String(q.answer))));
  const { queries } = json(await claude(opt['agent-model'], AGENT_PROMPT.replace('{d}', q.question_date).replace('{p}', paraphrase)));
  return { question_id: q.question_id, question_type: q.question_type, question: q.question, paraphrase, same: check.same === true, check_reason: check.reason, queries: (queries ?? []).filter((x) => typeof x === 'string' && x.trim()).slice(0, 5) };
}

const done = new Set(fs.existsSync(opt.out) ? fs.readFileSync(opt.out, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l).question_id) : []);
const todo = [];
for (const q of elements(opt.data)) {
  if (q.question_id.endsWith('_abs') || done.has(q.question_id)) continue;
  // keep only what is needed: the S file is 277 MB
  todo.push({ question_id: q.question_id, question_type: q.question_type, question: q.question, question_date: q.question_date, answer: q.answer, evidence: evidenceOf(q) });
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
        fs.appendFileSync(opt.out, `${JSON.stringify(await build(q))}\n`);
        break;
      } catch (e) {
        if (attempt >= 3) { fails++; console.error(`${q.question_id}: ${e.message}`); break; }
      }
    }
  }
}
await Promise.all(Array.from({ length: Number(opt.concurrency) }, worker));
console.log(`finished, ${fails} failed`);
