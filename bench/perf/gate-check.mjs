#!/usr/bin/env node
// Precision gate (src/recall-gate.mjs) on vs off, on the shipped hook output. No LLM, no cost.
//
// For every question the bank is built once and `alc auto-recall` runs twice: default (gate on) and ALC_RECALL_GATE=off.
// Per run it records the output length, whether it is only a <memory pointer>, the gate's removed-unit count
// (telemetry gate_removed), and which evidence turns are printed.
//
//   LongMemEval-S (all 500, _abs included):
//     node bench/perf/gate-check.mjs lme --data longmemeval_s_cleaned.json --out lme.jsonl [--cache dir] [--jobs 4]
//   LoCoMo (categories 1-4 with evidence, plus category 5 for the no-answer view):
//     node bench/perf/gate-check.mjs locomo --data locomo10.json --out locomo.jsonl [--jobs 4]
//   Summary:
//     node bench/perf/gate-check.mjs summary --lme lme.jsonl --locomo locomo.jsonl
//   Two checkouts (current gate vs a changed gate; also checks that the gate-off output is byte-identical):
//     add --baseline <other checkout> to lme / locomo, then
//     node bench/perf/gate-check.mjs compare --lme lme.jsonl --locomo locomo.jsonl
//   With --baseline, removed units are counted from the output (sessions shown off - on; these banks hold no state items),
//   because parallel calls on one LoCoMo bank share the telemetry file.
//
// LongMemEval evidence = turns with has_answer (stage classification as in bench/longmemeval/evidence-loss.mjs: a printed
// evidence line is "shown"; gold shown = the gold answer, found verbatim in the full turn, is in the printed line).
// LoCoMo evidence = dia_id turns, present when a 40-character piece is in the output (as bench/locomo/evidence_recall.mjs).

import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { Store } from '../../src/store.mjs';
import { bankFile } from '../../src/paths.mjs';
import { elements, haystackRows, lmeDate } from '../longmemeval/data.mjs';

process.env.ALC_TZ = 'UTC';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const [cmd, ...rest] = process.argv.slice(2);
const { values: opt } = parseArgs({
  args: rest,
  options: {
    data: { type: 'string' }, out: { type: 'string' }, cache: { type: 'string' }, jobs: { type: 'string', default: '4' },
    limit: { type: 'string' }, lme: { type: 'string' }, locomo: { type: 'string' }, baseline: { type: 'string' },
  },
});

const norm = (s) => String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** one hook call; gate: true (default settings) or false (ALC_RECALL_GATE=off) */
function hook(home, bank, prompt, now, gate, root = ROOT) {
  const env = { ...process.env, ALC_HOME: home, ALC_NOW: now, ALC_TZ: 'UTC', ALC_TELEMETRY: 'on' };
  delete env.ALC_AUTO_RECALL;
  if (gate) delete env.ALC_RECALL_GATE;
  else env.ALC_RECALL_GATE = 'off';
  const logFile = path.join(home, 'logs', 'auto-recall.jsonl');
  return new Promise((resolve, reject) => {
    const p = spawn(process.execPath, [path.join(root, 'bin/alc.mjs'), 'auto-recall', '--bank', bank, '--prompt', prompt, '--budget', '8000'], { cwd: os.tmpdir(), env, windowsHide: true });
    let out = '';
    let err = '';
    p.stdout.on('data', (d) => { out += d; });
    p.stderr.on('data', (d) => { err += d; });
    p.on('close', (code) => {
      if (code !== 0) return reject(new Error(`auto-recall failed: ${err.slice(0, 500)}`));
      let tel = {};
      try {
        const lines = fs.readFileSync(logFile, 'utf8').trim().split('\n');
        tel = JSON.parse(lines[lines.length - 1]);
        fs.rmSync(logFile, { force: true });
      } catch { /* no telemetry line */ }
      resolve({ text: out, gateRemoved: tel.gate_removed ?? null, gated: tel.gated ?? null });
    });
  });
}

/** ev id → printed body */
function printed(text) {
  const m = new Map();
  for (const x of text.matchAll(/^[▶-] ev#(\d+) [^\n]*?: (.*)$/gm)) m.set(Number(x[1]), `${m.get(Number(x[1])) ?? ''} ${x[2]}`);
  return m;
}
const shape = (h) => ({ chars: h.text.length, pointerOnly: /^<memory pointer/.test(h.text.trim()), possible: /Possible matches/.test(h.text), gateRemoved: h.gateRemoved, sessions: (h.text.match(/^### /gm) ?? []).length });

/** runs: [arm, gate on?, checkout] */
const ARMS = [['on', true, ROOT], ['off', false, ROOT], ...(opt.baseline ? [['baseOn', true, path.resolve(opt.baseline)], ['baseOff', false, path.resolve(opt.baseline)]] : [])];
const digest = (t) => crypto.createHash('sha1').update(t).digest('hex').slice(0, 12);
/** sha: whole output; shaBody: without the "did not fit" resume line (its count and key also leave out weak units that were never printed) */
const sha = (t) => (opt.baseline ? { sha: digest(t), shaBody: digest(t.replace(/^\+\d+ more evidence lines? [^\n]*\n/m, '')) } : {});

async function pool(items, jobs, fn) {
  let i = 0;
  const run = async () => { while (i < items.length) { const k = i++; await fn(items[k], k); } };
  await Promise.all(Array.from({ length: jobs }, run));
}

async function lme() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'alc-gate-'));
  const base = opt.cache ?? tmp;
  const LIMIT = opt.limit === undefined ? Infinity : Number(opt.limit);
  const qs = [];
  for (const q of elements(opt.data)) { if (qs.length >= LIMIT) break; qs.push(q); }
  const rows = new Array(qs.length);
  let done = 0;
  await pool(qs, Number(opt.jobs), async (q, k) => {
    const home = path.join(base, q.question_id);
    const cachedFile = path.join(home, 'evidence.json');
    const now = lmeDate(q.question_date);
    let evidence;
    if (opt.cache && fs.existsSync(cachedFile)) evidence = JSON.parse(fs.readFileSync(cachedFile, 'utf8'));
    else {
      fs.rmSync(home, { recursive: true, force: true });
      const store = new Store({ file: bankFile(home, 'lme'), bank: 'lme', now: () => now });
      const { rows: r, meta } = haystackRows(q);
      const ids = store.importEvents(r);
      evidence = ids.map((id, i) => ({ id, text: r[i].text, has: meta[i].hasAnswer })).filter((e) => e.has);
      store.close();
      if (opt.cache) fs.writeFileSync(cachedFile, JSON.stringify(evidence));
    }
    const g = norm(q.answer);
    const row = { question_id: q.question_id, question_type: q.question_type, abs: q.question_id.endsWith('_abs'), evidence: evidence.length };
    for (const [name, gate, root] of ARMS) {
      const h = await hook(home, 'lme', q.question, now, gate, root);
      const sh = printed(h.text);
      row[name] = {
        ...shape(h),
        ...sha(h.text),
        shown: evidence.filter((e) => sh.has(e.id)).map((e) => e.id),
        goldShown: g.length >= 4 && evidence.some((e) => sh.has(e.id) && norm(sh.get(e.id)).includes(g)),
        goldInFull: g.length >= 4 && evidence.some((e) => norm(e.text).includes(g)),
      };
    }
    if (!opt.cache) fs.rmSync(home, { recursive: true, force: true });
    rows[k] = row;
    if (++done % 50 === 0) process.stderr.write(`${done}/${qs.length}\n`);
  });
  fs.writeFileSync(opt.out, rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
  fs.rmSync(tmp, { recursive: true, force: true });
}

function locomoDate(s) {
  const m = s.match(/(\d{1,2}):(\d{2})\s*(am|pm)\s+on\s+(\d{1,2})\s+(\w+),\s*(\d{4})/i);
  let h = Number(m[1]) % 12;
  if (m[3].toLowerCase() === 'pm') h += 12;
  return new Date(`${m[5]} ${m[4]}, ${m[6]} ${String(h).padStart(2, '0')}:${m[2]}:00 UTC`).toISOString();
}

async function locomo() {
  const data = JSON.parse(fs.readFileSync(opt.data, 'utf8'));
  const base = opt.cache ?? fs.mkdtempSync(path.join(os.tmpdir(), 'alc-gate-locomo-'));
  const tasks = [];
  for (const s of data) {
    const c = s.conversation;
    const home = path.join(base, s.sample_id);
    const file = bankFile(home, 'locomo');
    const byDia = new Map();
    const rows = [];
    let last = '';
    for (const k of Object.keys(c).filter((x) => /^session_\d+$/.test(x))) {
      const ts = locomoDate(c[`${k}_date_time`]);
      if (ts > last) last = ts;
      for (const t of c[k]) {
        byDia.set(t.dia_id, t.text);
        rows.push({ ts, role: 'user', session: `locomo:${k}`, text: `${t.speaker}: ${t.text}${t.blip_caption ? ` [shares a photo: ${t.blip_caption}]` : ''}` });
      }
    }
    if (!fs.existsSync(file)) {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      const store = new Store({ file, bank: 'locomo' });
      store.importEvents(rows);
      store.close();
    }
    const now = new Date(Date.parse(last) + 86400000).toISOString();
    for (const q of s.qa) {
      const ev = (q.evidence ?? []).flatMap((e) => String(e).split(/[;,]\s*/)).map((e) => e.trim()).filter((e) => byDia.has(e));
      if (q.category !== 5 && !ev.length) continue;
      tasks.push({ sample: s.sample_id, home, now, q, ev: ev.map((d) => byDia.get(d)) });
    }
  }
  const nz = (x) => x.replace(/\s+/g, ' ').trim();
  const present = (hay, t0) => {
    const t = nz(t0);
    const probes = [t.slice(0, 40), t.slice(Math.max(0, Math.floor(t.length / 2) - 20), Math.floor(t.length / 2) + 20), t.slice(-40)].filter((p) => p.length >= 15);
    return probes.length === 0 ? hay.includes(t) : probes.some((p) => hay.includes(p));
  };
  const out = new Array(tasks.length);
  let done = 0;
  await pool(tasks, Number(opt.jobs), async (t, k) => {
    const row = { sample: t.sample, category: t.q.category, question: t.q.question, n: t.ev.length };
    for (const [name, gate, root] of ARMS) {
      const h = await hook(t.home, 'locomo', t.q.question, t.now, gate, root);
      const hay = nz(h.text);
      row[name] = { ...shape(h), ...sha(h.text), present: t.ev.filter((e) => present(hay, e)).length };
    }
    out[k] = row;
    if (++done % 200 === 0) process.stderr.write(`${done}/${tasks.length}\n`);
  });
  fs.writeFileSync(opt.out, out.map((r) => JSON.stringify(r)).join('\n') + '\n');
}

function summary() {
  const rd = (f) => fs.readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
  const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  if (opt.lme) {
    const rows = rd(opt.lme);
    const ans = rows.filter((r) => !r.abs);
    const complete = (r, c) => r.evidence > 0 && r[c].shown.length === r.evidence;
    const any = (r, c) => r[c].shown.length > 0;
    console.log(`## LongMemEval-S: ${rows.length} questions (${ans.length} answerable, ${rows.length - ans.length} _abs)\n`);
    console.log('| type | n | all evidence printed off → on | lost by gate | gained | any evidence printed off → on | gold shown off → on | gold lost | gate removed units (mean / q with ≥1) | pointer-only on |');
    console.log('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
    const types = [...new Set(ans.map((r) => r.question_type))].sort();
    for (const t of [...types, 'all']) {
      const rs = ans.filter((r) => t === 'all' || r.question_type === t);
      const c = (f) => rs.filter(f).length;
      const gr = rs.map((r) => r.on.gateRemoved ?? 0);
      console.log(`| ${t} | ${rs.length} | ${c((r) => complete(r, 'off'))} → ${c((r) => complete(r, 'on'))} | ${c((r) => complete(r, 'off') && !complete(r, 'on'))} | ${c((r) => !complete(r, 'off') && complete(r, 'on'))} | ${c((r) => any(r, 'off'))} → ${c((r) => any(r, 'on'))} | ${c((r) => r.off.goldShown)} → ${c((r) => r.on.goldShown)} | ${c((r) => r.off.goldShown && !r.on.goldShown)} | ${mean(gr).toFixed(2)} / ${gr.filter((x) => x > 0).length} | ${c((r) => r.on.pointerOnly)} |`);
    }
    const lost = ans.filter((r) => r.on.shown.length < r.off.shown.length || r.off.shown.some((id) => !r.on.shown.includes(id)));
    console.log(`\nQuestions where gate on printed fewer evidence turns than gate off: ${lost.length}`);
    for (const r of lost) console.log(`- ${r.question_id} (${r.question_type}): ${r.off.shown.length} → ${r.on.shown.length} of ${r.evidence}; removed units ${r.on.gateRemoved}; chars ${r.off.chars} → ${r.on.chars}${r.on.pointerOnly ? '; pointer only' : ''}`);
    const abs = rows.filter((r) => r.abs);
    const c = (f) => abs.filter(f).length;
    console.log(`\n### _abs (${abs.length})\n`);
    console.log('| | gate off | gate on |\n|---|---:|---:|');
    console.log(`| median chars | ${med(abs.map((r) => r.off.chars))} | ${med(abs.map((r) => r.on.chars))} |`);
    console.log(`| mean chars | ${mean(abs.map((r) => r.off.chars)).toFixed(0)} | ${mean(abs.map((r) => r.on.chars)).toFixed(0)} |`);
    console.log(`| mean sessions shown | ${mean(abs.map((r) => r.off.sessions)).toFixed(1)} | ${mean(abs.map((r) => r.on.sessions)).toFixed(1)} |`);
    console.log(`| pointer only | ${c((r) => r.off.pointerOnly)} | ${c((r) => r.on.pointerOnly)} |`);
    console.log(`| questions with ≥1 unit removed | – | ${c((r) => (r.on.gateRemoved ?? 0) > 0)} |`);
    console.log(`| mean removed units | – | ${mean(abs.map((r) => r.on.gateRemoved ?? 0)).toFixed(2)} |`);
    console.log(`\nAnswerable: median chars off ${med(ans.map((r) => r.off.chars))} → on ${med(ans.map((r) => r.on.chars))}; questions with ≥1 removed unit ${ans.filter((r) => (r.on.gateRemoved ?? 0) > 0).length}; output identical ${ans.filter((r) => r.on.chars === r.off.chars).length}`);
  }
  if (opt.locomo) {
    const rows = rd(opt.locomo);
    const ans = rows.filter((r) => r.category !== 5);
    console.log(`\n## LoCoMo: ${ans.length} questions (categories 1-4 with evidence), ${rows.length - ans.length} category 5\n`);
    console.log('| category | n | all evidence present off → on | lost by gate | gained | mean fraction off → on | questions with ≥1 removed unit | pointer-only on |');
    console.log('|---|---:|---:|---:|---:|---:|---:|---:|');
    for (const cat of [1, 2, 3, 4, 'all']) {
      const rs = ans.filter((r) => cat === 'all' || r.category === cat);
      const c = (f) => rs.filter(f).length;
      const full = (r, k) => r[k].present === r.n;
      const pc = (k) => (100 * mean(rs.map((r) => r[k].present / r.n))).toFixed(1);
      console.log(`| ${cat} | ${rs.length} | ${c((r) => full(r, 'off'))} (${((100 * c((r) => full(r, 'off'))) / rs.length).toFixed(1)}%) → ${c((r) => full(r, 'on'))} (${((100 * c((r) => full(r, 'on'))) / rs.length).toFixed(1)}%) | ${c((r) => full(r, 'off') && !full(r, 'on'))} | ${c((r) => !full(r, 'off') && full(r, 'on'))} | ${pc('off')}% → ${pc('on')}% | ${c((r) => (r.on.gateRemoved ?? 0) > 0)} | ${c((r) => r.on.pointerOnly)} |`);
    }
    const c5 = rows.filter((r) => r.category === 5);
    if (c5.length) console.log(`\nCategory 5 (adversarial, no answer in the conversation): median chars off ${med(c5.map((r) => r.off.chars))} → on ${med(c5.map((r) => r.on.chars))}; ≥1 removed unit ${c5.filter((r) => (r.on.gateRemoved ?? 0) > 0).length}; pointer only ${c5.filter((r) => r.on.pointerOnly).length}`);
  }
}

function compare() {
  const rd = (f) => fs.readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  const sets = [];
  if (opt.lme) sets.push(['LongMemEval-S', rd(opt.lme).map((r) => ({ r, scored: !r.abs && r.evidence > 0, total: r.evidence, name: `${r.question_id} (${r.question_type})`, got: (a) => r[a].shown.length, key: (a) => r[a].shown.join() }))]);
  if (opt.locomo) sets.push(['LoCoMo', rd(opt.locomo).map((r) => ({ r, scored: r.category !== 5, total: r.n, name: `${r.sample} cat ${r.category} "${r.question}"`, got: (a) => r[a].present, key: (a) => String(r[a].present) }))]);
  const sum = { baseRm: 0, onRm: 0, baseSaved: 0, onSaved: 0, changed: 0 };
  console.log('| set | arm | every evidence turn printed | lost vs gate off | fewer evidence turns than gate off | removed units | characters saved | questions with a removed unit | pointer-only |');
  console.log('|---|---|---:|---:|---:|---:|---:|---:|---:|');
  const notes = [];
  for (const [label, rows] of sets) {
    const scored = rows.filter((x) => x.scored);
    for (const [arm, title] of [['off', 'gate off'], ['baseOn', 'current gate'], ['on', 'changed gate']]) {
      const full = (x, a) => x.got(a) === x.total;
      const rm = rows.reduce((n, x) => n + x.r.off.sessions - x.r[arm].sessions, 0);
      const saved = rows.reduce((n, x) => n + x.r.off.chars - x.r[arm].chars, 0);
      if (arm !== 'off') { sum[arm === 'on' ? 'onRm' : 'baseRm'] += rm; sum[arm === 'on' ? 'onSaved' : 'baseSaved'] += saved; }
      console.log(`| ${label} | ${title} | ${scored.filter((x) => full(x, arm)).length} / ${scored.length} | ${scored.filter((x) => full(x, 'off') && !full(x, arm)).length} | ${scored.filter((x) => x.got(arm) < x.got('off')).length} | ${rm} | ${saved} | ${rows.filter((x) => x.r.off.sessions > x.r[arm].sessions).length} | ${rows.filter((x) => x.r[arm].pointerOnly).length} |`);
    }
    const changed = scored.filter((x) => x.key('on') !== x.key('baseOn'));
    sum.changed += changed.length;
    notes.push(`\n${label}: evidence differs between the gates on ${changed.length} questions`, ...changed.map((x) => `- ${x.name}: ${x.got('baseOn')} -> ${x.got('on')} of ${x.total} (gate off ${x.got('off')})`));
    notes.push(`${label}: still fewer than gate off`, ...scored.filter((x) => x.got('on') < x.got('off')).map((x) => `- ${x.name}: ${x.got('off')} -> ${x.got('on')} of ${x.total}`));
    notes.push(`${label}: gate-off output differs between checkouts: ${rows.filter((x) => x.r.off.sha !== x.r.baseOff.sha).length} of ${rows.length}; same sessions as gate off but another output (resume line aside): ${rows.filter((x) => x.r.on.sessions === x.r.off.sessions && x.r.on.shaBody !== x.r.off.shaBody).length}`);
  }
  const pc = (a, b) => `${((100 * a) / b).toFixed(1)}%`;
  console.log(`\nkept of the current gate: removed units ${sum.onRm} / ${sum.baseRm} = ${pc(sum.onRm, sum.baseRm)}, characters saved ${sum.onSaved} / ${sum.baseSaved} = ${pc(sum.onSaved, sum.baseSaved)}; questions with changed evidence ${sum.changed}`);
  console.log(notes.join('\n'));
}

if (cmd === 'lme') await lme();
else if (cmd === 'locomo') await locomo();
else if (cmd === 'summary') summary();
else if (cmd === 'compare') compare();
else throw new Error('usage: gate-check.mjs lme|locomo|summary|compare ...');
