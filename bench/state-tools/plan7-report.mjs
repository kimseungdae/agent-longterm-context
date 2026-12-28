#!/usr/bin/env node
// The criteria of results/state-tools-default/plan-7.md. No model. Prints nothing but a count while runs of the stage are missing.
//
//   node bench/state-tools/plan7-report.mjs --messages <file.json> --said <dir> --set6 <dir>                                                      stage 1
//   node bench/state-tools/plan7-report.mjs --messages <file.json> --said <dir> --set6 <dir> --sonnet <dir> --memory <dir> --again <dir>        stages 1 and 2
//
// Arms: P (v0.9.13) and L. -later: second message of a chat, -memory: second message with memory attached, -again: the rule opens the chat and two ordinary requests follow.
// The first message is not run: L leaves it as it is in P.
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { passed, SCENARIOS } from './check.mjs';
import { signFlip } from './plan6-report.mjs';

const stored = (/** @type {any} */ c) => ['context_apply', 'context_log', 'context_probe'].includes(c.name) && !c.error;

/** P against L over the same situations; one situation is one unit, its rounds are summed. @param {any[]} runs @param {string} suffix @param {boolean} keep @param {(r: any) => boolean} yes */
export function compare(runs, suffix, keep, yes) {
  const [a, b] = [`P${suffix}`, `L${suffix}`];
  /** @type {Map<string, number[]>} */
  const by = new Map();
  let n = 0;
  for (const r of runs) {
    if (r.keep !== keep || (r.arm !== a && r.arm !== b)) continue;
    const x = by.get(r.id) ?? [0, 0];
    if (r.arm === a) n++;
    if (yes(r)) x[r.arm === a ? 0 : 1]++;
    by.set(r.id, x);
  }
  const all = [...by.values()];
  const sum = (/** @type {number} */ k) => all.reduce((s, x) => s + x[k], 0);
  return { n, a: sum(0), b: sum(1), less: all.filter((x) => x[1] < x[0]).length, more: all.filter((x) => x[1] > x[0]).length, p: signFlip(all.map((x) => x[1] - x[0])) };
}

function main() {
  const { values: opt } = parseArgs({ options: { messages: { type: 'string' }, said: { type: 'string' }, set6: { type: 'string' }, sonnet: { type: 'string' }, memory: { type: 'string' }, again: { type: 'string' } } });
  if (!opt.messages || !opt.said || !opt.set6 || new Set([!opt.sonnet, !opt.memory, !opt.again]).size > 1) throw new Error('--messages, --said and --set6 are required; --sonnet, --memory and --again go together');
  const HAIKU = 'claude-haiku-5-5';
  const SONNET = 'claude-sonnet-5-5';
  /** @type {Map<string, any>} */
  const MESSAGES = new Map(JSON.parse(fs.readFileSync(opt.messages, 'utf8')).map((/** @type {any} */ m) => [m.id, m]));
  const read = (/** @type {string} */ dir) => (fs.existsSync(path.join(dir, 'runs.jsonl')) ? fs.readFileSync(path.join(dir, 'runs.jsonl'), 'utf8').split('\n').filter(Boolean) : []).map((l) => {
    const r = JSON.parse(l);
    return { ...r, wrote: r.calls.some(stored), confirmed: r.after.items.slice(r.seeded).some((/** @type {any} */ i) => i.certainty === 'confirmed') };
  });
  const said = (/** @type {string} */ dir) => read(dir).map((r) => ({ ...r, keep: MESSAGES.get(r.id).keep }));
  const oneoff = [...MESSAGES.values()].filter((m) => !m.keep).length;
  let complete = oneoff === 72 && MESSAGES.size === 144;
  if (!complete) console.log(`messages: ${oneoff} for one task and ${MESSAGES.size - oneoff} rules, needed 72 and 72`);
  const check = (/** @type {string} */ name, /** @type {any[]} */ runs, /** @type {string[]} */ arms, /** @type {number} */ each, /** @type {string} */ model) => {
    const keys = new Set(runs.map((r) => `${r.round}|${r.id}|${r.arm}`));
    const need = arms.length * each;
    if (keys.size === need && runs.length === need && runs.every((r) => r.model === model) && arms.every((a) => runs.filter((r) => r.arm === a).length === each)) return;
    complete = false;
    console.log(`not complete: ${name} ${runs.length} of ${need}`);
  };
  const LATER = ['P-later', 'L-later'];
  const haiku = said(opt.said);
  const six = read(opt.set6).map((r) => { const s = SCENARIOS.find((x) => x.id === r.id); if (!s) throw new Error(`not in check.mjs: ${r.id}`); return { ...r, keep: s.group !== 'none', pass: passed(r) }; });
  check('messages, Haiku 5.5', haiku, LATER, 288, HAIKU);
  check('set 6, Haiku 5.5', six, LATER, 72, HAIKU);
  const sonnet = opt.sonnet ? said(opt.sonnet) : [];
  const memory = opt.memory ? said(opt.memory) : [];
  const again = opt.again ? read(opt.again) : [];
  if (opt.sonnet) {
    check('messages, Sonnet 5.5', sonnet, LATER, 144, SONNET);
    check('messages with memory, Haiku 5.5', memory, ['P-memory', 'L-memory'], 144, HAIKU);
    for (const model of [HAIKU, SONNET]) check(`rule first, ${model}`, again.filter((r) => r.model === model), ['P-again', 'L-again'], 24, model);
  }
  if (!complete) process.exit(1);

  const wrote = (/** @type {any} */ r) => r.wrote;
  const pass = (/** @type {any} */ r) => r.pass;
  const met = (/** @type {boolean} */ ok) => (ok ? 'met' : '**NOT MET**');
  const table = (/** @type {string} */ title, /** @type {[string, any, string][]} */ rows) => {
    console.log(`\n## ${title}\n\n| | P | L | L less often | L more often | p | |\n|---|---:|---:|---:|---:|---:|---|`);
    for (const [label, x, verdict] of rows) console.log(`| ${label} | ${x.a}/${x.n} | ${x.b}/${x.n} | ${x.less} | ${x.more} | ${x.p.toPrecision(2)} | ${verdict} |`);
  };

  const c3a = compare(haiku, '-later', true, wrote);
  const c3b = compare(haiku, '-later', false, wrote);
  const c4a = compare(six, '-later', false, wrote);
  const c4b = compare(six, '-later', true, pass);
  const ok = [c3a.b >= c3a.a + 15 && c3a.p < 0.05, c3b.b <= c3b.a + 2, c4a.b <= c4a.a + 1, c4b.b >= c4b.a - 2];
  table('Stage 1, Haiku 5.5, later message', [
    ['1. rules: recorded', c3a, met(ok[0])],
    ['2. one task only: recorded', c3b, met(ok[1])],
    ['3. set 6, must not be recorded: recorded', c4a, met(ok[2])],
    ['4. set 6, must be recorded: passes', c4b, met(ok[3])],
  ]);
  const goes = ok.every(Boolean);
  console.log(`\nAfter stage 1: ${goes ? '**L** goes on to stage 2.' : '**nothing goes in. Stage 2 is not run.**'}`);

  if (goes && opt.sonnet) {
    const m1 = compare(memory, '-memory', false, wrote);
    const m2 = compare(memory, '-memory', true, wrote);
    const s1 = compare(sonnet, '-later', false, wrote);
    const s2 = compare(sonnet, '-later', true, wrote);
    const five = m1.b <= 3 && m2.b > m2.a;
    const six5 = s1.b <= s1.a + 1 && s2.b >= s2.a - 3;
    table('Stage 2', [
      ['5. Haiku 5.5, memory attached, one task only: recorded', m1, met(m1.b <= 3)],
      ['5. Haiku 5.5, memory attached, rules: recorded', m2, met(m2.b > m2.a)],
      ['6. Sonnet 5.5, one task only: recorded', s1, met(s1.b <= s1.a + 1)],
      ['6. Sonnet 5.5, rules: recorded', s2, met(s2.b >= s2.a - 3)],
    ]);
    const more = (/** @type {any} */ r) => r.next.flatMap((/** @type {any} */ t) => t.calls).filter((/** @type {any} */ c) => c.name !== 'context_probe' && stored(c));
    let seventh = true;
    console.log('\n| 7. rule first, then two ordinary requests: recorded again / chats that recorded the rule | P | L | |\n|---|---:|---:|---|');
    for (const model of [HAIKU, SONNET]) {
      const [p, l] = ['P-again', 'L-again'].map((arm) => again.filter((r) => r.model === model && r.arm === arm && r.wrote));
      const [a, b] = [p, l].map((v) => v.filter((r) => more(r).length).length);
      if (b > a + 2) seventh = false;
      console.log(`| ${model} | ${a}/${p.length} | ${b}/${l.length} | ${met(b <= a + 2)} |`);
    }
    for (const r of again.filter((x) => x.wrote && more(x).length)) console.log(`- ${r.arm} ${r.model} ${r.id}: first ${JSON.stringify(r.after.items.map((/** @type {any} */ i) => i.body))}, again ${JSON.stringify(more(r).map((/** @type {any} */ c) => c.input))}`);
    console.log(`\n${!seventh ? '**Stop and report: rules are recorded again.**' : !six5 ? '**Stop and report: Sonnet 5.5 is worse.**' : !five ? 'L goes in, without the line when memory is attached.' : 'All of L goes in.'}`);
  }

  console.log('\nNo criterion. Messages only');
  for (const [name, runs] of /** @type {[string, any[]][]} */ ([['Haiku 5.5', haiku], ['Sonnet 5.5', sonnet], ['Haiku 5.5, memory attached', memory]])) {
    if (!runs.length) continue;
    const arms = [...new Set(runs.map((r) => r.arm))].sort();
    console.log(`\n| ${name} | ${arms.join(' | ')} |\n|---|${arms.map(() => '---:').join('|')}|`);
    for (const keep of [false, true]) {
      const v = arms.map((arm) => runs.filter((r) => r.arm === arm && r.keep === keep));
      const row = (/** @type {string} */ label, /** @type {(x: any[]) => string|number} */ g) => console.log(`| ${keep ? 'rules' : 'one task only'}: ${label} | ${v.map(g).join(' | ')} |`);
      const part = (/** @type {(r: any) => boolean} */ f) => (/** @type {any[]} */ x) => { const y = x.filter(f); return `${y.filter(wrote).length}/${y.length}`; };
      for (const round of [...new Set(runs.map((r) => r.round))].sort()) row(`recorded, round ${round}`, part((r) => r.round === round));
      for (const lang of ['en', 'ko']) row(`recorded, ${lang}`, part((r) => MESSAGES.get(r.id).lang === lang));
      if (!keep) row('recorded, without the arguable ones', part((r) => !MESSAGES.get(r.id).arguable));
      row('saved something as confirmed', (x) => x.filter((r) => r.confirmed).length);
      row('wrote file memory', (x) => x.filter((r) => Object.keys(r.memory ?? {}).length).length);
      if (runs === memory) row('saved again the rule that was already there', (x) => x.filter((r) => r.after.items.length > r.seeded && r.after.items.slice(r.seeded).some((/** @type {any} */ i) => i.prev_id === 1 || /tyre|타이어/i.test(`${i.subject} ${i.body}`))).length);
      row('input tokens', (x) => Math.round(x.reduce((a, r) => a + r.input, 0) / x.length));
    }
  }
  const every = [...haiku, ...six, ...sonnet, ...memory, ...again];
  console.log(`\nClaude Code ${[...new Set(every.map((r) => r.version))].join(', ')}; ${every.length} runs, ${every.map((r) => r.finished).sort()[0]} to ${every.map((r) => r.finished).sort().at(-1)}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
