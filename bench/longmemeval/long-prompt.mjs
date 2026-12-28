#!/usr/bin/env node
// 긴 글을 붙여 넣은 질문에도 정답의 근거가 붙는지 센다. 모델을 쓰지 않는다.
//
//   node bench/longmemeval/long-prompt.mjs run --data longmemeval_s_cleaned.json --cache <뱅크 폴더> --out <파일.jsonl> \
//     --set dev|confirm --arms base=<v0.9.12 폴더>,new=. [--per 6] [--jobs 4] [--limit N]
//   node bench/longmemeval/long-prompt.mjs report --rows <파일.jsonl> [--base base] [--new new]
//   node bench/longmemeval/long-prompt.mjs same --data ... --cache ... --arms base=<폴더>,new=.     질문만 넣은 훅 출력이 두 판에서 같은지 본다
//   node bench/longmemeval/long-prompt.mjs latency --cache ... --arms base=<폴더>,new=. [--home <ALC_HOME> --bank <이름>] [--limit 60]
//                                                      훅 시간. 두 판을 번갈아 한 번에 하나씩 부른다. 뱅크를 주면 그 뱅크 하나에 묻는다
//   node bench/longmemeval/long-prompt.mjs same-locomo --data locomo10.json --cache <폴더> --arms ...
//
// 근거가 붙었다 = 그 질문의 근거 발화(has_answer)가 훅 출력에 모두 있다(hook-token-diet.mjs 의 hook.complete 와 같다). any 는 하나라도 있는 것.
// 질문 나누기: 질문 id 의 sha1 순서로 앞의 100개가 dev, 나머지 400개가 confirm. 답이 없는 질문(_abs)은 세지 않는다.
// 배정: 조합은 종류 5 × 위치 2 × 길이 3 = 30개. 질문마다 이어진 per 개를 (순번 × per) 번째부터 돌아가며 준다. 조합의 순서는 종류와 위치가 고르게 섞이게 정했다.
import { fork, spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { bankFile } from '../../src/paths.mjs';
import { Store } from '../../src/store.mjs';
import { estimateTokens } from '../../src/tokens.mjs';
import { elements, haystackRows, lmeDate } from './data.mjs';
import { KINDS, longPrompt } from './paste.mjs';

process.env.ALC_TZ = 'UTC';
const [cmd, ...rest] = process.argv.slice(2);
const { values: opt } = parseArgs({ args: rest, options: {
  data: { type: 'string' }, cache: { type: 'string' }, out: { type: 'string' }, set: { type: 'string', default: 'dev' }, arms: { type: 'string', default: '' },
  per: { type: 'string', default: '6' }, jobs: { type: 'string', default: '4' }, limit: { type: 'string' }, plain: { type: 'boolean', default: false }, home: { type: 'string' }, bank: { type: 'string', default: 'lme' }, rows: { type: 'string' }, base: { type: 'string', default: 'base' }, new: { type: 'string', default: 'new' },
} });
const LENGTHS = [1500, 6000, 15000];
const WHERE = /** @type {const} */ (['front', 'back']);
// i 번째 조합: 종류는 매번, 위치는 홀짝으로, 길이는 10개마다 어긋나게 바뀐다. 30개가 모두 한 번씩 나온다
const CELLS = Array.from({ length: 30 }, (_, i) => ({ kind: KINDS[i % 5], where: WHERE[i % 2], chars: LENGTHS[(i + Math.floor(i / 10)) % 3] }));
if (new Set(CELLS.map((c) => JSON.stringify(c))).size !== 30) throw new Error('조합이 겹침');
/** 판: 이름=폴더[;환경 변수=값] */
const ARMS = opt.arms.split(',').filter(Boolean).map((a) => {
  const [head, ...vars] = a.split(';');
  const at = head.indexOf('=');
  return { name: head.slice(0, at), root: path.resolve(head.slice(at + 1)), env: Object.fromEntries(vars.map((x) => [x.slice(0, x.indexOf('=')), x.slice(x.indexOf('=') + 1).replaceAll('+', ',')])) };
});
const sha = (/** @type {string} */ t) => crypto.createHash('sha1').update(t).digest('hex');

const WORKER = path.join(import.meta.dirname, 'hook-worker.mjs');
/** 훅을 한 번 실행하고 끝나는 프로세스로 돌린다(hook-worker.mjs 와 견주는 용도) */
function spawned(arm, m) {
  return new Promise((resolve) => {
    const p = spawn(process.execPath, ['--no-warnings', path.join(arm.root, 'bin/alc.mjs'), 'auto-recall', '--bank', m.bank, '--budget', '8000'], { cwd: os.tmpdir(), env: { ...envOf(arm), ALC_HOME: m.home, ALC_NOW: m.now }, windowsHide: true });
    let text = '';
    let err = '';
    p.stdout.setEncoding('utf8').on('data', (d) => { text += d; });
    p.stderr.setEncoding('utf8').on('data', (d) => { err += d; });
    p.on('close', (code) => resolve({ text, err, code }));
    p.stdin.end(JSON.stringify({ prompt: m.prompt }));
  });
}
function envOf(arm) {
  const env = { ...process.env, ALC_TZ: 'UTC', ALC_TELEMETRY: 'off', ...arm.env };
  delete env.ALC_AUTO_RECALL;
  delete env.ALC_RECALL_GATE;
  return env;
}
/** 일꾼 jobs 개가 할 일을 나누어 맡는다. 일꾼마다 판별 프로세스를 하나씩 두고 차례로 부르므로 동시에 도는 것은 jobs 개다 */
async function pool(items, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: Number(opt.jobs) }, async () => {
    const procs = new Map(ARMS.map((a) => [a.name, fork(WORKER, [a.root], { cwd: os.tmpdir(), env: envOf(a), execArgv: ['--no-warnings'], windowsHide: true })]));
    const call = (arm, m) => new Promise((resolve, reject) => {
      const p = procs.get(arm.name);
      p.once('message', resolve);
      p.once('error', reject);
      p.send(m);
    });
    while (i < items.length) { const k = i++; await fn(items[k], k, call); }
    for (const p of procs.values()) p.disconnect();
  }));
}

/** 질문 목록. 뱅크가 없으면 만든다(질문마다 하나) */
function questions() {
  // 자료(277MB)를 매번 읽지 않게 질문만 따로 적어 둔다
  const index = path.join(opt.cache, 'questions.json');
  if (fs.existsSync(index)) return JSON.parse(fs.readFileSync(index, 'utf8'));
  const list = [];
  for (const q of elements(opt.data)) {
    const home = path.join(opt.cache, q.question_id);
    const now = lmeDate(q.question_date);
    const evFile = path.join(home, 'evidence.json');
    if (!fs.existsSync(evFile)) {
      const store = new Store({ file: bankFile(home, 'lme'), bank: 'lme', now: () => now });
      const { rows, meta } = haystackRows(q);
      const ids = store.importEvents(rows);
      store.close();
      fs.writeFileSync(evFile, JSON.stringify(ids.filter((_, j) => meta[j].hasAnswer)));
    }
    list.push({ id: q.question_id, type: q.question_type, question: q.question, home, now, evidence: JSON.parse(fs.readFileSync(evFile, 'utf8')) });
  }
  fs.writeFileSync(index, JSON.stringify(list));
  return list;
}

async function run() {
  const all = questions().sort((a, b) => (sha(a.id) < sha(b.id) ? -1 : 1));
  const part = (opt.set === 'dev' ? all.slice(0, 100) : all.slice(100)).filter((q) => !q.id.endsWith('_abs') && q.evidence.length > 0).slice(0, opt.limit ? Number(opt.limit) : undefined);
  // --plain: 물음표가 없는 질문. 물음표에 기대는 규칙이 이 묶음에서만 좋아 보이지 않는지 본다
  if (opt.plain) for (const q of part) q.question = q.question.replace(/\?/g, '.');
  const per = Number(opt.per);
  const jobs = part.flatMap((q, n) => [{ q, cell: null }, ...Array.from({ length: per }, (_, k) => ({ q, k, cell: CELLS[(n * per + k + Math.floor((n * per) / 30)) % 30] }))]);
  const rows = new Array(jobs.length);
  await pool(jobs, async ({ q, k, cell }, j, call) => {
    const prompt = cell ? longPrompt({ question: q.question, set: /** @type {any} */ (opt.set), seed: q.id, ...cell }) : q.question;
    const row = { id: q.id, type: q.type, primary: k === 0, cell, promptChars: prompt.length, arms: {} };
    for (const a of ARMS) {
      const h = await call(a, { home: q.home, bank: 'lme', prompt, now: q.now });
      const seen = new Set([...h.text.matchAll(/^[▶-] ev#(\d+) /gm)].map((m) => Number(m[1])));
      const n = q.evidence.filter((e) => seen.has(e)).length;
      row.arms[a.name] = { complete: n === q.evidence.length, any: n > 0, code: h.code, cpu: h.cpu, chars: h.text.length, tokens: estimateTokens(h.text) };
    }
    rows[j] = row;
  });
  fs.writeFileSync(opt.out, rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
}

/** McNemar 정확 검정(양측) @param {number} b @param {number} c */
export function mcnemar(b, c) {
  const n = b + c;
  // 0.5^n 은 n 이 1,074를 넘으면 0이 되므로 로그로 더한다
  let log = -n * Math.LN2;
  let sum = 0;
  for (let i = 0; i <= Math.min(b, c); i++) {
    sum += Math.exp(log);
    log += Math.log(n - i) - Math.log(i + 1);
  }
  return Math.min(1, 2 * sum);
}

function report() {
  const rows = opt.rows.split(',').flatMap((f) => fs.readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l)));
  const names = Object.keys(rows[0].arms);
  const bare = new Map(rows.filter((r) => !r.cell).map((r) => [r.id, r]));
  const long = rows.filter((r) => r.cell);
  const ref = names.includes(opt.new) ? opt.new : names.at(-1);
  const pct = (/** @type {any[]} */ v, /** @type {(r: any) => boolean} */ f) => (v.length ? `${((100 * v.filter(f).length) / v.length).toFixed(1)}%` : '-');
  const line = (/** @type {string} */ label, /** @type {any[]} */ v) => console.log(`| ${label} | ${v.length} | ${names.map((n) => pct(v, (r) => r.arms[n].complete)).join(' | ')} | ${pct(v, (r) => bare.get(r.id).arms[ref].complete)} | ${names.map((n) => pct(v, (r) => r.arms[n].any)).join(' / ')} |`);
  console.log(`| 묶음 | 실행 | ${names.join(' | ')} | 질문만 | 하나라도: ${names.join(' / ')} |\n|---|---:|${names.map(() => '---:|').join('')}---:|---:|`);
  line('전체', long);
  for (const k of KINDS) for (const w of WHERE) line(`${k} ${w}`, long.filter((r) => r.cell.kind === k && r.cell.where === w));
  for (const c of LENGTHS) line(`${c}자`, long.filter((r) => r.cell.chars === c));
  if (rows.length > 1000) for (const k of KINDS) for (const w of WHERE) for (const c of LENGTHS) line(`${k} ${w} ${c}자`, long.filter((r) => r.cell.kind === k && r.cell.where === w && r.cell.chars === c));
  console.log(`\n평균 토큰: ${names.map((n) => `${n} ${Math.round(long.reduce((s, r) => s + r.arms[n].tokens, 0) / long.length)}`).join(', ')}. 질문만: ${Math.round([...bare.values()].reduce((s, r) => s + r.arms[ref].tokens, 0) / bare.size)}`);
  console.log(`오류로 끝난 실행: ${names.map((n) => `${n} ${rows.filter((r) => r.arms[n].code !== 0).length}`).join(', ')}. 9,500자를 넘은 출력: ${names.map((n) => `${n} ${rows.filter((r) => r.arms[n].chars > 9500).length}`).join(', ')}`);
  if (names.includes(opt.base) && names.includes(opt.new)) for (const [label, v] of [['질문마다 첫 조합 하나(독립)', long.filter((r) => r.primary)], ['모든 조합', long]]) {
    const b = v.filter((r) => r.arms[opt.new].complete && !r.arms[opt.base].complete).length;
    const c = v.filter((r) => !r.arms[opt.new].complete && r.arms[opt.base].complete).length;
    console.log(`${label} ${v.length}: ${opt.base} ${pct(v, (r) => r.arms[opt.base].complete)} → ${opt.new} ${pct(v, (r) => r.arms[opt.new].complete)}, 새로 붙음 ${b}, 없어짐 ${c}, McNemar 정확 검정 양측 p=${mcnemar(b, c).toExponential(2)}`);
  }
}

async function same(tasks) {
  let differ = 0;
  let bad = 0;
  await pool(tasks, async (t, _k, call) => {
    const m = { home: t.home, bank: t.bank, prompt: t.question, now: t.now };
    const a = await call(ARMS[0], m);
    const b = await call(ARMS[1], m);
    if (a.code || b.code) bad++;
    if (a.text !== b.text) { differ++; console.log(`다름: ${t.question.slice(0, 80)}`); }
  });
  console.log(`질문 ${tasks.length}개, 출력이 다른 것 ${differ}, 오류 ${bad}, 가장 긴 질문 ${Math.max(...tasks.map((t) => t.question.length))}자`);
}
function locomoTasks() {
  const tasks = [];
  for (const s of JSON.parse(fs.readFileSync(opt.data, 'utf8'))) {
    const c = s.conversation;
    const home = path.join(opt.cache, s.sample_id);
    const file = bankFile(home, 'locomo');
    const rows = [];
    let day = 0;
    for (const k of Object.keys(c).filter((x) => /^session_\d+$/.test(x))) {
      const ts = new Date(Date.UTC(2023, 0, 1 + day++, 9)).toISOString();
      for (const t of c[k]) rows.push({ ts, role: 'user', session: `locomo:${k}`, text: `${t.speaker}: ${t.text}${t.blip_caption ? ` [shares a photo: ${t.blip_caption}]` : ''}` });
    }
    if (!fs.existsSync(file)) {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      const store = new Store({ file, bank: 'locomo' });
      store.importEvents(rows);
      store.close();
    }
    for (const q of s.qa) tasks.push({ home, bank: 'locomo', question: q.question, now: new Date(Date.UTC(2023, 0, 2 + day, 9)).toISOString() });
  }
  return tasks;
}

/** 일꾼의 출력이 프로세스를 새로 시작한 훅과 같은지 표본으로 본다 */
async function checkWorker() {
  const tasks = questions().slice(0, Number(opt.limit ?? 20)).map((q, n) => ({ home: q.home, bank: 'lme', now: q.now, prompt: longPrompt({ question: q.question, set: 'dev', seed: q.id, ...CELLS[(n * 7) % 30] }) }));
  let differ = 0;
  await pool(tasks, async (m, _k, call) => { for (const a of ARMS) if ((await call(a, m)).text !== (await spawned(a, m)).text) differ++; });
  console.log(`표본 ${tasks.length}개 × 판 ${ARMS.length}: 출력이 다른 것 ${differ}`);
}

/** 훅 시간: 짧은 질문과 20,000자 질문. 프로세스 시작을 포함한 시간과, 떠 있는 프로세스 안에서 잰 시간을 함께 적는다 */
async function latency() {
  const qs = questions().slice(0, Number(opt.limit ?? 60));
  opt.jobs = '1';
  const at = (/** @type {number[]} */ v, /** @type {number} */ p) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.ceil(v.length * p) - 1)].toFixed(1);
  console.log(`| 질문 | 재는 방법 | ${ARMS.map((a) => `${a.name} p50 | ${a.name} p95`).join(' | ')} | 짝지은 차이의 중앙값 |\n|---|---|${'---:|'.repeat(2 * ARMS.length + 1)}`);
  for (const [label, make] of [['짧은 질문', (q) => q.question], ...KINDS.map((kind) => [`20,000자 (${kind})`, (q, i) => longPrompt({ question: q.question, kind, where: i % 2 ? 'front' : 'back', set: 'dev', chars: 20000, seed: q.id }).slice(i % 2 ? 0 : -20000)])]) {
    const wall = ARMS.map(() => []);
    const inside = ARMS.map(() => []);
    await pool(qs, async (q, i, call) => {
      const m = { home: opt.home ?? q.home, bank: opt.bank, now: q.now, prompt: make(q, i).slice(0, 20000) };
      if (opt.home) m.now = new Date().toISOString();
      if (i === 0) for (const a of ARMS) await call(a, m); // 처음 한 번은 모듈을 읽는 시간이라 버린다
      for (const k of i % 2 ? [1, 0] : [0, 1]) {
        let t = performance.now();
        inside[k].push((await call(ARMS[k], m)).ms);
        if (label !== '짧은 질문' && !label.includes('log')) continue;
        t = performance.now();
        await spawned(ARMS[k], m);
        wall[k].push(performance.now() - t);
      }
    });
    for (const [how, v] of [['새 프로세스', wall], ['떠 있는 프로세스', inside]]) {
      if (v[0].length === 0) continue;
      const diff = v[0].map((x, i) => v[1][i] - x);
      console.log(`| ${label} | ${how} | ${v.map((x) => `${at(x, 0.5)} | ${at(x, 0.95)}`).join(' | ')} | ${at(diff, 0.5)} |`);
    }
  }
}

if (cmd === 'run') await run();
else if (cmd === 'latency') await latency();
else if (cmd === 'check-worker') await checkWorker();
else if (cmd === 'report') report();
else if (cmd === 'same') await same(questions().map((q) => ({ ...q, bank: 'lme' })));
else if (cmd === 'same-locomo') await same(locomoTasks());
else throw new Error('run | report | same | same-locomo | check-worker | latency');
