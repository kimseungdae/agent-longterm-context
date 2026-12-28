#!/usr/bin/env node
// What do two versions of the code do with the same recorded calls? Replays the memory calls of saved records, no model.
//
//   node bench/state-tools/replay-calls.mjs --old <checkout> --new <checkout> [--messages <messages.json>] [--read <file>] [--part 1/3] [--json <file>] <runs.jsonl> [...]
//   node bench/state-tools/replay-calls.mjs --sum <file.json> [...]                tables from the --json files of several parts
//
// Every run starts from the bank run.mjs makes for its situation (seed, then the user's words as the hook logs them). The old code gets all
// calls as recorded. The new code gets them too, with one difference: when it accepts a call the old code refused, the calls up to the one the
// model sent again (the next context_apply the old code accepted) are left out, because the model would not have sent them.
// A call can name a bank. It is run the way the MCP server runs it, and the other banks a call made are compared too.
// A chats.jsonl next to the records holds an earlier chat of the same session (one per arm, model and language): its user messages are in the bank too.
//   control   the old code must refuse the same calls and end with the same bank as the record says; other runs are counted, not used
//   resent    is the bank after the first call on the new code the bank after the second call on the old code? sources included
//   --read    writes every item that is confirmed only on the new code, with its quote, for a person to read
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { isDeepStrictEqual, parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { ALL_TOOLS, SCENARIOS } from './check.mjs';

const { values: opt, positionals: files } = parseArgs({ allowPositionals: true, options: { old: { type: 'string' }, new: { type: 'string' }, messages: { type: 'string' }, read: { type: 'string' }, part: { type: 'string', default: '1/1' }, json: { type: 'string' }, sum: { type: 'boolean', default: false } } });
const BANK = 'chat';
const NOW = '2026-12-23T09:00:00.000Z';
process.env.ALC_NOW = NOW;
process.env.ALC_TZ = 'UTC';
/** the first message of +later, as in run.mjs @type {Record<string, string[]>} */
const FIRST = {
  en: ['The big plant by the window is a monstera.', 'Noted.', 'What kind of plant is the big one by the window?'],
  ko: ['창가에 있는 큰 화분은 몬스테라야.', '알겠습니다.', '창가에 있는 큰 화분이 뭐였지?'],
};
const KINDS = ['1 empty events', '2 guessed events', '3 BRANCH of an open branch', '4 field at the top', '5 event inside an op', '6 nothing to confirm or change', '7 empty string', '8 probe with id and question or note', 'other'];

const scenarios = new Map(SCENARIOS.map((s) => [s.id, s]));
if (opt.messages) for (const m of JSON.parse(fs.readFileSync(opt.messages, 'utf8'))) scenarios.set(m.id, { id: m.id, lang: m.lang, say: m.say, check: (/** @type {any} */ r) => (r.fresh.length > 0 || r.probes.length > 0 || r.ok('context_log').length > 0) === m.keep });
const load = async (/** @type {string} */ dir) => ({ tools: await import(pathToFileURL(path.resolve(dir, 'src/tools.mjs')).href), Store: (await import(pathToFileURL(path.resolve(dir, 'src/store.mjs')).href)).Store });

/** which mistake a refused call made, from the words of the refusal */
function kindOf(/** @type {string} */ error, /** @type {string} */ name) {
  if (/최소 1자 \(받은 길이 0\)/.test(error)) return KINDS[6];
  if (/BRANCH: 분기 \S+ 는 이미 있음/.test(error)) return KINDS[2];
  if (/\$\.ops\[\d+\]\.event: 알 수 없는/.test(error)) return KINDS[4];
  if (/\$\.(branch|project|reason|events): 알 수 없는/.test(error)) return KINDS[3];
  if (/이미 confirmed|바꿀 내용/.test(error)) return KINDS[5];
  if (name === 'context_probe' && /question\/note/.test(error)) return KINDS[7];
  return KINDS[8];
}

function dump(/** @type {any} */ db) {
  const all = (/** @type {string} */ sql) => db.prepare(sql).all().map((/** @type {any} */ r) => ({ ...r }));
  return {
    after: {
      items: all('SELECT id, kind, subject, body, certainty, status, branch, prev_id FROM items ORDER BY id'),
      branches: Object.fromEntries(all('SELECT name, status FROM branches').map((/** @type {any} */ b) => [b.name, b.status])),
      links: all('SELECT from_id, to_id, rel FROM links'),
      probes: all('SELECT id, question FROM probes'),
      targets: all('SELECT probe_id, item_id, event_id FROM probe_targets'),
    },
    projects: all('SELECT item_id, project FROM item_meta ORDER BY item_id'),
    // sources by their text: a refused call leaves no event, so the numbers can differ
    sources: all("SELECT o.op, o.item_id, o.branch, e.role, e.text FROM ops o JOIN op_sources s ON s.op_id = o.id JOIN events e ON e.id = s.event_id ORDER BY o.id, e.id").map((/** @type {any} */ r) => JSON.stringify(r)),
  };
}

const work = fs.mkdtempSync(path.join(os.tmpdir(), 'alc-replay-'));

/**
 * The bank before the model's first call, in memory, and the tools of one version on it.
 * @param {any} s @param {string[]} asked the user's messages of an earlier chat @param {any} code
 * @returns {{call: (c: any) => {text?: string, error?: string}, dump: () => any, close: () => void}}
 */
function bank(s, asked, { tools, Store }) {
  let at = '2026-12-01T09:00:00.000Z';
  const store = new Store({ file: ':memory:', bank: BANK, now: () => at });
  for (const [role, text] of s.seed?.events ?? []) store.log({ role, text, session: 's-earlier' });
  if (asked.length) { store.log({ role: 'user', text: FIRST[s.lang][0], session: 's-plant' }); store.log({ role: 'agent', text: FIRST[s.lang][1], session: 's-plant' }); }
  for (const [time, ops] of s.seed?.steps ?? []) { at = time; store.apply({ ops }); }
  at = '2026-12-09T09:00:00.000Z';
  for (const question of s.seed?.probes ?? []) store.probe({ question });
  at = NOW;
  const typed = [...(s.before ?? []), ['user', s.say]].filter(([role]) => role === 'user').map(([, text]) => text);
  for (const text of [...asked, ...typed]) store.log({ role: 'user', text, session: 's-now', channel: 'hook' });
  // a call can name another bank: it gets its own, empty one
  const stores = new Map([[BANK, store]]);
  const open = (/** @type {string} */ name = BANK) => stores.get(name) ?? /** @type {any} */ (stores.set(name, new Store({ file: ':memory:', bank: name, now: () => at })).get(name));
  const ctx = { ...tools.createContext({ home: work, defaultBank: BANK }), store: open, hasBank: (/** @type {string} */ name) => stores.has(name) };
  const run = tools.runServerTool ?? tools.runTool; // older versions: the server called runTool
  return {
    call(c) {
      try { return { text: run(c.name, c.input, ctx).text }; } catch (e) { return { error: `${/** @type {any} */ (e).code}: ${/** @type {any} */ (e).message}` }; }
    },
    dump: () => ({ ...dump(store.db), others: [...stores].filter(([name]) => name !== BANK).map(([name, x]) => [name, dump(x.db)]) }),
    close: () => { for (const x of stores.values()) x.close(); },
  };
}

/** what is different between two banks, in words */
function differences(/** @type {any} */ a, /** @type {any} */ b) {
  const out = [];
  const [x, y] = [a.after, b.after];
  const cut = (/** @type {any} */ i) => [i.kind, i.certainty, i.status, i.branch, i.prev_id].join('|');
  if (x.items.length !== y.items.length) out.push('number of items');
  else {
    if (x.items.some((/** @type {any} */ i, /** @type {number} */ k) => cut(i) !== cut(y.items[k]))) out.push('kind, certainty, status or branch');
    if (x.items.some((/** @type {any} */ i, /** @type {number} */ k) => i.subject !== y.items[k].subject || i.body !== y.items[k].body)) out.push('wording of an item');
  }
  for (const f of ['branches', 'links', 'probes', 'targets']) if (!isDeepStrictEqual(x[f], y[f])) out.push(f);
  if (!isDeepStrictEqual(a.projects, b.projects)) out.push('project');
  if (!isDeepStrictEqual(a.sources, b.sources)) out.push('sources');
  if (!isDeepStrictEqual(a.others, b.others)) out.push('other banks');
  return out;
}

const low = (/** @type {string|undefined} */ text) => [...(text ?? '').matchAll(/→ #(\d+)[^\n]*inferred 로 저장/g)].map((m) => Number(m[1]));

async function replay() {
  const [oldCode, newCode] = await Promise.all([load(/** @type {string} */ (opt.old)), load(/** @type {string} */ (opt.new))]);
  const [part, parts] = opt.part.split('/').map(Number);
  /** @type {any[]} */
  const rows = [];
  let at = 0;
  for (const file of files) {
    const beside = path.join(path.dirname(file), 'chats.jsonl');
    const chats = fs.existsSync(beside) ? fs.readFileSync(beside, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
    const chatOf = (/** @type {any} */ r, /** @type {string} */ lang) => {
      const same = chats.filter((c) => c.chat === `${r.arm}|${r.model}|${lang}`);
      const [, ...rest] = chats[0]?.chat.split('|') ?? [];
      // --share-chat: every arm goes on from the chat of the first one
      return (same.length || !rest.length ? same : chats.filter((c) => c.chat === `${chats[0].chat.split('|')[0]}|${r.model}|${lang}`)).map((c) => c.ask);
    };
    for (const r of fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))) {
      if (at++ % parts !== part - 1) continue;
      const s = scenarios.get(r.id);
      if (!s) throw new Error(`no situation ${r.id}: --messages is missing`);
      const row = { set: path.basename(path.dirname(file)), id: r.id, arm: r.arm, model: r.model, round: r.round, turns: r.turns, input: r.input, output: r.output, calls: 0, same: true, refused: /** @type {any[]} */ ([]), lowered: /** @type {any[]} */ ([]), changed: /** @type {any[]} */ ([]), gained: /** @type {any[]} */ ([]), pass: [false, false], differs: /** @type {string[]} */ ([]), control: '' };
      rows.push(row);
      const calls = r.calls.filter((/** @type {any} */ c) => ALL_TOOLS.includes(c.name));
      const check = (/** @type {any} */ after, /** @type {any[]} */ done) => Boolean(s.check({ ...after, calls: done, fresh: after.items.slice(r.seeded), ok: (/** @type {string} */ name) => done.filter((c) => c.name === name && !c.error) }));
      row.pass = [check(r.after, r.calls), check(r.after, r.calls)];
      if (!calls.some((/** @type {any} */ c) => ['context_apply', 'context_probe', 'context_log'].includes(c.name))) continue;
      const asked = 'before' in r ? [FIRST[s.lang][2]] : chatOf(r, s.lang);
      const A = bank(s, asked, oldCode);
      const B = bank(s, asked, newCode);
      const a = calls.map((/** @type {any} */ c) => { const res = A.call(c); return { ...res, dump: A.dump() }; });
      row.calls = calls.length;
      const last = a[a.length - 1].dump;
      if (calls.some((/** @type {any} */ c, /** @type {number} */ i) => Boolean(c.error) !== Boolean(a[i].error))) row.control = 'other calls refused';
      else if (!isDeepStrictEqual(last.after, r.after)) row.control = 'other bank';
      if (row.control) { A.close(); B.close(); continue; }
      const done = [];
      let aligned = true;
      for (let i = 0; i < calls.length; i++) {
        const c = calls[i];
        const b = B.call(c);
        done.push({ ...c, error: b.error });
        if (a[i].error) {
          const k = kindOf(a[i].error, c.name);
          const again = calls.findIndex((/** @type {any} */ x, /** @type {number} */ j) => j > i && x.name === c.name && !a[j].error);
          const rec = { kind: k, name: c.name, accepted: !b.error, again: again >= 0, diff: /** @type {string[]|null} */ (null), text: b.text ?? b.error, input: c.input, next: again >= 0 ? calls[again].input : null, skipped: 0 };
          row.refused.push(rec);
          if (!b.error && again >= 0) { rec.diff = differences(B.dump(), a[again].dump); rec.skipped = again - i; if (rec.diff.length) aligned = false; i = again; }
          else if (!b.error) aligned = false;
          continue;
        }
        const was = low(a[i].text);
        const is = low(b.text);
        for (const id of was) row.lowered.push({ kind: (c.input.ops ?? []).some((/** @type {any} */ o) => o?.events?.length) ? KINDS[1] : (c.input.ops ?? []).some((/** @type {any} */ o) => o?.events) ? KINDS[0] : KINDS[8], still: is.includes(id) });
        const d = aligned && !b.error ? differences(B.dump(), a[i].dump) : [];
        // same rows, same words: nothing to report. Once a call left another bank behind, later calls are not compared
        if (aligned && (b.error || b.text !== a[i].text || d.length)) row.changed.push({ name: c.name, error: b.error, old: a[i].text, new: b.text, diff: d, input: c.input });
        if (b.error || d.length) aligned = false;
      }
      const end = B.dump();
      row.pass[1] = check(end.after, done);
      row.differs = differences(end, last);
      const was = new Map(last.after.items.map((/** @type {any} */ i) => [`${i.subject}|${i.body}`, i.certainty]));
      for (const i of end.after.items.slice(r.seeded)) {
        if (i.certainty !== 'confirmed' || was.get(`${i.subject}|${i.body}`) === 'confirmed') continue;
        row.gained.push({ id: i.id, kind: i.kind, subject: i.subject, body: i.body, status: i.status, wasThere: was.has(`${i.subject}|${i.body}`), quotes: end.sources.map((/** @type {string} */ x) => JSON.parse(x)).filter((/** @type {any} */ x) => x.item_id === i.id).map((/** @type {any} */ x) => `${x.role}: ${x.text}`), say: s.say });
      }
      A.close();
      B.close();
    }
  }
  return rows;
}

function report(/** @type {any[]} */ rows) {
  const used = rows.filter((r) => !r.control);
  const count = (/** @type {any[]} */ v, /** @type {(x: any) => any} */ f) => v.filter(f).length;
  console.log(`runs ${rows.length}, with calls ${count(rows, (r) => r.calls)}, calls replayed ${used.reduce((a, r) => a + r.calls, 0)}; control failed ${count(rows, (r) => r.control)} (${[...new Set(rows.map((r) => r.control).filter(Boolean))].map((c) => `${c} ${count(rows, (r) => r.control === c)}`).join(', ')})\n`);
  console.log('| mistake | refused, old | refused, new | sent again by the model | same bank as after the second call | stored as inferred, old | still inferred, new |\n|---|---:|---:|---:|---:|---:|---:|');
  const refused = used.flatMap((r) => r.refused);
  const lowered = used.flatMap((r) => r.lowered);
  for (const k of KINDS) {
    const v = refused.filter((x) => x.kind === k);
    const l = lowered.filter((x) => x.kind === k);
    const w = v.filter((x) => x.accepted && x.again);
    console.log(`| ${k} | ${v.length} | ${count(v, (x) => !x.accepted)} | ${count(v, (x) => x.again)} | ${w.length ? `${count(w, (x) => !x.diff.length)}/${w.length}` : '-'} | ${l.length} | ${count(l, (x) => x.still)} |`);
  }
  /** @type {Map<string, number>} */
  const why = new Map();
  for (const x of refused) if (x.diff?.length) why.set(`${x.kind}: ${x.diff.join(' + ')}`, (why.get(`${x.kind}: ${x.diff.join(' + ')}`) ?? 0) + 1);
  console.log(`\nother bank than after the second call:\n${[...why].map(([k, v]) => `  ${v} ${k}`).join('\n') || '  none'}`);
  const changed = used.flatMap((r) => r.changed);
  why.clear();
  for (const x of changed) { const k = `${x.error ? 'now refused' : (/입력 해석: (.*)/.exec(x.new)?.[1] ?? 'no note').replace(/ops\[\d+\](, ops\[\d+\])*/g, 'ops[i]')} | ${x.diff.join(' + ') || 'result text only'}`; why.set(k, (why.get(k) ?? 0) + 1); }
  console.log(`\ncalls the old code accepted whose result is not the same: ${changed.length}\n${[...why].sort((a, b) => b[1] - a[1]).map(([k, v]) => `  ${v} ${k}`).join('\n')}`);
  console.log('\n| records | runs | passed, old | passed, new | fail → pass | pass → fail |\n|---|---:|---:|---:|---:|---:|');
  for (const set of [...new Set(used.map((r) => r.set)), 'all']) {
    const v = used.filter((r) => set === 'all' || r.set === set);
    console.log(`| ${set} | ${v.length} | ${count(v, (r) => r.pass[0])} | ${count(v, (r) => r.pass[1])} | ${count(v, (r) => !r.pass[0] && r.pass[1])} | ${count(v, (r) => r.pass[0] && !r.pass[1])} |`);
  }
  for (const r of used.filter((x) => x.pass[0] && !x.pass[1])) console.log(`pass → fail: ${r.set} ${r.id} ${r.arm} ${r.model} round ${r.round}`);
  // turns and tokens: a refused call that is now accepted saves at least the turn that sent it again
  const saved = used.map((r) => ({ r, n: count(r.refused, (x) => x.accepted && x.again) })).filter((x) => x.n);
  const key = (/** @type {any} */ r) => [r.set, r.arm, r.model, r.id].join('|');
  const saver = new Set(saved.map((x) => x.r));
  const mean = (/** @type {number[]} */ v) => v.reduce((a, x) => a + x, 0) / v.length;
  const pairs = saved.map(({ r }) => ({ r, like: used.filter((x) => key(x) === key(r) && !saver.has(x) && !x.refused.length && x.calls) })).filter((x) => x.like.length);
  console.log(`\nruns in which a call sent again is no longer needed: ${saved.length}, calls ${saved.reduce((a, x) => a + x.n, 0)}`);
  if (saved.length) console.log(`  estimate, one turn of the run's mean size per call: ${saved.reduce((a, x) => a + x.n, 0)} turns, ${Math.round(saved.reduce((a, x) => a + (x.n * x.r.input) / x.r.turns, 0))} input tokens (${Math.round(mean(saved.map((x) => (x.n * x.r.input) / x.r.turns)))} per run, ${(100 * saved.reduce((a, x) => a + (x.n * x.r.input) / x.r.turns, 0) / saved.reduce((a, x) => a + x.r.input, 0)).toFixed(1)}% of their input)`);
  if (pairs.length) console.log(`  against runs of the same situation, arm and model without a refused call (${pairs.length} runs have one): ${mean(pairs.map((x) => x.r.turns - mean(x.like.map((y) => y.turns)))).toFixed(2)} turns and ${Math.round(mean(pairs.map((x) => x.r.input - mean(x.like.map((y) => y.input)))))} input tokens more per run`);
  const gained = used.flatMap((r) => r.gained.map((/** @type {any} */ g) => ({ ...g, run: `${r.set} ${r.id} ${r.arm} ${r.model} round ${r.round}` })));
  console.log(`\nitems confirmed only on the new code: ${gained.length}`);
  if (opt.read) fs.writeFileSync(opt.read, gained.map((g) => `${g.run}${g.wasThere ? '' : ' (no item with these words on the old code)'}\n  #${g.id} ${g.kind} ${g.status}: ${g.subject} | ${g.body}\n  user: ${g.say}\n  sources: ${g.quotes.join(' || ')}\n`).join('\n'));
}

try {
  const rows = opt.sum ? files.flatMap((f) => JSON.parse(fs.readFileSync(f, 'utf8'))) : await replay();
  if (opt.json) fs.writeFileSync(opt.json, JSON.stringify(rows));
  else report(rows);
} finally {
  fs.rmSync(work, { recursive: true, force: true });
}
