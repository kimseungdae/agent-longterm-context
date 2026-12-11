#!/usr/bin/env node
// Can the hook tell a missed search from a good one? LLM-free check of the relevance signal recall() already returns
// (signal.coverage: how much of the question's rare-word weight the best top passage covers; bestWeight: that weight).
// Label: evidence not complete in the 8k focus ledger (from paraphrase-retrieval.mjs --out). Arms A (original) and B (paraphrase).
//
//   node bench/longmemeval/paraphrase-signal.mjs <longmemeval_s_cleaned.json> <per-question signal out.jsonl>
import fs from 'node:fs';
import { Store } from '../../src/store.mjs';
import { elements, haystackRows, lmeDate } from './data.mjs';
const R = new URL('../../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
process.env.ALC_TZ = 'UTC';
const set = new Map(fs.readFileSync(`${R}bench/longmemeval/results/paraphrase-s.jsonl`, 'utf8').split('\n').filter(Boolean).map(JSON.parse).map((r) => [r.question_id, r]));
const res = new Map(fs.readFileSync(`${R}bench/longmemeval/results/paraphrase-s-retrieval.jsonl`, 'utf8').split('\n').filter(Boolean).map(JSON.parse).map((r) => [r.question_id, r]));
const out = [];
for (const q of elements(process.argv[2])) {
  const p = set.get(q.question_id); const r = res.get(q.question_id);
  if (!p || !r || !r.same) continue;
  const now = lmeDate(q.question_date);
  const store = new Store({ file: ':memory:', bank: 'lme', now: () => now });
  store.importEvents(haystackRows(q).rows);
  for (const [arm, query] of [['A', q.question], ['B', p.paraphrase]]) {
    const s = store.recall({ query, limit: 50, passages: true }).signal;
    out.push({ id: q.question_id, arm, cov: s.coverage, bw: s.bestWeight, miss: !r.complete[arm][8000] });
  }
  store.close();
}
fs.writeFileSync(process.argv[3], out.map((x) => JSON.stringify(x)).join('\n'));
function auc(rows, k) { // 신호가 낮을수록 놓침이라고 볼 때의 AUC
  const pos = rows.filter((x) => x.miss), neg = rows.filter((x) => !x.miss); let s = 0;
  for (const a of pos) for (const b of neg) s += a[k] < b[k] ? 1 : a[k] === b[k] ? 0.5 : 0;
  return (s / pos.length / neg.length).toFixed(3);
}
for (const g of [['all', out], ['A', out.filter((x) => x.arm === 'A')], ['B', out.filter((x) => x.arm === 'B')]]) {
  const rows = g[1]; const m = rows.filter((x) => x.miss).length;
  console.log(`${g[0]}: n=${rows.length} miss=${m} AUC cov=${auc(rows, 'cov')} bw=${auc(rows, 'bw')}`);
  for (const t of [0.3, 0.4, 0.5, 0.6, 0.7, 0.8]) {
    const flag = rows.filter((x) => x.cov < t); const tp = flag.filter((x) => x.miss).length;
    console.log(`  cov<${t}: flagged ${flag.length} (${(100 * flag.length / rows.length).toFixed(0)}%), precision ${(100 * tp / Math.max(1, flag.length)).toFixed(0)}%, catches ${tp}/${m} misses`);
  }
}
