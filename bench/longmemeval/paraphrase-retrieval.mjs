#!/usr/bin/env node
// Lexical gap, measured apart from reading (roadmap item 4). LLM-free scoring of the set built by paraphrase.mjs.
//
// Arms, per question (rows whose paraphrase failed the same-answer check are excluded from the main table):
//   A original    the question as written: what the auto-recall hook would search with
//   B paraphrase  the rewritten question, same answer, fewer words shared with the evidence
//   C retry       B, then one context_recall with the same query plus the agent's `queries` (no skip_sessions).
//                 Evidence counts as shown if either ledger printed it.
//                 skip_sessions is not used: when B shows the answer session but its answer turn did not fit, skipping that
//                 session hides the answer from the retry (an agent would context_read it instead). Found on the 3-question dry run.
//   D one-shot  only the second call of C: the paraphrase plus the agent's `queries` in a single context_recall at the
//                same budget, as if the agent had sent the word sets with its first search (added after the run, exploratory).
// Each call: focus ledger (the hook default since 0.8.0) at the same budget.
//
// Metrics (answerable questions only):
//   evidence complete @B   every has_answer turn printed (the number that tracks answer accuracy)
//   session entered @B     at least one has_answer turn printed (the answer session reached the reader)
//   shared words           distinct question search words that occur in the evidence turns (matchedQueryWords)
//
//   node bench/longmemeval/paraphrase-retrieval.mjs --data longmemeval_s_cleaned.json --set bench/longmemeval/results/paraphrase-s.jsonl [--budgets 8000,16000] [--out per-question.jsonl]

import fs from 'node:fs';
import { parseArgs } from 'node:util';
import { matchedQueryWords } from '../../src/search.mjs';
import { Store } from '../../src/store.mjs';
import { estimateTokens } from '../../src/tokens.mjs';
import { renderRecall } from '../../src/tools.mjs';
import { elements, haystackRows, lmeDate } from './data.mjs';

process.env.ALC_TZ = 'UTC';
const { values: opt } = parseArgs({ options: { data: { type: 'string' }, set: { type: 'string' }, budgets: { type: 'string', default: '8000,16000' }, out: { type: 'string' } } });
if (!opt.data || !opt.set) throw new Error('--data and --set are required');
const BUDGETS = opt.budgets.split(',').map(Number);
const set = new Map(fs.readFileSync(opt.set, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).map((r) => [r.question_id, r]));
if (opt.out) fs.writeFileSync(opt.out, '');

const shownIds = (text) => new Set([...text.matchAll(/^[▶-] ev#(\d+) /gm)].map((m) => Number(m[1])));
const rows = [];
for (const q of elements(opt.data)) {
  const p = set.get(q.question_id);
  if (!p) continue;
  const now = lmeDate(q.question_date);
  const store = new Store({ file: ':memory:', bank: 'lme', now: () => now });
  const { rows: evRows, meta } = haystackRows(q);
  const ids = store.importEvents(evRows);
  const answerTurns = ids.filter((_, i) => meta[i].hasAnswer);
  const evidenceText = q.haystack_sessions.flat().filter((t) => t.has_answer === true).map((t) => t.content).join('\n');
  const row = {
    question_id: q.question_id, question_type: q.question_type, same: p.same,
    shared: { A: matchedQueryWords(q.question, evidenceText), B: matchedQueryWords(p.paraphrase, evidenceText) },
    complete: {}, entered: {}, tokens: {},
  };
  const rA = store.recall({ query: q.question, limit: 50, passages: true });
  const rB = store.recall({ query: p.paraphrase, limit: 50, passages: true });
  for (const b of BUDGETS) {
    const tA = renderRecall(rA, 'raw', b, store, { ledger: 'focus' });
    const tB = renderRecall(rB, 'raw', b, store, { ledger: 'focus' });
    let tC = '';
    if (p.queries.length) {
      const rC = store.recall({ query: p.paraphrase, queries: p.queries, limit: 50, passages: true });
      tC = renderRecall(rC, 'raw', b, store, { ledger: 'focus' });
    }
    const arms = { A: shownIds(tA), B: shownIds(tB), C: new Set([...shownIds(tB), ...shownIds(tC)]), D: shownIds(p.queries.length ? tC : tB) };
    for (const [k, shown] of Object.entries(arms)) {
      (row.complete[k] ??= {})[b] = answerTurns.every((id) => shown.has(id));
      (row.entered[k] ??= {})[b] = answerTurns.some((id) => shown.has(id));
    }
    row.tokens[b] = { A: estimateTokens(tA), B: estimateTokens(tB), C: estimateTokens(tB) + estimateTokens(tC), D: estimateTokens(p.queries.length ? tC : tB) };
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
const pct = (x, n) => `${((100 * x) / n).toFixed(1)}%`;
const kept = rows.filter((r) => r.same);
console.log(`${rows.length} questions in the set, ${kept.length} kept (same answer), ${rows.length - kept.length} excluded`);
const hist = (k) => { const h = {}; for (const r of kept) { const v = Math.min(r.shared[k], 4); h[v === 4 ? '4+' : v] = (h[v === 4 ? '4+' : v] ?? 0) + 1; } return h; };
console.log(`shared words with the evidence — original: ${JSON.stringify(hist('A'))} · paraphrase: ${JSON.stringify(hist('B'))}`);
console.log(`no shared word — original ${kept.filter((r) => r.shared.A === 0).length}, paraphrase ${kept.filter((r) => r.shared.B === 0).length}`);
for (const b of BUDGETS) {
  for (const m of ['complete', 'entered']) {
    const c = (k) => kept.filter((r) => r[m][k][b]).length;
    const disc = (x, y) => [kept.filter((r) => r[m][x][b] && !r[m][y][b]).length, kept.filter((r) => !r[m][x][b] && r[m][y][b]).length];
    const [ab1, ab2] = disc('A', 'B');
    const [bc1, bc2] = disc('B', 'C');
    const [cd1, cd2] = disc('C', 'D');
    const [ad1, ad2] = disc('A', 'D');
    console.log(`${m} @${b / 1000}k: A ${pct(c('A'), kept.length)} · B ${pct(c('B'), kept.length)} · C ${pct(c('C'), kept.length)} · D ${pct(c('D'), kept.length)} | A vs B ${ab1}/${ab2} p=${mcnemar(ab1, ab2).toExponential(2)} | B vs C ${bc1}/${bc2} p=${mcnemar(bc1, bc2).toExponential(2)} | C vs D ${cd1}/${cd2} p=${mcnemar(cd1, cd2).toExponential(2)} | A vs D ${ad1}/${ad2} p=${mcnemar(ad1, ad2).toExponential(2)}`);
  }
  const tok = (k) => Math.round(kept.reduce((a, r) => a + r.tokens[b][k], 0) / kept.length);
  console.log(`tokens @${b / 1000}k (mean): A ${tok('A')} · B ${tok('B')} · C ${tok('C')} · D ${tok('D')}`);
}
const types = [...new Set(kept.map((r) => r.question_type))];
for (const t of types) {
  const g = kept.filter((r) => r.question_type === t);
  const b = BUDGETS[0];
  console.log(`  ${t} (${g.length}): complete @${b / 1000}k A ${pct(g.filter((r) => r.complete.A[b]).length, g.length)} · B ${pct(g.filter((r) => r.complete.B[b]).length, g.length)} · C ${pct(g.filter((r) => r.complete.C[b]).length, g.length)} · D ${pct(g.filter((r) => r.complete.D[b]).length, g.length)}`);
}
