// No-LLM diagnostic: for every LoCoMo question (categories 1-4), recall with the question as the query, render the
// ledger at --budget, and count how many of the question's evidence turns appear in what would be attached.
// Reports evidence recall per category: all evidence present, and the mean fraction present.
// Usage: node bench/locomo/evidence_recall.mjs --data locomo10.json [--budget 8000] [--ledger focus] [--home /tmp/x]
//
// --hook runs the shipped hook instead (`alc auto-recall --every-prompt`, the 9,500-character cap included), as run.mjs's
// `every` condition does. --resume also follows the hook's resume key (context_recall resume, in-process) once and to the
// end, and scores hook + pages; each row records coverage of the uncapped hook ledger (--max-chars 0) and whether the
// same key gave the same text twice. --sessions-per-conv / --turns / --seed pick the same questions as run.mjs
// (e.g. 3 / 10 / 1 = its 300 questions).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { Store } from '../../src/store.mjs';
import { bankFile } from '../../src/paths.mjs';
import { createContext, renderRecall, runTool } from '../../src/tools.mjs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const { values: opt } = parseArgs({ options: { data: { type: 'string' }, budget: { type: 'string', default: '8000' }, ledger: { type: 'string', default: 'focus' }, home: { type: 'string' }, json: { type: 'string' }, hook: { type: 'boolean' }, resume: { type: 'boolean' }, 'sessions-per-conv': { type: 'string' }, turns: { type: 'string', default: '10' }, seed: { type: 'string', default: '1' } } });

// run.mjs's question plan (same seeded shuffle): sample id → set of qa indexes among categories 1-4
function rng(seed) {
  let x = seed >>> 0 || 1;
  return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
function planned(data) {
  if (!opt['sessions-per-conv']) return null;
  const r = rng(Number(opt.seed));
  const keep = new Map();
  for (const sample of data) {
    const qs = sample.qa.filter((q) => q.category !== 5).map((q, i) => ({ ...q, qi: i }));
    for (let i = qs.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [qs[i], qs[j]] = [qs[j], qs[i]];
    }
    keep.set(sample.sample_id, new Set(qs.slice(0, Number(opt['sessions-per-conv']) * Number(opt.turns)).map((q) => q.qi)));
  }
  return keep;
}

function hook(home, now, question, extra) {
  const env = { ...process.env, ALC_HOME: home, ALC_NOW: now, ALC_TZ: 'UTC', ALC_AUTO_RECALL: 'on' };
  const r = spawnSync(process.execPath, [path.join(ROOT, 'bin/alc.mjs'), 'auto-recall', '--bank', 'locomo', '--session', 'sim:evidence', '--budget', opt.budget, '--ledger', opt.ledger, '--every-prompt', '--prompt', question, ...extra], { env, encoding: 'utf8', windowsHide: true });
  if (r.status !== 0) throw new Error(`auto-recall failed: ${r.stderr}`);
  return r.stdout;
}

/** Follow the hook's resume key in-process, page by page (each key called twice to check it gives the same text). */
function resumePages(home, out) {
  const m = /resume="([0-9a-f+]+)"/.exec(out);
  const res = { texts: /** @type {string[]} */ ([]), repeatSame: true, changed: false, keyed: !!m };
  if (!m) return res;
  const ctx = createContext({ home });
  try {
    let key = m[1];
    for (let i = 0; key && i < 20; i++) {
      const a = runTool('context_recall', { resume: key }, ctx);
      if (runTool('context_recall', { resume: key }, ctx).text !== a.text) res.repeatSame = false;
      if (!a.data.same) res.changed = true;
      res.texts.push(a.text);
      key = a.data.next;
    }
  } finally {
    ctx.close();
  }
  return res;
}
const data = JSON.parse(fs.readFileSync(opt.data, 'utf8'));
const home = opt.home ?? fs.mkdtempSync(path.join(os.tmpdir(), 'locomo-ev-'));

function locomoDate(s) {
  const m = s.match(/(\d{1,2}):(\d{2})\s*(am|pm)\s+on\s+(\d{1,2})\s+(\w+),\s*(\d{4})/i);
  let h = Number(m[1]) % 12;
  if (m[3].toLowerCase() === 'pm') h += 12;
  return new Date(`${m[5]} ${m[4]}, ${m[6]} ${String(h).padStart(2, '0')}:${m[2]}:00 UTC`).toISOString();
}

const plan = planned(data);
const out = [];
for (const s of data) {
  const c = s.conversation;
  const file = bankFile(path.join(home, s.sample_id), 'locomo');
  const fresh = !fs.existsSync(file);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const store = new Store({ file, bank: 'locomo' });
  const byDia = new Map();
  const rows = [];
  for (const k of Object.keys(c).filter((x) => /^session_\d+$/.test(x))) {
    for (const t of c[k]) {
      const text = `${t.speaker}: ${t.text}${t.blip_caption ? ` [shares a photo: ${t.blip_caption}]` : ''}`;
      byDia.set(t.dia_id, t.text);
      rows.push({ ts: locomoDate(c[`${k}_date_time`]), role: 'user', session: `locomo:${k}`, text });
    }
  }
  if (fresh) store.importEvents(rows);
  const now = new Date(Date.parse(rows.reduce((m, x) => (x.ts > m ? x.ts : m), '')) + 86400e3).toISOString();
  const keep = plan?.get(s.sample_id);
  const qhome = path.join(home, s.sample_id);
  for (const [qi, q] of s.qa.filter((x) => x.category !== 5).entries()) {
    if (keep && !keep.has(qi)) continue;
    const ev = (q.evidence ?? []).flatMap((e) => String(e).split(/[;,]\s*/)).map((e) => e.trim()).filter((e) => byDia.has(e));
    if (!ev.length) continue;
    let text = '';
    /** @type {any} */
    let resumed = null;
    if (opt.hook || opt.resume) {
      text = hook(qhome, now, q.question, []);
      if (opt.resume) {
        const pages = resumePages(qhome, text);
        const uncapped = new Set([...hook(qhome, now, q.question, ['--max-chars', '0']).matchAll(/ev#(\d+)/g)].map((m) => m[1]));
        const covers = (t) => { const u = new Set([...t.matchAll(/ev#(\d+)/g)].map((m) => m[1])); return [...uncapped].every((id) => u.has(id)); };
        resumed = { one: [text, ...pages.texts.slice(0, 1)].join('\n'), all: [text, ...pages.texts].join('\n'), pages, covers };
      }
    } else {
      try {
        const r = store.recall({ query: q.question, limit: 50, passages: opt.ledger === 'focus' });
        text = renderRecall(r, 'raw', Number(opt.budget), store, { ledger: opt.ledger });
      } catch { /* no search terms */ }
    }
    const norm = (x) => x.replace(/\s+/g, ' ').trim();
    const hay = norm(text);
    // a turn counts as present when a 40-char piece of it is in the ledger (long turns are shown as excerpts)
    const present = ev.filter((d) => {
      const t = norm(byDia.get(d));
      const probes = [t.slice(0, 40), t.slice(Math.max(0, Math.floor(t.length / 2) - 20), Math.floor(t.length / 2) + 20), t.slice(-40)].filter((p) => p.length >= 15);
      return probes.length === 0 ? hay.includes(t) : probes.some((p) => hay.includes(p));
    }).length;
    const row = { sample: s.sample_id, category: q.category, n: ev.length, present, chars: text.length, question: q.question };
    if (resumed) {
      const presentIn = (t) => {
        const h = norm(t);
        return ev.filter((d) => {
          const turn = norm(byDia.get(d));
          const probes = [turn.slice(0, 40), turn.slice(Math.max(0, Math.floor(turn.length / 2) - 20), Math.floor(turn.length / 2) + 20), turn.slice(-40)].filter((p) => p.length >= 15);
          return probes.length === 0 ? h.includes(turn) : probes.some((p) => h.includes(p));
        }).length;
      };
      Object.assign(row, { keyed: resumed.pages.keyed, pages: resumed.pages.texts.length, pageChars: resumed.pages.texts.map((t) => t.length), repeatSame: resumed.pages.repeatSame, changed: resumed.pages.changed, present1: presentIn(resumed.one), presentAll: presentIn(resumed.all), covers1: resumed.covers(resumed.one), coversAll: resumed.covers(resumed.all) });
    }
    out.push(row);
  }
  store.close();
}
const cats = [...new Set(out.map((r) => r.category))].sort();
console.log(`budget ${opt.budget}, ledger ${opt.ledger}, ${out.length} questions`);
for (const cat of [...cats, 'all']) {
  const rs = out.filter((r) => cat === 'all' || r.category === cat);
  const all = rs.filter((r) => r.present === r.n).length;
  const frac = rs.reduce((a, r) => a + r.present / r.n, 0) / rs.length;
  const med = rs.map((r) => r.chars).sort((a, b) => a - b)[Math.floor(rs.length / 2)];
  console.log(`cat ${cat}: n=${rs.length} all-evidence ${(100 * all / rs.length).toFixed(1)}%  mean-fraction ${(100 * frac).toFixed(1)}%  median chars ${med}`);
  if (opt.resume) {
    const pct = (k) => `${(100 * rs.filter((r) => r[k] === r.n).length / rs.length).toFixed(1)}%`;
    console.log(`  + resume once: all-evidence ${pct('present1')}  + resume to the end: ${pct('presentAll')}  (keyed ${rs.filter((r) => r.keyed).length}, covers uncapped once ${rs.filter((r) => r.covers1).length} / all ${rs.filter((r) => r.coversAll).length}, same text twice ${rs.filter((r) => r.repeatSame).length}, max pages ${Math.max(0, ...rs.map((r) => r.pages))}, max page chars ${Math.max(0, ...rs.flatMap((r) => r.pageChars))})`);
  }
}
if (opt.json) fs.writeFileSync(opt.json, JSON.stringify(out));
