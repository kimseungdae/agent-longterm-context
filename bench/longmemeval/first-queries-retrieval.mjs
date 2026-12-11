#!/usr/bin/env node
// Follow-up to the paraphrase test, LLM-free scoring. Two ways to widen the first search, each tried on the original
// wording (A) and on the paraphrase (B). Pre-registration: paraphrase-preregistration.md, "Follow-up".
//
//   base   the question alone (A, B: same as paraphrase-retrieval.mjs)
//   +q     the question plus the agent's first-call keyword sets from first-queries.mjs, in ONE context_recall
//   +prf   pseudo-relevance feedback, no model: search once, take the 10 top passages, pick 4 words that occur in at least 2
//          of them and are not question words (score: passages containing it × log(rows/df)), then search again with those words as one `queries`
//          set. Only the second search's ledger is scored (one ledger, same budget).
//
// Each call: focus ledger, limit 50, same budget. Metrics as in paraphrase-retrieval.mjs.
//
//   node bench/longmemeval/first-queries-retrieval.mjs --data longmemeval_s_cleaned.json --set bench/longmemeval/results/paraphrase-s.jsonl --first bench/longmemeval/results/first-queries-s.jsonl [--budgets 8000,16000] [--out per-question.jsonl]

import fs from 'node:fs';
import { parseArgs } from 'node:util';
import { passageTerms, rankTerms } from '../../src/search.mjs';
import { Store } from '../../src/store.mjs';
import { estimateTokens } from '../../src/tokens.mjs';
import { renderRecall } from '../../src/tools.mjs';
import { elements, haystackRows, lmeDate } from './data.mjs';

process.env.ALC_TZ = 'UTC';
const { values: opt } = parseArgs({ options: { data: { type: 'string' }, set: { type: 'string' }, first: { type: 'string' }, budgets: { type: 'string', default: '8000,16000' }, out: { type: 'string' } } });
if (!opt.data || !opt.set || !opt.first) throw new Error('--data, --set and --first are required');
const BUDGETS = opt.budgets.split(',').map(Number);
const load = (f) => new Map(fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).map((r) => [r.question_id, r]));
const set = load(opt.set);
const first = load(opt.first);
if (opt.out) fs.writeFileSync(opt.out, '');

export const PRF_PASSAGES = 10;
export const PRF_TERMS = 4;
export const PRF_MIN_PASSAGES = 2;

/** Pseudo-relevance feedback words: in ≥2 top passages, scored by passage count × idf; question words excluded. */
function prfWords(result, query, df, nRows) {
  const own = new Set();
  for (const w of rankTerms(query)) { own.add(w); for (const f of passageTerms(w)) own.add(f); }
  const count = new Map();
  for (const e of result.events.slice(0, PRF_PASSAGES)) {
    for (const w of new Set(rankTerms(e.passageText ?? e.text))) {
      if (own.has(w) || !/\p{L}/u.test(w)) continue;
      count.set(w, (count.get(w) ?? 0) + 1);
    }
  }
  return [...count].filter(([, n]) => n >= PRF_MIN_PASSAGES).map(([w, n]) => [w, n * Math.log(nRows / (df.get(w) ?? 1))]).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, PRF_TERMS).map(([w]) => w);
}

const shownIds = (text) => new Set([...text.matchAll(/^[▶-] ev#(\d+) /gm)].map((m) => Number(m[1])));
const ARMS = ['A', 'Aq', 'Aprf', 'B', 'Bq', 'Bprf'];
const rows = [];
for (const q of elements(opt.data)) {
  const p = set.get(q.question_id);
  const f = first.get(q.question_id);
  if (!p || !p.same || !f) continue;
  const now = lmeDate(q.question_date);
  const store = new Store({ file: ':memory:', bank: 'lme', now: () => now });
  const { rows: evRows, meta } = haystackRows(q);
  const ids = store.importEvents(evRows);
  const answerTurns = ids.filter((_, i) => meta[i].hasAnswer);
  const df = new Map();
  for (const r of evRows) for (const w of new Set(rankTerms(r.text))) df.set(w, (df.get(w) ?? 0) + 1);
  const recall = (query, queries = []) => store.recall({ query, queries, limit: 50, passages: true });
  const row = { question_id: q.question_id, question_type: q.question_type, prf: {}, complete: {}, entered: {}, tokens: {} };
  const res = {};
  for (const [k, query, qs] of [['A', q.question, f.queries.original], ['B', p.paraphrase, f.queries.paraphrase]]) {
    res[k] = recall(query);
    res[`${k}q`] = recall(query, qs);
    const words = prfWords(res[k], query, df, evRows.length);
    row.prf[k] = words;
    res[`${k}prf`] = words.length ? recall(query, [words.join(' ')]) : res[k];
  }
  for (const b of BUDGETS) {
    row.tokens[b] = {};
    for (const k of ARMS) {
      const t = renderRecall(res[k], 'raw', b, store, { ledger: 'focus' });
      const shown = shownIds(t);
      (row.complete[k] ??= {})[b] = answerTurns.every((id) => shown.has(id));
      (row.entered[k] ??= {})[b] = answerTurns.some((id) => shown.has(id));
      row.tokens[b][k] = estimateTokens(t);
    }
  }
  store.close();
  rows.push(row);
  if (opt.out) fs.appendFileSync(opt.out, `${JSON.stringify(row)}\n`);
}

/** Exact two-sided McNemar p from discordant counts. */
function mcnemar(b, c) {
  const n = b + c;
  if (n === 0) return 1;
  let p = 0;
  const lg = (k) => { let s = 0; for (let i = 2; i <= k; i++) s += Math.log(i); return s; };
  for (let i = 0; i <= Math.min(b, c); i++) p += Math.exp(lg(n) - lg(i) - lg(n - i) - n * Math.log(2));
  return Math.min(1, 2 * p);
}
const pct = (x) => `${((100 * x) / rows.length).toFixed(1)}%`;
console.log(`${rows.length} questions`);
for (const b of BUDGETS) {
  for (const m of ['complete', 'entered']) {
    const c = (k) => rows.filter((r) => r[m][k][b]).length;
    const vs = (x, y) => {
      const lost = rows.filter((r) => r[m][x][b] && !r[m][y][b]).length;
      const won = rows.filter((r) => !r[m][x][b] && r[m][y][b]).length;
      return `${x}→${y} ${((100 * (c(y) - c(x))) / rows.length).toFixed(1)}pt (lost ${lost}, won ${won}, p=${mcnemar(lost, won).toExponential(2)})`;
    };
    console.log(`${m} @${b / 1000}k: ${ARMS.map((k) => `${k} ${pct(c(k))}`).join(' · ')}`);
    console.log(`   ${vs('A', 'Aq')} | ${vs('B', 'Bq')} | ${vs('A', 'Aprf')} | ${vs('B', 'Bprf')}`);
  }
  console.log(`tokens @${b / 1000}k (mean): ${ARMS.map((k) => `${k} ${Math.round(rows.reduce((a, r) => a + r.tokens[b][k], 0) / rows.length)}`).join(' · ')}`);
}
