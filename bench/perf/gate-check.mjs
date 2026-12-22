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
//   Reworded questions on the same LongMemEval-S banks: lme --set bench/longmemeval/results/paraphrase-s.jsonl
//   BEAM (Hugging Face Mohammadta/BEAM, one JSON conversation per line with probing_questions parsed):
//     node bench/perf/gate-check.mjs beam --data 100K.jsonl,500K.jsonl,1M.jsonl --out beam.jsonl --baseline <other checkout> [--unit anchor|topic]
//   Precision (every row written with the `m` block below):
//     node bench/perf/gate-check.mjs precision --rows a.jsonl[,b.jsonl]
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
    limit: { type: 'string' }, lme: { type: 'string' }, locomo: { type: 'string' }, baseline: { type: 'string' }, set: { type: 'string' }, rows: { type: 'string' },
    unit: { type: 'string', default: 'anchor' },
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

/**
 * Precision block of one output. ev: evidence turns { ids: event ids, session, latest?: the current value of an updated fact }.
 * shown/evShown: session blocks printed / of those, blocks of an evidence session. turns: evidence turns printed (a ▶ or - line).
 * evChars/chars: characters of printed evidence lines / of the whole output. latest: every turn of the current value printed (null: not an update question).
 */
function precisionOf(text, ev) {
  const sessions = [...text.matchAll(/^### [^\n]*? · 세션 (\S+) · /gm)].map((m) => m[1]);
  const evSessions = new Set(ev.map((e) => e.session));
  const idOf = new Map(ev.flatMap((e, i) => e.ids.map((id) => [id, i])));
  const seen = new Set();
  let evChars = 0;
  for (const l of text.split('\n')) {
    const id = /^[▶-] ev#(\d+) /.exec(l)?.[1];
    if (id === undefined || !idOf.has(Number(id))) continue;
    seen.add(idOf.get(Number(id)));
    evChars += l.length;
  }
  const latest = ev.map((e, i) => [e, i]).filter(([e]) => e.latest);
  return { shown: sessions.length, evShown: sessions.filter((x) => evSessions.has(x)).length, turns: seen.size, evChars, latest: latest.length ? latest.every(([, i]) => seen.has(i)) : null };
}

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
  const set = opt.set ? new Map(fs.readFileSync(opt.set, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter(usableParaphrase).map((r) => [r.question_id, r.paraphrase])) : null;
  const LIMIT = opt.limit === undefined ? Infinity : Number(opt.limit);
  const qs = [];
  for (const q of elements(opt.data)) {
    if (qs.length >= LIMIT) break;
    if (set && !set.has(q.question_id)) continue;
    if (set) q.question = set.get(q.question_id);
    qs.push(q);
  }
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
    const alias = new Map();
    const { rows: hr, meta: hm } = haystackRows(q);
    hr.forEach((r, i) => { if (hm[i].hasAnswer) alias.set(r.text, { session: r.session, ts: r.ts }); });
    const last = evidence.map((e) => alias.get(e.text).ts).sort().at(-1);
    const ev = evidence.map((e) => ({ ids: [e.id], session: alias.get(e.text).session, latest: q.question_type === 'knowledge-update' && alias.get(e.text).ts === last }));
    const row = { set: opt.set ? 'paraphrase' : 'lme', type: q.question_type, one: q.question_type.startsWith('single-session'), scored: !q.question_id.endsWith('_abs') && ev.length > 0, evTurns: ev.length, question_id: q.question_id, question_type: q.question_type, abs: q.question_id.endsWith('_abs'), evidence: evidence.length };
    for (const [name, gate, root] of ARMS) {
      const h = await hook(home, 'lme', q.question, now, gate, root);
      const sh = printed(h.text);
      row[name] = {
        ...shape(h),
        ...sha(h.text),
        m: precisionOf(h.text, ev),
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
    /** dia_id → event id (a fresh bank numbers events from 1 in import order) and session */
    const evOf = new Map();
    const rows = [];
    let last = '';
    for (const k of Object.keys(c).filter((x) => /^session_\d+$/.test(x))) {
      const ts = locomoDate(c[`${k}_date_time`]);
      if (ts > last) last = ts;
      for (const t of c[k]) {
        byDia.set(t.dia_id, t.text);
        evOf.set(t.dia_id, { ids: [rows.length + 1], session: `locomo:${k}` });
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
      tasks.push({ sample: s.sample_id, home, now, q, ev: ev.map((d) => byDia.get(d)), evs: ev.map((d) => evOf.get(d)) });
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
    const row = { set: 'locomo', type: `category ${t.q.category}`, one: t.ev.length === 1, scored: t.q.category !== 5, evTurns: t.ev.length, sample: t.sample, category: t.q.category, question: t.q.question, n: t.ev.length };
    for (const [name, gate, root] of ARMS) {
      const h = await hook(t.home, 'locomo', t.q.question, t.now, gate, root);
      const hay = nz(h.text);
      row[name] = { ...shape(h), ...sha(h.text), m: precisionOf(h.text, t.evs), present: t.ev.filter((e) => present(hay, e)).length };
    }
    out[k] = row;
    if (++done % 200 === 0) process.stderr.write(`${done}/${tasks.length}\n`);
  });
  fs.writeFileSync(opt.out, out.map((r) => JSON.stringify(r)).join('\n') + '\n');
}

/** rows of the paraphrase set used by paraphrase-retrieval.mjs: answerable, same-answer check passed */
function usableParaphrase(r) { return Boolean(r.paraphrase) && r.same === true && !String(r.question_id).endsWith('_abs'); }

/**
 * BEAM: one bank per conversation. A session is one dated batch of the chat (--unit anchor: messages up to the next
 * time_anchor) or one plan topic inside a batch (--unit topic: messages up to the next change of index).
 * Evidence = source_chat_ids; knowledge_update keeps updated_info apart (latest). Conversations whose message ids repeat are left out.
 */
async function beam() {
  const base = opt.cache ?? fs.mkdtempSync(path.join(os.tmpdir(), 'alc-gate-beam-'));
  const flat = (x) => (Array.isArray(x) ? x.flatMap(flat) : x && typeof x === 'object' ? Object.values(x).flatMap(flat) : Number.isInteger(x) ? [x] : []);
  const tasks = [];
  let skipped = 0;
  for (const file of opt.data.split(',')) {
    const size = path.basename(file, '.jsonl');
    const convs = fs.readFileSync(file, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    for (const [ci, c] of convs.entries()) {
      const all = c.chat.flat();
      if (new Set(all.map((m) => m.id)).size !== all.length) { skipped++; continue; }
      const rows = [];
      const at = new Map();
      let batch = 0;
      let topic = 0;
      let index = null;
      let day = 0;
      for (const m of all) {
        if (m.time_anchor) { batch++; day = Date.parse(`${m.time_anchor.replace(/-/g, ' ')} 09:00 UTC`); index = null; }
        if (m.index && m.index !== index) { topic++; index = m.index; }
        const session = opt.unit === 'topic' ? `B${batch}T${topic}` : `B${batch}`;
        const ids = [];
        for (let i = 0; i < m.content.length; i += 20000) {
          const text = m.content.slice(i, i + 20000);
          if (text.trim() === '') continue;
          rows.push({ ts: new Date(day + rows.length * 1000).toISOString(), role: m.role === 'user' ? 'user' : 'agent', session, text });
          ids.push(rows.length);
        }
        at.set(m.id, { ids, session });
      }
      const home = path.join(base, `${opt.unit}-${size}-${ci}`);
      const file2 = bankFile(home, 'beam');
      if (!fs.existsSync(file2)) {
        fs.mkdirSync(path.dirname(file2), { recursive: true });
        const store = new Store({ file: file2, bank: 'beam' });
        store.importEvents(rows);
        store.close();
      }
      const now = new Date(day + 86400000).toISOString();
      for (const [type, qs] of Object.entries(c.probing_questions)) for (const [qi, q] of qs.entries()) {
        const latest = new Set(type === 'knowledge_update' ? flat(q.source_chat_ids?.updated_info) : []);
        const ev = [...new Set(flat(q.source_chat_ids))].filter((id) => at.get(id)?.ids.length).map((id) => ({ ...at.get(id), latest: latest.has(id) }));
        tasks.push({ id: `${size}-${ci}-${type}-${qi}`, type, home, now, question: q.question, ev });
      }
    }
  }
  if (skipped) process.stderr.write(`${skipped} conversations with repeated message ids left out\n`);
  const picked = opt.limit === undefined ? tasks : tasks.slice(0, Number(opt.limit));
  const out = new Array(picked.length);
  let done = 0;
  await pool(picked, Number(opt.jobs), async (t, k) => {
    const row = { set: `beam-${opt.unit}`, type: t.type, one: new Set(t.ev.map((e) => e.session)).size === 1, scored: t.type !== 'abstention' && t.ev.length > 0, evTurns: t.ev.length, question_id: t.id };
    for (const [name, gate, root] of ARMS.filter(([n]) => n !== 'baseOff')) {
      const h = await hook(t.home, 'beam', t.question, t.now, gate, root);
      row[name] = { ...shape(h), ...sha(h.text), m: precisionOf(h.text, t.ev) };
    }
    out[k] = row;
    if (++done % 200 === 0) process.stderr.write(`${done}/${picked.length}\n`);
  });
  fs.writeFileSync(opt.out, out.map((r) => JSON.stringify(r)).join('\n') + '\n');
}

/** precision, evidence and latest-value tables per set and type (rows of lme / locomo / beam) */
function precision() {
  const rows = opt.rows.split(',').flatMap((f) => fs.readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l)));
  const arms = [['off', 'gate off'], ['baseOn', 'current gate'], ['on', 'changed gate']].filter(([a]) => rows[0][a]);
  const pc = (a, b) => (b ? `${a}/${b} = ${((100 * a) / b).toFixed(1)}%` : '–');
  const add = (rs, f) => rs.reduce((n, r) => n + f(r), 0);
  // LoCoMo counts an evidence turn by its text (as bench/locomo/evidence_recall.mjs); the other sets by the printed ev# line
  const turns = (r, a) => (r.set === 'locomo' ? r[a].present : r[a].m.turns);
  for (const set of [...new Set(rows.map((r) => r.set))]) {
    const all = rows.filter((r) => r.set === set);
    console.log(`\n## ${set}: ${all.length} questions, ${all.filter((r) => r.scored).length} with evidence\n`);
    console.log('| type | n | arm | session precision, one-session questions | session precision, other questions | character precision | every evidence turn | lost / fewer vs gate off | latest value kept | characters | pointer-only |');
    console.log('|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|');
    for (const type of ['all', ...[...new Set(all.map((r) => r.type))].sort()]) {
      const rs = all.filter((r) => type === 'all' || r.type === type);
      const sc = rs.filter((r) => r.scored);
      const one = sc.filter((r) => r.one);
      const many = sc.filter((r) => !r.one);
      const upd = sc.filter((r) => r.off.m.latest !== null);
      for (const [a, title] of arms) {
        const full = (r, x) => turns(r, x) === r.evTurns;
        const hits = set === 'locomo' ? add(one, (r) => r[a].present) : add(one, (r) => (r[a].m.turns ? r[a].m.evShown : 0));
        console.log(`| ${type} | ${sc.length} | ${title} | ${pc(hits, add(one, (r) => r[a].m.shown))} | ${pc(add(many, (r) => r[a].m.evShown), add(many, (r) => r[a].m.shown))} | ${pc(add(sc, (r) => r[a].m.evChars), add(sc, (r) => r[a].chars))} | ${sc.filter((r) => full(r, a)).length} | ${sc.filter((r) => full(r, 'off') && !full(r, a)).length} / ${sc.filter((r) => turns(r, a) < turns(r, 'off')).length} | ${upd.length ? `${upd.filter((r) => r[a].m.latest).length}/${upd.length}` : '–'} | ${add(rs, (r) => r[a].chars)} | ${rs.filter((r) => r[a].pointerOnly).length} |`);
      }
    }
  }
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
else if (cmd === 'beam') await beam();
else if (cmd === 'precision') precision();
else throw new Error('usage: gate-check.mjs lme|locomo|beam|summary|compare|precision ...');
