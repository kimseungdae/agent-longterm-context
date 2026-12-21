#!/usr/bin/env node
// context_recall's own budget: how many evidence turns does one tool call print at budget 1500 (the default without
// config.json) and 8000 (the recommended config.json and the hook's budget), and how many after following its resume key?
// No LLM. The question sentence is the query (a model usually passes keywords plus queries sets, so this is only the
// tool's packing, not the model's search). Uses the banks kept by evidence-loss.mjs --cache.
//
//   node bench/longmemeval/tool-budget.mjs --data longmemeval_s_cleaned.json --cache <dir> [--ledger focus|session]

import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { createContext, runTool } from '../../src/tools.mjs';
import { elements, lmeDate } from './data.mjs';

process.env.ALC_TZ = 'UTC';
const { values: opt } = parseArgs({ options: { data: { type: 'string' }, cache: { type: 'string' }, ledger: { type: 'string', default: 'focus' }, budgets: { type: 'string', default: '1500,8000' }, out: { type: 'string' } } });
const budgets = opt.budgets.split(',').map(Number);
const rows = [];
for (const q of elements(opt.data)) {
  if (q.question_id.endsWith('_abs')) continue;
  const home = path.join(opt.cache, q.question_id);
  if (!fs.existsSync(path.join(home, 'evidence.json'))) continue;
  const evidence = JSON.parse(fs.readFileSync(path.join(home, 'evidence.json'), 'utf8'));
  const now = lmeDate(q.question_date);
  const ctx = createContext({ home, defaultBank: 'lme', now: () => now });
  ctx.config.recall = { ...ctx.config.recall, ledger: /** @type {any} */ (opt.ledger) };
  const row = { question_id: q.question_id, question_type: q.question_type };
  const complete = (t) => evidence.every((e) => new RegExp(`ev#${e.id}\\b`).test(t));
  try {
    for (const b of budgets) {
      const r = runTool('context_recall', { query: q.question, budget: b }, ctx);
      const texts = [r.text];
      let key = r.data.resume;
      for (let i = 0; key && i < 20; i++) {
        const p = runTool('context_recall', { resume: key }, ctx);
        texts.push(p.text);
        key = p.data.next;
      }
      row[`b${b}`] = { complete: complete(r.text), keyed: !!r.data.resume, resume1: complete(texts.slice(0, 2).join('\n')), resumeAll: complete(texts.join('\n')), chars: r.text.length, pages: texts.length - 1 };
    }
  } finally {
    ctx.close();
  }
  rows.push(row);
}
if (opt.out) fs.writeFileSync(opt.out, rows.map((r) => JSON.stringify(r)).join('\n'));
console.log(`${rows.length} questions, ledger ${opt.ledger}, query = question sentence, default limit 8`);
console.log('| budget | complete | + resume once | + resume to the end | keyed | mean chars |');
console.log('|---:|---:|---:|---:|---:|---:|');
for (const b of budgets) {
  const x = rows.map((r) => r[`b${b}`]);
  const n = (f) => x.filter(f).length;
  console.log(`| ${b} | ${n((y) => y.complete)} | ${n((y) => y.resume1)} | ${n((y) => y.resumeAll)} | ${n((y) => y.keyed)} | ${Math.round(x.reduce((s, y) => s + y.chars, 0) / x.length)} |`);
}
const types = [...new Set(rows.map((r) => r.question_type))].sort();
console.log(`\n| type | n | ${budgets.map((b) => `${b} / +resume all`).join(' | ')} |`);
console.log(`|---|---:|${budgets.map(() => '---:').join('|')}|`);
for (const t of types) {
  const rs = rows.filter((r) => r.question_type === t);
  console.log(`| ${t} | ${rs.length} | ${budgets.map((b) => `${rs.filter((r) => r[`b${b}`].complete).length} / ${rs.filter((r) => r[`b${b}`].resumeAll).length}`).join(' | ')} |`);
}
