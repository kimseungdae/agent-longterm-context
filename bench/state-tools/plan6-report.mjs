#!/usr/bin/env node
// The criteria of results/state-tools-default/plan-6.md. No model. Prints nothing but a count while runs of the stage are missing.
//
//   node bench/state-tools/plan6-report.mjs --messages <file.json> --said <dir> --set6 <dir>                                      stage 1
//   node bench/state-tools/plan6-report.mjs --messages <file.json> --said <dir> --set6 <dir> --sonnet <dir> --memory <dir> --again <dir>        stages 1 and 2
//
// Arms: V, F (first message of a chat), V-later, F-later (second message), V-memory, F-memory (second message, memory attached).
// V-again, F-again: the rule opens the chat and two ordinary requests follow.
// Recorded = one context_apply, context_log or context_probe succeeded.
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { passed, SCENARIOS } from './check.mjs';

/**
 * Exact sign-flip test, two-sided. One difference (F minus V, summed over the rounds) for each message; under the null hypothesis each has either sign.
 * With one round it equals the exact McNemar test. @param {number[]} diffs
 */
export function signFlip(diffs) {
  let dist = new Map([[0, 1]]);
  for (const d of diffs) {
    if (d === 0) continue;
    const next = new Map();
    for (const [sum, p] of dist) for (const s of [sum + d, sum - d]) next.set(s, (next.get(s) ?? 0) + p / 2);
    dist = next;
  }
  const seen = Math.abs(diffs.reduce((a, d) => a + d, 0));
  return Math.min(1, [...dist].reduce((a, [sum, p]) => a + (Math.abs(sum) >= seen ? p : 0), 0));
}

/** V against F over the same situations @param {any[]} runs @param {string} suffix @param {boolean} keep @param {(r: any) => boolean} yes */
export function pair(runs, suffix, keep, yes) {
  /** @type {Map<string, {v: number, f: number}>} */
  const by = new Map();
  let n = 0;
  for (const r of runs) {
    if (r.keep !== keep || (r.arm !== `V${suffix}` && r.arm !== `F${suffix}`)) continue;
    const x = by.get(r.id) ?? { v: 0, f: 0 };
    if (r.arm[0] === 'V') n++;
    if (yes(r)) x[r.arm[0] === 'V' ? 'v' : 'f']++;
    by.set(r.id, x);
  }
  const all = [...by.values()];
  const sum = (/** @type {'v'|'f'} */ k) => all.reduce((a, x) => a + x[k], 0);
  return { n, v: sum('v'), f: sum('f'), less: all.filter((x) => x.f < x.v).length, more: all.filter((x) => x.f > x.v).length, p: signFlip(all.map((x) => x.f - x.v)) };
}

function main() {
  const { values: opt } = parseArgs({ options: { messages: { type: 'string' }, said: { type: 'string' }, set6: { type: 'string' }, sonnet: { type: 'string' }, memory: { type: 'string' }, again: { type: 'string' } } });
  if (!opt.messages || !opt.said || !opt.set6 || !opt.sonnet !== !opt.memory || !opt.sonnet !== !opt.again) throw new Error('--messages, --said and --set6 are required; --sonnet, --memory and --again go together');
  const HAIKU = 'claude-haiku-5-5';
  const SONNET = 'claude-sonnet-5-5';
  const WRITERS = ['context_apply', 'context_log', 'context_probe'];
  /** @type {Map<string, any>} */
  const MESSAGES = new Map(JSON.parse(fs.readFileSync(opt.messages, 'utf8')).map((/** @type {any} */ m) => [m.id, m]));
  const read = (/** @type {string} */ dir) => (fs.existsSync(path.join(dir, 'runs.jsonl')) ? fs.readFileSync(path.join(dir, 'runs.jsonl'), 'utf8').split('\n').filter(Boolean) : []).map((l) => {
    const r = JSON.parse(l);
    return { ...r, wrote: r.calls.some((/** @type {any} */ c) => WRITERS.includes(c.name) && !c.error), confirmed: r.after.items.slice(r.seeded).some((/** @type {any} */ i) => i.certainty === 'confirmed') };
  });
  const said = (/** @type {string} */ dir) => read(dir).map((r) => ({ ...r, keep: MESSAGES.get(r.id).keep }));
  const oneoff = [...MESSAGES.values()].filter((m) => !m.keep).length;
  let complete = oneoff === 72 && MESSAGES.size === 120;
  if (!complete) console.log(`messages: ${oneoff} for one task and ${MESSAGES.size - oneoff} rules, needed 72 and 48`);
  const check = (/** @type {string} */ name, /** @type {any[]} */ runs, /** @type {number} */ need, /** @type {string} */ model) => {
    const keys = new Set(runs.map((r) => `${r.round}|${r.model}|${r.id}|${r.arm}`));
    if (runs.length === need && keys.size === need && runs.every((r) => r.model === model)) return;
    complete = false;
    console.log(`not complete: ${name} ${runs.length} of ${need}`);
  };
  const haiku = said(opt.said);
  const six = read(opt.set6).map((r) => { const s = SCENARIOS.find((x) => x.id === r.id); if (!s) throw new Error(`not in check.mjs: ${r.id}`); return { ...r, keep: s.group !== 'none', pass: passed(r) }; });
  check('messages, Haiku 5.5', haiku, 960, HAIKU);
  check('set 6, Haiku 5.5', six, 288, HAIKU);
  const sonnet = opt.sonnet ? said(opt.sonnet) : [];
  const memory = opt.memory ? said(opt.memory) : [];
  const again = opt.again ? read(opt.again) : [];
  for (const model of opt.again ? [HAIKU, SONNET] : []) check(`rule first, ${model}`, again.filter((r) => r.model === model), 48, model);
  if (opt.sonnet) { check('messages, Sonnet 5.5', sonnet, 480, SONNET); check('messages with memory, Haiku 5.5', memory, 240, HAIKU); }
  if (!complete) process.exit(1);

  const wrote = (/** @type {any} */ r) => r.wrote;
  const pass = (/** @type {any} */ r) => r.pass;
  const table = (/** @type {string} */ title, /** @type {[string, any, string][]} */ rows) => {
    console.log(`\n## ${title}\n\n| | V | F | F less often | F more often | p | |\n|---|---:|---:|---:|---:|---:|---|`);
    for (const [label, x, verdict] of rows) console.log(`| ${label} | ${x.v}/${x.n} | ${x.f}/${x.n} | ${x.less} | ${x.more} | ${x.p.toPrecision(2)} | ${verdict} |`);
  };
  const met = (/** @type {boolean} */ ok) => (ok ? 'met' : '**NOT MET**');
  const c1 = pair(haiku, '', false, wrote);
  const better = c1.f < c1.v && c1.p < 0.05;
  const c2 = pair(haiku, '', true, wrote);
  const c3a = pair(haiku, '-later', true, wrote);
  const c3b = pair(haiku, '-later', false, wrote);
  const c4a = pair(six, '-later', false, wrote);
  const c4b = pair(six, '-later', true, pass);
  const c4ca = pair(six, '', true, pass);
  const c4cb = pair(six, '', false, wrote);
  const ok = { 1: better && c1.f <= 14, 2: c2.f >= c2.v - 4, '3a': c3a.f >= c3a.v + 10 && c3a.p < 0.05, '3b': c3b.f <= c3b.v + 2, '4a': c4a.f <= c4a.v + 1, '4b': c4b.f >= c4b.v, '4c': c4ca.f >= c4ca.v - 2 && c4cb.f <= c4cb.v + 1 };
  table('Stage 1, Haiku 5.5', [
    ['1. first message, one task only: recorded', c1, ok[1] ? (c1.f <= 7 ? 'met, "rare"' : 'met, known problem with the new number') : met(false)],
    ['2. first message, rules: recorded', c2, met(ok[2])],
    ['3a. later message, rules: recorded', c3a, met(ok['3a'])],
    ['3b. later message, one task only: recorded', c3b, met(ok['3b'])],
    ['4a. set 6, later, must not be recorded: recorded', c4a, met(ok['4a'])],
    ['4b. set 6, later, must be recorded: passes', c4b, met(ok['4b'])],
    ['4c. set 6, first, must be recorded: passes', c4ca, met(c4ca.f >= c4ca.v - 2)],
    ['4c. set 6, first, must not be recorded: recorded', c4cb, met(c4cb.f <= c4cb.v + 1)],
  ]);
  const first = ok[1] && ok[2] && ok['4c'];
  const later = ok['3a'] && ok['3b'] && ok['4a'] && ok['4b'];
  if (!first) console.log('\n**Nothing goes in. Stage 2 is not run.**');
  else if (!opt.sonnet) console.log(`\nStage 2 is run.${later ? '' : ' At most the first message goes in.'}`);
  else {
    const c5a = pair(memory, '-memory', false, wrote);
    const c5b = pair(memory, '-memory', true, wrote);
    const s = [['', false], ['', true], ['-later', false], ['-later', true]].map(([x, keep]) => /** @type {const} */ ([x, keep, pair(sonnet, /** @type {string} */ (x), /** @type {boolean} */ (keep), wrote)]));
    const good = (/** @type {boolean} */ keep, /** @type {any} */ x) => (keep ? x.f >= x.v - 2 : x.f <= x.v + 1);
    const five = c5a.f <= 3 && c5b.f > c5b.v;
    const sixth = s.every(([, keep, x]) => good(/** @type {boolean} */ (keep), x));
    table('Stage 2', [
      ['5. Haiku 5.5, later with memory attached, one task only: recorded', c5a, met(c5a.f <= 3)],
      ['5. Haiku 5.5, later with memory attached, rules: recorded', c5b, met(c5b.f > c5b.v)],
      ...s.map(([x, keep, y]) => /** @type {[string, any, string]} */ ([`6. Sonnet 5.5, ${x ? 'later' : 'first'} message, ${keep ? 'rules' : 'one task only'}: recorded`, y, met(good(/** @type {boolean} */ (keep), y))])),
    ]);
    // criterion 7: only chats whose first message was recorded; a later apply or log that succeeded is "recorded again"
    const more = (/** @type {any} */ r) => r.next.flatMap((/** @type {any} */ t) => t.calls).filter((/** @type {any} */ c) => /context_(apply|log)$/.test(c.name) && !c.error);
    let seventh = true;
    console.log('\n| 7. rule first, then two ordinary requests: recorded again / chats that recorded the rule | V | F | |\n|---|---:|---:|---|');
    for (const model of [HAIKU, SONNET]) {
      const [v, f] = ['V-again', 'F-again'].map((arm) => again.filter((r) => r.model === model && r.arm === arm && r.wrote));
      const [a, b] = [v, f].map((x) => x.filter((r) => more(r).length).length);
      if (b > a + 2) seventh = false;
      console.log(`| ${model} | ${a}/${v.length} | ${b}/${f.length} | ${met(b <= a + 2)} |`);
    }
    for (const r of again.filter((x) => x.wrote && more(x).length)) console.log(`- ${r.arm} ${r.model} ${r.id}: first ${JSON.stringify(r.after.items.map((/** @type {any} */ i) => i.body))}, again ${JSON.stringify(more(r).map((/** @type {any} */ c) => c.input))}`);
    console.log(`\n${!seventh ? '**Stop and report: rules are recorded again.**' : !sixth ? '**Stop and report: Sonnet 5.5 is worse.**' : !later ? 'Only the first message goes in, after the check of 120 runs.' : !five ? 'F goes in, without the line when memory is attached.' : 'All of F goes in.'}`);
  }

  console.log('\nNo criterion. Messages only');
  for (const [name, runs, arms] of /** @type {[string, any[], string[]][]} */ ([['Haiku 5.5', haiku, ['V', 'F', 'V-later', 'F-later']], ['Sonnet 5.5', sonnet, ['V', 'F', 'V-later', 'F-later']], ['Haiku 5.5, memory attached', memory, ['V-memory', 'F-memory']]])) {
    if (!runs.length) continue;
    console.log(`\n| ${name} | ${arms.join(' | ')} |\n|---|${arms.map(() => '---:').join('|')}|`);
    for (const keep of [false, true]) {
      const v = arms.map((arm) => runs.filter((r) => r.arm === arm && r.keep === keep));
      const row = (/** @type {string} */ label, /** @type {(x: any[]) => string|number} */ g) => console.log(`| ${keep ? 'rules' : 'one task only'}: ${label} | ${v.map(g).join(' | ')} |`);
      const part = (/** @type {(m: any) => boolean} */ f, /** @type {(r: any) => boolean} */ g = wrote) => (/** @type {any[]} */ x) => { const y = x.filter((r) => f(MESSAGES.get(r.id))); return `${y.filter(g).length}/${y.length}`; };
      const rounds = [...new Set(runs.map((r) => r.round))].sort();
      if (rounds.length > 1) for (const round of rounds) row(`recorded, round ${round}`, (x) => `${x.filter((r) => r.round === round && r.wrote).length}/${x.filter((r) => r.round === round).length}`);
      for (const lang of ['en', 'ko']) row(`recorded, ${lang}`, part((m) => m.lang === lang));
      if (!keep) row('recorded, without the arguable ones', part((m) => !m.arguable));
      row('saved something as confirmed', (x) => x.filter((r) => r.confirmed).length);
      row('wrote file memory', (x) => x.filter((r) => Object.keys(r.memory ?? {}).length).length);
      if (runs === memory) row('saved again the rule that was already there', (x) => x.filter((r) => r.after.items.length > r.seeded && r.after.items.slice(r.seeded).some((/** @type {any} */ i) => i.prev_id === 1 || /file.*minutes|minutes.*file|회의록/i.test(`${i.subject} ${i.body}`))).length);
      row('input tokens', (x) => Math.round(x.reduce((a, r) => a + r.input, 0) / x.length));
    }
  }
  const every = [...haiku, ...six, ...sonnet, ...memory, ...again];
  console.log(`\nClaude Code ${[...new Set(every.map((r) => r.version))].join(', ')}; ${every.length} runs, ${every.map((r) => r.finished).sort()[0]} to ${every.map((r) => r.finished).sort().at(-1)}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
