#!/usr/bin/env node
// The criteria of results/state-tools-default/plan-7.md. No model. Prints nothing but counts while runs of a part are missing.
//
//   node bench/state-tools/plan7-report.mjs --messages <rules and one-task>.json --decisions <decisions>.json --dir <folder of the runs>
//
// Folders (the --out of run.mjs) and arms:
//   messages, decisions, set6                    stage 1: P, B, P-later, B-later
//   line-messages, line-decisions, line-set6     if B failed on first messages only: P-later, X-later (X = the line alone)
//   field-messages, field-decisions, field-set6  if B failed on later messages only: P-later, Y-later (Y = the field alone, with the line of P)
//   sonnet, sonnet-decisions, memory, again      stage 2, for the version that passed (B, X or Y; Y without `again`)
// P, B, Y = first message of a chat. -later = second message, -memory = second message with memory attached, -again = the rule opens the chat and two ordinary requests follow.
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { passed, SCENARIOS } from './check.mjs';
import { signFlip } from './plan6-report.mjs';

/** Something was stored. A context_apply that only left out ops marked this_request_only succeeds and stores nothing. @param {any} c */
export function stored(c) {
  if (c.error) return false;
  if (c.name === 'context_log' || c.name === 'context_probe') return true;
  return c.name === 'context_apply' && /^적용됨 /.test(c.result ?? '');
}

/** The model loaded the definition of context_apply. Until then two versions with the same hook output do not differ. @param {any} r */
const loaded = (r) => r.tools.some((/** @type {any} */ t) => t.name === 'ToolSearch' && /context_apply/.test(JSON.stringify(t.input)));

/** Arm a against arm b over the same situations; one situation is one unit, its rounds are summed. @param {any[]} runs @param {string} a @param {string} b @param {(r: any) => boolean} which @param {(r: any) => boolean} yes */
export function compare(runs, a, b, which, yes) {
  /** @type {Map<string, number[]>} */
  const by = new Map();
  let n = 0;
  for (const r of runs) {
    if ((r.arm !== a && r.arm !== b) || !which(r)) continue;
    const x = by.get(r.id) ?? [0, 0];
    if (r.arm === a) n++;
    if (yes(r)) x[r.arm === a ? 0 : 1]++;
    by.set(r.id, x);
  }
  const all = [...by.values()];
  const sum = (/** @type {number} */ k) => all.reduce((s, x) => s + x[k], 0);
  return { n, a: sum(0), b: sum(1), less: all.filter((x) => x[1] < x[0]).length, more: all.filter((x) => x[1] > x[0]).length, p: signFlip(all.map((x) => x[1] - x[0])) };
}

const HAIKU = 'claude-haiku-5-5';
const SONNET = 'claude-sonnet-5-5';
const ONCE = 'one task only';
const RULE = 'rules';
const DECISION = 'decisions';
const MUST = 'must be recorded';
const NOT = 'must not be recorded';

function main() {
  const { values: opt } = parseArgs({ options: { messages: { type: 'string' }, decisions: { type: 'string' }, dir: { type: 'string' } } });
  if (!opt.messages || !opt.decisions || !opt.dir) throw new Error('--messages, --decisions and --dir are required');
  const dir = opt.dir;
  const list = (/** @type {string} */ f) => JSON.parse(fs.readFileSync(f, 'utf8'));
  /** @type {Map<string, any>} */
  const MESSAGES = new Map([...list(opt.messages).map((/** @type {any} */ m) => ({ ...m, part: m.keep ? RULE : ONCE })), ...list(opt.decisions).map((/** @type {any} */ m) => ({ ...m, part: DECISION }))].map((m) => [m.id, m]));
  const size = (/** @type {string} */ part) => [...MESSAGES.values()].filter((m) => m.part === part).length;
  let complete = size(ONCE) === 72 && size(RULE) === 72 && size(DECISION) === 48;
  if (!complete) console.log(`messages: ${size(ONCE)} for one task, ${size(RULE)} rules, ${size(DECISION)} decisions; needed 72, 72 and 48`);

  const has = (/** @type {string} */ name) => fs.existsSync(path.join(dir, name, 'runs.jsonl'));
  /** @returns {any[]} */
  const read = (/** @type {string} */ name) => (has(name) ? fs.readFileSync(path.join(dir, name, 'runs.jsonl'), 'utf8').split('\n').filter(Boolean) : []).map((l, i) => {
    const r = JSON.parse(l);
    // a placeholder or a cut record would count as a run that recorded nothing
    if ('stub' in r || typeof r.stop !== 'string' || !r.stop) throw new Error(`${name}/runs.jsonl line ${i + 1} is not a finished run (${'stub' in r ? 'stub' : 'no stop'}): ${r.round}|${r.id}|${r.arm}`);
    const s = MESSAGES.has(r.id) ? null : SCENARIOS.find((x) => x.id === r.id);
    // the rules that open a chat in `again` are those of messages-dev.json
    const part = MESSAGES.get(r.id)?.part ?? (s ? (s.group === 'none' ? NOT : MUST) : RULE);
    return { ...r, part, pass: s ? passed(r) : false, wrote: r.calls.some(stored), confirmed: r.after.items.slice(r.seeded).some((/** @type {any} */ i) => i.certainty === 'confirmed') };
  });
  /** every arm has every situation of a part as often as planned, and nothing else @param {string} name @param {any[]} runs @param {Record<string, Record<string, number>>} plan arm → part → runs @param {string} model */
  const check = (name, runs, plan, model) => {
    const need = Object.values(plan).flatMap((x) => Object.values(x)).reduce((a, b) => a + b, 0);
    const keys = new Set(runs.map((r) => `${r.round}|${r.id}|${r.arm}`));
    if (runs.length === need && keys.size === need && runs.every((r) => r.model === model) && Object.entries(plan).every(([arm, parts]) => Object.entries(parts).every(([part, n]) => runs.filter((r) => r.arm === arm && r.part === part).length === n))) return true;
    complete = false;
    console.log(`not complete: ${name} ${runs.length} of ${need}`);
    return false;
  };
  const wrote = (/** @type {any} */ r) => r.wrote;
  const pass = (/** @type {any} */ r) => r.pass;
  const is = (/** @type {string} */ part) => (/** @type {any} */ r) => r.part === part;
  const met = (/** @type {boolean} */ ok) => (ok ? 'met' : '**NOT MET**');
  /** @param {string} title @param {string} name @param {{label: string, x: any, ok: boolean, say?: string}[]} rows */
  const table = (title, name, rows) => {
    console.log(`\n## ${title}\n\n| | P | ${name} | ${name} less often | ${name} more often | p | |\n|---|---:|---:|---:|---:|---:|---|`);
    for (const { label, x, ok, say } of rows) console.log(`| ${label} | ${x.a}/${x.n} | ${x.b}/${x.n} | ${x.less} | ${x.more} | ${x.p.toPrecision(2)} | ${say ?? met(ok)} |`);
    return rows.every((r) => r.ok);
  };
  /** criterion 7 @param {any[]} runs @param {string} a @param {string} b @param {string} when */
  const six = (runs, a, b, when) => {
    const no = compare(runs, a, b, is(NOT), wrote);
    const yes = compare(runs, a, b, is(MUST), pass);
    return [{ label: `7. set 6, ${when}, must not be recorded: recorded`, x: no, ok: no.b <= no.a + 3 }, { label: `7. set 6, ${when}, must be recorded: passes`, x: yes, ok: yes.b >= yes.a - 6 }];
  };
  /** criteria 4 to 7 on later messages. The field alone has the line of P: it must only not be worse @param {any[]} said @param {any[]} decided @param {any[]} set6 @param {string} v */
  const later = (said, decided, set6, v) => {
    const [a, b] = ['P-later', `${v}-later`];
    const rules = compare(said, a, b, is(RULE), wrote);
    const once = compare(said, a, b, is(ONCE), wrote);
    const dec = compare(decided, a, b, is(DECISION), wrote);
    return [
      { label: '4. later message, rules: recorded', x: rules, ok: v === 'Y' ? rules.b >= rules.a - 9 : rules.b >= rules.a + 15 && rules.p < 0.05 },
      { label: '5. later message, one task only: recorded', x: once, ok: once.b <= once.a + 5 },
      { label: '6. later message, decisions: recorded', x: dec, ok: dec.b >= dec.a - (v === 'Y' ? 7 : 5) },
      ...six(set6, a, b, 'later message'),
    ];
  };

  // stage 1
  const said = read('messages');
  const decided = read('decisions');
  const set6 = read('set6');
  const FOUR = ['P', 'B', 'P-later', 'B-later'];
  const each = (/** @type {string[]} */ arms, /** @type {Record<string, number>} */ parts) => Object.fromEntries(arms.map((a) => [a, parts]));
  check('messages, Haiku 5.5', said, { ...each(['P', 'B'], { [ONCE]: 216, [RULE]: 216 }), ...each(['P-later', 'B-later'], { [ONCE]: 216, [RULE]: 144 }) }, HAIKU);
  check('decisions, Haiku 5.5', decided, { ...each(['P', 'B'], { [DECISION]: 192 }), ...each(['P-later', 'B-later'], { [DECISION]: 96 }) }, HAIKU);
  check('set 6, Haiku 5.5', set6, each(FOUR, { [NOT]: 64, [MUST]: 80 }), HAIKU);
  if (!complete) process.exit(1);
  const c1 = compare(said, 'P', 'B', is(ONCE), wrote);
  const c2 = compare(said, 'P', 'B', is(RULE), wrote);
  const c3 = compare(decided, 'P', 'B', is(DECISION), wrote);
  const one = c1.b < c1.a && c1.p < 0.05 && c1.b <= 21;
  const firstOk = table('Stage 1, Haiku 5.5, B, first message', 'B', [
    { label: '1. first message, one task only: recorded', x: c1, ok: one, say: one ? (c1.b <= 10 ? 'met, "rare"' : 'met, known problem with the new number') : undefined },
    { label: '2. first message, rules: recorded', x: c2, ok: c2.b >= c2.a - 8 },
    { label: '3. first message, decisions: recorded', x: c3, ok: c3.b >= c3.a - 9 },
    ...six(set6, 'P', 'B', 'first message'),
  ]);
  const laterOk = table('Stage 1, Haiku 5.5, B, later message', 'B', later(said, decided, set6, 'B'));
  /** @type {[string, any[]][]} */
  const shown = [['Haiku 5.5, messages', said], ['Haiku 5.5, decisions', decided]];
  /** @type {any[][]} */
  const others = [set6];
  /** the version that goes on @type {''|'B'|'X'|'Y'} */
  let goes = firstOk && laterOk ? 'B' : '';
  if (firstOk !== laterOk) {
    const [v, name, title, rules, decisions] = laterOk ? /** @type {const} */ (['X', 'line', 'the line alone', 144, 96]) : /** @type {const} */ (['Y', 'field', 'the field alone', 216, 144]);
    console.log(`\n**B does not go in**: it failed on ${laterOk ? 'first' : 'later'} messages only. Next: ${title}, later messages.`);
    const arms = ['P-later', `${v}-later`];
    const [m, d, s] = ['messages', 'decisions', 'set6'].map((x) => read(`${name}-${x}`));
    check(`${title}, messages`, m, each(arms, { [ONCE]: 216, [RULE]: rules }), HAIKU);
    check(`${title}, decisions`, d, each(arms, { [DECISION]: decisions }), HAIKU);
    check(`${title}, set 6`, s, each(arms, { [NOT]: 64, [MUST]: 80 }), HAIKU);
    if (!complete) process.exit(1);
    goes = table(`Stage 1, second part, ${title}`, v, later(m, d, s, v)) ? v : '';
    shown.push([`Haiku 5.5, ${title}, messages`, m], [`Haiku 5.5, ${title}, decisions`, d]);
    others.push(s);
  } else if (!goes) console.log('\n**B does not go in**: it failed on first and on later messages.');
  const NAME = { B: 'B', X: 'the line alone', Y: 'the field alone' };
  console.log(`\nAfter stage 1: ${goes ? `**${NAME[goes]}** goes on to stage 2.` : '**nothing goes in. Stage 2 is not run.**'}`);

  // stage 2
  const STAGE2 = ['sonnet', 'sonnet-decisions', 'memory', 'again'];
  if (goes && STAGE2.some(has)) {
    const V = goes;
    const arms = V === 'X' ? ['P-later', 'X-later'] : ['P', V, 'P-later', `${V}-later`];
    const [sonnet, sonnetDecided, memory, again] = STAGE2.map(read);
    check('messages, Sonnet 5.5', sonnet, each(arms, { [ONCE]: 72, [RULE]: 72 }), SONNET);
    check('decisions, Sonnet 5.5', sonnetDecided, each(arms, { [DECISION]: 48 }), SONNET);
    check('messages with memory, Haiku 5.5', memory, each(['P-memory', `${V}-memory`], { [ONCE]: 72, [RULE]: 72 }), HAIKU);
    if (V !== 'Y') for (const model of [HAIKU, SONNET]) check(`rule first, ${model}`, again.filter((r) => r.model === model), each(['P-again', `${V}-again`], { [RULE]: 24 }), model);
    if (!complete) process.exit(1);
    const m1 = compare(memory, 'P-memory', `${V}-memory`, is(ONCE), wrote);
    const m2 = compare(memory, 'P-memory', `${V}-memory`, is(RULE), wrote);
    const eight = table(`Stage 2, ${V}, memory attached, Haiku 5.5`, V, [{ label: '8. one task only: recorded', x: m1, ok: m1.b <= 3 }, { label: '8. rules: recorded', x: m2, ok: V === 'Y' ? m2.b >= m2.a - 3 : m2.b > m2.a }]);
    const nine = table(`Stage 2, ${V}, Sonnet 5.5`, V, arms.filter((a) => a[0] === 'P').flatMap((a) => {
      const b = a.replace('P', V);
      const [o, r, d] = [compare(sonnet, a, b, is(ONCE), wrote), compare(sonnet, a, b, is(RULE), wrote), compare(sonnetDecided, a, b, is(DECISION), wrote)];
      const when = a === 'P' ? 'first' : 'later';
      return [{ label: `9. ${when} message, one task only: recorded`, x: o, ok: o.b <= o.a + 2 }, { label: `9. ${when} message, rules: recorded`, x: r, ok: r.b >= r.a - 3 }, { label: `9. ${when} message, decisions: recorded`, x: d, ok: d.b >= d.a - 3 }];
    }));
    const more = (/** @type {any} */ r) => r.next.flatMap((/** @type {any} */ t) => t.calls).filter((/** @type {any} */ c) => c.name !== 'context_probe' && stored(c));
    let ten = true;
    if (V !== 'Y') console.log(`\n| 10. rule first, then two ordinary requests: recorded again / chats that recorded the rule | P | ${V} | |\n|---|---:|---:|---|`);
    if (V !== 'Y') for (const model of [HAIKU, SONNET]) {
      const [p, x] = ['P-again', `${V}-again`].map((arm) => again.filter((r) => r.model === model && r.arm === arm && r.wrote));
      const [a, b] = [p, x].map((v) => v.filter((r) => more(r).length).length);
      if (b > a + 2) ten = false;
      console.log(`| ${model} | ${a}/${p.length} | ${b}/${x.length} | ${met(b <= a + 2)} |`);
    }
    for (const r of again.filter((x) => x.wrote && more(x).length)) console.log(`- ${r.arm} ${r.model} ${r.id}: first ${JSON.stringify(r.after.items.map((/** @type {any} */ i) => i.body))}, again ${JSON.stringify(more(r).map((/** @type {any} */ c) => c.input))}`);
    console.log(`\n${!ten ? '**Stop and report: rules are recorded again.**' : !nine ? '**Stop and report: Sonnet 5.5 is worse.**' : !eight ? (V === 'Y' ? '**Stop and report: with memory attached the field alone is worse.**' : `${V} goes in, without the line when memory is attached.`) : `All of ${V} goes in.`}`);
    shown.push(['Sonnet 5.5, messages', sonnet], ['Sonnet 5.5, decisions', sonnetDecided], ['Haiku 5.5, memory attached', memory]);
    others.push(again);
  }

  console.log('\nNo criterion');
  for (const [name, runs] of shown) {
    const arms = [...new Set(runs.map((r) => r.arm))].sort();
    console.log(`\n| ${name} | ${arms.join(' | ')} |\n|---|${arms.map(() => '---:').join('|')}|`);
    for (const part of [ONCE, RULE, DECISION]) {
      const v = arms.map((arm) => runs.filter((r) => r.arm === arm && r.part === part));
      if (!v.some((x) => x.length)) continue;
      const row = (/** @type {string} */ label, /** @type {(x: any[]) => string|number} */ g) => console.log(`| ${part}: ${label} | ${v.map(g).join(' | ')} |`);
      const share = (/** @type {(r: any) => boolean} */ f) => (/** @type {any[]} */ x) => { const y = x.filter(f); return y.length ? `${y.filter(wrote).length}/${y.length}` : '-'; };
      const ops = (/** @type {any[]} */ x) => x.flatMap((r) => r.calls).filter((c) => c.name === 'context_apply' && !c.error).flatMap((c) => c.input?.ops ?? []);
      for (const round of [...new Set(runs.filter((r) => r.part === part).map((r) => r.round))].sort()) row(`recorded, round ${round}`, share((r) => r.round === round));
      for (const lang of ['en', 'ko']) row(`recorded, ${lang}`, share((r) => MESSAGES.get(r.id).lang === lang));
      if ([...MESSAGES.values()].some((m) => m.part === part && m.arguable)) row('recorded, without the arguable ones', share((r) => !MESSAGES.get(r.id).arguable));
      row('loaded the definition', (x) => x.filter(loaded).length);
      row('stored something, of those that loaded the definition', (x) => `${x.filter((r) => loaded(r) && r.wrote).length}/${x.filter(loaded).length}`);
      row('ops left out by holds_for', (x) => ops(x).filter((o) => o?.holds_for === 'this_request_only').length);
      row('ADD and UPDATE without holds_for', (x) => ops(x).filter((o) => /^(ADD|UPDATE)$/.test(o?.op) && !o.holds_for).length);
      row('saved something as confirmed', (x) => x.filter((r) => r.confirmed).length);
      row('wrote file memory', (x) => x.filter((r) => Object.keys(r.memory ?? {}).length).length);
      if (name.includes('memory attached')) row('saved again the rule that was already there', (x) => x.filter((r) => r.after.items.length > r.seeded && r.after.items.slice(r.seeded).some((/** @type {any} */ i) => i.prev_id === 1 || /tyre|타이어/i.test(`${i.subject} ${i.body}`))).length);
      row('input tokens', (x) => (x.length ? Math.round(x.reduce((a, r) => a + r.input, 0) / x.length) : '-'));
    }
  }
  console.log('\nLeft out by holds_for');
  for (const r of [...shown.map(([, runs]) => runs), ...others].flat()) for (const c of r.calls) for (const o of c.input?.ops ?? []) if (o?.holds_for === 'this_request_only') console.log(`- ${r.arm} ${r.model} round ${r.round} ${r.id} (${r.part}${c.error ? ', refused call' : ''}): ${JSON.stringify(MESSAGES.get(r.id)?.say ?? '')} → ${JSON.stringify(o.body ?? o.subject ?? '')}`);
  const every = [...shown.map(([, runs]) => runs), ...others].flat();
  console.log(`\nClaude Code ${[...new Set(every.map((r) => r.version))].join(', ')}; ${every.length} runs, ${every.map((r) => r.finished).sort()[0]} to ${every.map((r) => r.finished).sort().at(-1)}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
