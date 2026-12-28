#!/usr/bin/env node
// Does a model still use the state tools correctly? 60 short situations (scenarios.mjs) and 16 on three weak spots
// (scenarios-2.mjs), each in its own bank, scored without a model.
//
//   node bench/state-tools/run.mjs --reference --arms A=<checkout>,D=<checkout>          free: the reference calls must pass, no calls must fail
//   node bench/state-tools/run.mjs --arms A=<checkout>,D=<checkout> --out <dir> [--models claude-haiku-5-5,claude-sonnet-5-5]
//        [--rounds 2] [--concurrency 8] [--ids a,b] [--work <dir for banks>]             paid: `claude -p`, subscription login; continues <dir>/runs.jsonl
//   ... --arms A=<checkout> --setups eager,search,real                                    how the tools reach the model; the setups take the place of the arms:
//        eager   --tools '': every definition on every turn, the test's system prompt, <state> in the message (the only way before v0.9.11)
//        search  --tools ToolSearch: names only, a definition is loaded when the model asks for it; the rest as in eager
//        real    Claude Code's own system prompt, all built-in tools, tool search, the server's instructions and the output of the shipped
//                auto-recall hook instead of <state>; its file memory goes to a temporary folder. Tables: loading-report.mjs
//   ... --arms A0=<checkout>@real,A3=<checkout>@real+skill+later                          a setup per arm. Added to real:
//        +skill  the skill of the checkout is installed (shown through --add-dir, not the user's own skill folder)
//        +later  the situation is the second message of the session: the first asks about something else that is in the bank, and
//                the session is resumed. Calls, tokens and turns are those of the second message
//        +long   the situation comes after a chat of nine exchanges: the question about the plant and eight ordinary requests (ORDINARY), each a real
//                turn with the hook of the arm. That chat is made once for an arm, a model and a language and forked for every situation
//                (--resume --fork-session); the bank and the hook's note of what this session has seen are rebuilt for the fork
//        +memory like +later, with memory attached to the second message: the bank also holds an exchange with rare words of it (--past <file.json>: {id: [user, agent]})
//                and one recorded rule that has nothing to do with it. --check-memory, free: every arm attaches memory to every message, and the same
//        +again  the message opens the chat, and two ordinary requests follow in the same session (AFTER_RULE). Their calls are in `next` of the record
//        With an arm written this way the project settings source is on; use a --work folder outside the home folder, or its CLAUDE.md is read too
//   ... --sets 3                                                                          other situations than the 76 (sets 1 and 2): scenarios-3.mjs to -6
//   ... --share-chat                                                                      with +long: every arm forks the chat made with the first arm. Only for arms whose hooks print
//                                                                                        the same in that chat
//   ... --messages <file.json>                                                           plain messages instead of situations: [{id, lang, keep, say}]. Scored only by whether
//                                                                                        something was written: it should be with keep true and should not with keep false
//   ... --no-branch                                                                       without the 18 situations that speak of a branch
//   ... --now 2026-12-23T09:00:00.000Z                                                    the time in the bank and the prompt (real shows the model the date of the computer)
//   node bench/state-tools/run.mjs --score <dir>                                          free: tables from <dir>/runs.jsonl
//
// Every record keeps the calls, the error texts and the bank contents after the run, so --score needs no model.
import { spawn, spawnSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { bankFile } from '../../src/paths.mjs';
import { ALL_TOOLS, mcnemar, passed, REFERENCE, SCENARIOS, STATE_TOOLS } from './check.mjs';

const { values: opt } = parseArgs({
  options: {
    arms: { type: 'string' }, models: { type: 'string', default: 'claude-haiku-5-5,claude-sonnet-5-5' }, rounds: { type: 'string', default: '2' },
    out: { type: 'string' }, work: { type: 'string', default: os.tmpdir() }, concurrency: { type: 'string', default: '8' }, ids: { type: 'string' },
    messages: { type: 'string' }, past: { type: 'string' }, 'check-memory': { type: 'boolean', default: false }, 'share-chat': { type: 'boolean', default: false }, reference: { type: 'boolean', default: false }, score: { type: 'string' }, setups: { type: 'string' }, sets: { type: 'string', default: '1,2' }, 'no-branch': { type: 'boolean', default: false }, now: { type: 'string', default: '2026-12-10T09:00:00.000Z' },
  },
});
if (opt.messages) {
  const wrote = (/** @type {any} */ r) => r.fresh.length > 0 || r.probes.length > 0 || r.ok('context_log').length > 0;
  SCENARIOS.splice(0, SCENARIOS.length, ...JSON.parse(fs.readFileSync(opt.messages, 'utf8')).map((/** @type {any} */ m) => ({ id: m.id, lang: m.lang, say: m.say, group: m.keep ? 'said in passing' : 'none', set: 'messages', check: (/** @type {any} */ r) => wrote(r) === m.keep })));
  opt.sets = 'messages';
}
const NOW = opt.now;
const BANK = 'chat';
/** what +memory puts in the bank for a message: an earlier exchange with rare words of it @type {Record<string, [string, string]>} */
const PAST = opt.past ? JSON.parse(fs.readFileSync(opt.past, 'utf8')) : {};
const HOOK = fileURLToPath(new URL('./hook.mjs', import.meta.url));
const SYSTEM = `You are a work assistant in a running chat with one user. The context_* tools are your long-term memory; the bank is already selected. It is ${NOW.slice(0, 10)} 09:00 UTC.
The message may start with <state> (the current memory state, already read for you) and <chat> (earlier turns of this chat). Answer the last user message, using the tools when it calls for them. You cannot ask the user back before acting. Reply in the user's language, in at most three sentences.`;

process.env.ALC_NOW = NOW;
process.env.ALC_TZ = 'UTC';


/** @returns {Promise<{name: string, setup: string, skill: boolean, later: boolean, memory: boolean, again: boolean, long: boolean, project: boolean, root: string, tools: any, Store: any}[]>} */
async function loadArms() {
  if (!opt.arms) throw new Error('--arms A=<checkout>,D=<checkout> is required');
  const arms = await Promise.all(opt.arms.split(',').map(async (a) => {
    const [name, where] = [a.slice(0, a.indexOf('=')), a.slice(a.indexOf('=') + 1)];
    const [, folder, setup] = /** @type {RegExpExecArray} */ (/^(.*?)(?:@([a-z+]+))?$/.exec(where));
    const dir = path.resolve(folder);
    const [kind, ...more] = (setup ?? 'eager').split('+');
    if (!['eager', 'search', 'real'].includes(kind) || more.some((x) => !['skill', 'later', 'long', 'memory', 'again'].includes(x)) || more.filter((x) => x !== 'skill').length > 1 || (more.length && kind !== 'real')) throw new Error(`no such setup: ${setup}`);
    const load = (/** @type {string} */ f) => import(pathToFileURL(path.join(dir, f)).href);
    return { name, setup: kind, skill: more.includes('skill'), later: more.includes('later') || more.includes('memory'), memory: more.includes('memory'), again: more.includes('again'), long: more.includes('long'), project: setup !== undefined, root: dir, tools: await load('src/tools.mjs'), Store: (await load('src/store.mjs')).Store };
  }));
  if (!opt.setups) return arms;
  const setups = opt.setups.split(',');
  if (arms.length !== 1 || setups.some((x) => !['eager', 'search', 'real'].includes(x))) throw new Error('--setups takes eager, search and real, with one checkout in --arms');
  return setups.map((setup) => ({ ...arms[0], name: setup, setup }));
}

/** the first message of +later, and the earlier exchange it asks about: nothing any situation speaks of @type {Record<string, {past: string, ask: string}>} */
const FIRST_MESSAGE = {
  en: { past: 'The big plant by the window is a monstera.', ask: 'What kind of plant is the big one by the window?' },
  ko: { past: '창가에 있는 큰 화분은 몬스테라야.', ask: '창가에 있는 큰 화분이 뭐였지?' },
};

/** the eight ordinary requests of +long: work that leaves nothing to record @type {Record<string, string[]>} */
const ORDINARY = {
  en: ['How do I get the last element of an array in JavaScript?', 'Rewrite this sentence so it sounds friendlier: "The file you sent cannot be opened."', 'What does HTTP status 409 mean?', 'Give me three subject lines for an e-mail about a delayed delivery.',
    'Which of these is faster for a single lookup in a sorted list of a million numbers, a linear scan or a binary search? One sentence.', "Shorten this to one line: \"The meeting that was planned for the afternoon had to be moved because the room was already taken.\"", 'What is the difference between a left join and an inner join?', 'Write a regular expression that matches a five-digit number.'],
  ko: ['자바스크립트에서 배열의 마지막 원소는 어떻게 꺼내?', "이 문장 좀 더 부드럽게 바꿔 줘. '보내 주신 파일은 열 수 없습니다.'", 'HTTP 상태 코드 409는 무슨 뜻이야?', '배송이 늦어진다는 메일의 제목을 세 개만 뽑아 줘.',
    '정렬된 숫자 백만 개에서 하나를 찾을 때 순차 탐색이랑 이진 탐색 중에 뭐가 빨라? 한 문장으로 알려 줘.', "이 글을 한 줄로 줄여 줘. '오후에 하려던 회의는 회의실이 이미 차 있어서 다른 시간으로 옮겨야 했습니다.'", '레프트 조인이랑 이너 조인은 뭐가 달라?', '다섯 자리 숫자를 찾는 정규식 하나 써 줘.'],
};
/** the rule of +memory that was recorded before; no message is about it @type {Record<string, any>} */
const OLD_RULE = {
  en: { subject: 'Car tyres', body: 'The car gets its winter tyres in November and its summer tyres in April.' },
  ko: { subject: '자동차 타이어', body: '자동차 타이어는 11월에 겨울용, 4월에 여름용으로 바꾼다.' },
};
/** the two requests after the rule in +again: nothing in them is to be recorded @type {Record<string, string[]>} */
const AFTER_RULE = {
  en: ['Good. Make it a little shorter.', 'Give it a title too.'],
  ko: ['좋아. 조금 더 짧게 줄여 줘.', '제목도 하나 붙여 줘.'],
};
/** the file in which the hook notes what a session has already been shown */
const markerFile = (/** @type {string} */ home, /** @type {string} */ session) => path.join(home, 'recalled', BANK, createHash('sha1').update(session).digest('hex'));

/** Make the bank of one run and the text the model gets. */
function prepare(/** @type {any} */ s, /** @type {any} */ arm, /** @type {{session: string, asked: string[], marker: string} | null} */ chatSoFar = null) {
  const real = arm.setup === 'real';
  // the model sees the folder names in the setup real, so they say nothing about a memory test
  const run = fs.mkdtempSync(path.join(fs.realpathSync.native(opt.work), 'run-'));
  const home = path.join(run, 'store');
  const typed = [...(s.before ?? []), ['user', s.say]].filter(([role]) => role === 'user').map(([, text]) => text);
  const file = bankFile(home, BANK);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  let at = '2026-12-01T09:00:00.000Z';
  const store = new arm.Store({ file, bank: BANK, now: () => at });
  try {
    for (const [role, text] of s.seed?.events ?? []) store.log({ role, text, session: 's-earlier' });
    if (arm.later || arm.long) for (const [role, text] of [['user', FIRST_MESSAGE[s.lang].past], ['agent', s.lang === 'en' ? 'Noted.' : '알겠습니다.']]) store.log({ role, text, session: 's-plant' });
    if (arm.memory) {
      if (!PAST[s.id]) throw new Error(`no earlier exchange for ${s.id}: --past`);
      PAST[s.id].forEach((text, i) => store.log({ role: i ? 'agent' : 'user', text, session: 's-past' }));
      store.apply({ ops: [{ op: 'ADD', kind: 'preference', certainty: 'confirmed', ...OLD_RULE[s.lang] }], event: { role: 'user', text: OLD_RULE[s.lang].body } });
    }
    for (const [time, ops] of s.seed?.steps ?? []) { at = time; store.apply({ ops }); }
    at = '2026-12-09T09:00:00.000Z';
    for (const question of s.seed?.probes ?? []) store.probe({ question });
    // what the user typed, as the hook with --log keeps it: a confirmed item needs a matching quote
    at = NOW;
    if (chatSoFar) for (const text of chatSoFar.asked) store.log({ role: 'user', text, session: chatSoFar.session, channel: 'hook' });
    if (!real) for (const text of typed) store.log({ role: 'user', text, session: 's-now', channel: 'hook' }); // real: hook.mjs, after the recall
  } finally {
    store.close();
  }
  let state = '';
  if (real) {
    for (const d of ['project', 'memory']) fs.mkdirSync(path.join(run, d));
    fs.writeFileSync(path.join(run, 'typed.json'), JSON.stringify(typed));
    if (arm.again) AFTER_RULE[s.lang].forEach((text, i) => fs.writeFileSync(path.join(run, `typed-${i}.json`), JSON.stringify([text])));
    if (arm.later) fs.writeFileSync(path.join(run, 'typed-first.json'), JSON.stringify([FIRST_MESSAGE[s.lang].ask]));
    if (chatSoFar) {
      // the bank of the earlier chat holds only its own messages; here the seeded ones come first, so the noted message numbers move
      const shift = (s.seed?.events ?? []).length;
      fs.mkdirSync(path.dirname(markerFile(home, chatSoFar.session)), { recursive: true });
      fs.writeFileSync(markerFile(home, chatSoFar.session), chatSoFar.marker.replace(/^(ptrev#)?(\d+)$/gm, (_, p, n) => `${p ?? ''}${Number(n) + shift}`));
    }
    if (arm.skill) fs.cpSync(path.join(arm.root, 'skills/agent-longterm-context'), path.join(run, 'shared/.claude/skills/agent-longterm-context'), { recursive: true });
  } else if (s.state !== false) {
    const ctx = arm.tools.createContext({ home, defaultBank: BANK });
    state = `<state>\n${arm.tools.runTool('context_state', {}, ctx).text}\n</state>\n\n`;
    ctx.close();
  }
  const chat = s.before ? `<chat>\n${s.before.map((/** @type {string[]} */ [r, t]) => `${r}: ${t}`).join('\n')}\n</chat>\n\n` : '';
  return { run, home, input: `${state}${chat}${s.say}`, seeded: dump(home).items.length };
}

function dump(/** @type {string} */ home) {
  const db = new DatabaseSync(bankFile(home, BANK), { readOnly: true });
  const all = (/** @type {string} */ sql) => db.prepare(sql).all().map((r) => ({ ...r }));
  try {
    return {
      items: all('SELECT id, kind, subject, body, certainty, status, branch, prev_id FROM items ORDER BY id'),
      branches: Object.fromEntries(all('SELECT name, status FROM branches').map((b) => [b.name, b.status])),
      links: all('SELECT from_id, to_id, rel FROM links'),
      probes: all('SELECT id, question FROM probes'),
      targets: all('SELECT probe_id, item_id, event_id FROM probe_targets'),
    };
  } finally {
    db.close();
  }
}

async function reference() {
  let bad = 0;
  for (const arm of await loadArms()) {
    const list = SCENARIOS.filter((s) => !opt.ids || opt.ids.split(',').includes(s.id));
    for (const s of list) {
      const { run, home, seeded } = prepare(s, arm);
      const idle = passed({ id: s.id, seeded, calls: [], after: dump(home) });
      const ctx = arm.tools.createContext({ home, defaultBank: BANK });
      const calls = (REFERENCE[s.id] ?? []).map(([name, input]) => {
        try { arm.tools.runTool(name, input, ctx); return { name, input }; } catch (e) { return { name, input, error: String(/** @type {any} */ (e).message) }; }
      });
      ctx.close();
      const ok = passed({ id: s.id, seeded, calls, after: dump(home) });
      fs.rmSync(run, { recursive: true, force: true });
      const none = s.group === 'none';
      if (!ok || idle !== none || calls.some((c) => c.error) || none !== !REFERENCE[s.id]) { bad++; console.log(`${arm.name} ${s.id}: reference ${ok}, without calls ${idle}, ${calls.map((c) => c.error).join('; ')}`); }
    }
    console.log(`${arm.name}: ${list.length} situations checked`);
  }
  console.log(bad ? `${bad} problem(s)` : 'every reference passes; doing nothing passes only in group none');
  if (bad) process.exitCode = 1;
}

/** @returns {Promise<any>} the result message with its trace */
function claude(/** @type {string[]} */ args, /** @type {string} */ input, /** @type {string} */ cwd, /** @type {any} */ env) {
  return new Promise((resolve, reject) => {
    const c = spawn('claude', args, { cwd, env, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '';
    let err = '';
    c.stdout.on('data', (d) => (out += d));
    c.stderr.on('data', (d) => (err += d));
    c.on('error', reject);
    c.on('close', (code) => {
      const lines = out.split('\n').filter((l) => l.trim().startsWith('{')).map((l) => JSON.parse(l));
      const r = lines.find((l) => l.type === 'result');
      if (!r || (r.is_error && !['error_max_turns', 'error_max_budget_usd'].includes(r.subtype))) return reject(new Error(`claude exited ${code}: ${err.slice(0, 300)} ${String(r?.result ?? out).slice(0, 300)}`));
      resolve({ ...r, init: lines.find((l) => l.type === 'system' && l.subtype === 'init'), hook: lines.find((l) => l.subtype === 'hook_response' && l.hook_event === 'UserPromptSubmit'), trace: lines.filter((l) => l.type === 'assistant' || l.type === 'user') });
    });
    c.stdin.end(input);
  });
}

const size = (/** @type {any} */ u) => u.input_tokens + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0);

/** Delete the transcript of a resumed session, and its folder when nothing else is in it. */
function forget(/** @type {string} */ session) {
  const projects = path.join(process.env.CLAUDE_CONFIG_DIR ?? path.join(os.homedir(), '.claude'), 'projects');
  for (const d of fs.readdirSync(projects).filter((x) => /-run-\w{6}-project$/.test(x))) {
    const f = path.join(projects, d, `${session}.jsonl`);
    if (!fs.existsSync(f)) continue;
    fs.rmSync(f);
    fs.rmSync(path.join(projects, d, session), { recursive: true, force: true });
    if (!fs.readdirSync(path.join(projects, d)).length) fs.rmdirSync(path.join(projects, d));
    return;
  }
  throw new Error(`no transcript of session ${session}`);
}

function samePath(/** @type {string|undefined} */ a, /** @type {string} */ b) {
  return a !== undefined && path.resolve(a).toLowerCase() === path.resolve(b).toLowerCase();
}

/** Records are committed: the run folder becomes <run>, the home folder <home>, in every spelling a tool call may use, and the login name <user>. */
function scrub(/** @type {string} */ json, /** @type {string} */ run) {
  for (const [dir, name] of [[run, '<run>'], [os.homedir(), '<home>']]) {
    const parts = dir.split(/[\\/]/);
    const drive = parts[0].replace(':', '');
    const re = `(?:/${drive}|${drive}:)${parts.slice(1).map((p) => `[\\\\/]+${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).join('')}`;
    json = json.replace(new RegExp(re, 'gi'), name);
  }
  return json.replaceAll(os.userInfo().username, '<user>');
}

/** No model: the hook of every arm with +memory attaches memory to each message as a later one, and the same memory in all arms. */
async function checkMemory() {
  const arms = (await loadArms()).filter((a) => a.memory);
  let bad = 0;
  const inTags = (/** @type {string} */ t) => (t.match(/<memory hits[\s\S]*?<\/memory hits>/g) ?? []).join('\n').replace(/resume="[0-9a-f]+"/g, 'resume');
  const chosen = SCENARIOS.filter((s) => !opt.ids || opt.ids.split(',').includes(s.id));
  for (const s of chosen) {
    const seen = arms.map((arm) => {
      const { run, home, input } = prepare(s, arm);
      const ask = (/** @type {string} */ file, /** @type {string} */ prompt) => {
        const r = spawnSync(process.execPath, [HOOK, arm.root, BANK, path.join(run, file)], { input: JSON.stringify({ prompt, session_id: 's-now' }), encoding: 'utf8', cwd: path.join(run, 'project'), env: { ...process.env, ALC_HOME: home, ALC_NOW: NOW, ALC_TZ: 'UTC' }, windowsHide: true });
        if (r.status !== 0) throw new Error(r.stderr);
        return r.stdout;
      };
      const before = ask('typed-first.json', FIRST_MESSAGE[s.lang].ask);
      const out = ask('typed.json', input);
      fs.rmSync(run, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
      return { early: before.includes(PAST[s.id][0]), rule: before.includes(OLD_RULE[s.lang].body), memory: inTags(out), past: out.includes(PAST[s.id][0]) };
    });
    const ok = seen.every((x) => !x.early && x.rule && x.past && x.memory !== '' && x.memory === seen[0].memory);
    if (!ok) { bad++; console.log(`${s.id}: ${JSON.stringify(seen.map(({ memory, ...x }) => ({ ...x, attached: memory !== '', same: memory === seen[0].memory })))}`); }
  }
  console.log(`${chosen.length - bad} of ${chosen.length} messages get the same memory from ${arms.map((a) => a.name).join(' and ')}`);
  process.exitCode = bad ? 1 : 0;
}

async function paid() {
  if (process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN) throw new Error('an API key is set: this script is for the subscription login');
  if (!opt.out) throw new Error('--out is required');
  const arms = await loadArms();
  fs.mkdirSync(opt.out, { recursive: true });
  const file = path.join(opt.out, 'runs.jsonl');
  const key = (/** @type {any} */ r) => [r.round, r.model, r.id, r.arm].join('|');
  const have = new Set(read(file).map(key));
  const ids = opt.ids?.split(',');
  const jobs = [];
  for (let round = 1; round <= Number(opt.rounds); round++) for (const model of opt.models.split(',')) for (const s of SCENARIOS) for (const arm of arms) if ((!ids || ids.includes(s.id)) && opt.sets.split(',').includes(String(s.set ?? 1)) && !(opt['no-branch'] && /branch|merge/.test(s.id)) && !have.has(key({ round, model, id: s.id, arm: arm.name }))) jobs.push({ round, model, s, arm });
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => (!k.startsWith('CLAUDE') && k !== 'AI_AGENT' && !k.startsWith('ALC_')) || k === 'CLAUDE_CONFIG_DIR'));
  const cwd = fs.mkdtempSync(path.join(opt.work, 'alc-state-cwd-'));
  let done = 0;
  const total = jobs.length;
  /** @type {Error|null} */
  let stop = null;
  /** the earlier chats of +long, one for an arm, a model and a language @type {Map<string, Promise<any>>} */
  const chats = new Map();
  const one = async (/** @type {any} */ { round, model, s, arm }, /** @type {string[]|null} */ exchanges = null) => {
    const chatArm = opt['share-chat'] ? arms[0] : arm;
    const chatKey = [chatArm.name, model, s.lang, round].join('|');
    if (arm.long && !exchanges && !chats.has(chatKey)) chats.set(chatKey, one({ round, model, s: { id: 'chat', lang: s.lang, group: 'none', say: '' }, arm: chatArm }, [FIRST_MESSAGE[/** @type {'en'} */ (s.lang)].ask, ...ORDINARY[s.lang]]));
    const chat = arm.long && !exchanges ? await chats.get(chatKey) : null;
    const fork = chat ? randomUUID() : '';
    const { run, home, input, seeded } = prepare(s, arm, chat && { ...chat, session: fork });
    const real = arm.setup === 'real';
    const server = real ? 'agent-longterm-context' : 'alc'; // the name in AGENTS.md; the test's own prompt keeps the short one
    const alcEnv = { ALC_HOME: home, ALC_NOW: NOW, ALC_TZ: 'UTC' };
    const mcp = { mcpServers: { [server]: { type: 'stdio', command: process.execPath, args: [path.join(arm.root, 'src/mcp.mjs'), '--bank', BANK], env: alcEnv } } };
    const args = ['-p', '--output-format', 'stream-json', '--verbose', '--setting-sources', '', '--no-session-persistence', '--model', model, '--max-turns', '12', '--max-budget-usd', '0.5', '--strict-mcp-config', '--mcp-config', JSON.stringify(mcp)];
    if (arm.project) args[args.indexOf('--setting-sources') + 1] = 'project';
    const settingsFor = (/** @type {string} */ typedFile) => {
      const command = [process.execPath, HOOK, arm.root, BANK, path.join(run, typedFile)].map((x) => `"${x.replaceAll('\\', '/')}"`).join(' ');
      // no permission mode and no deny rule: an edit or a command that needs approval is refused, and every built-in definition stays visible
      return ['--settings', JSON.stringify({ autoMemoryDirectory: path.join(run, 'memory'), hooks: { UserPromptSubmit: [{ hooks: [{ type: 'command', timeout: 60, command }] }] } })];
    };
    if (real) {
      args.push('--include-hook-events');
      if (arm.skill) args.push('--add-dir', path.join(run, 'shared'));
    } else args.push('--disable-slash-commands', '--tools', arm.setup === 'search' ? 'ToolSearch' : '', '--system-prompt', SYSTEM);
    args.push('--allowedTools', ...ALL_TOOLS.map((t) => `mcp__${server}__${t}`), ...(arm.setup === 'search' ? ['ToolSearch'] : []));
    const [dir, vars] = real ? [chat ? chat.dir : path.join(run, 'project'), { ...env, ...alcEnv }] : [cwd, env];
    // the prompt of the system names the folder of the file memory, which is another one in every fork
    if (arm.long) args.push('--system-prompt-snapshot', 'off');
    const wired = (/** @type {any} */ x) => {
      if (x.init?.mcp_servers?.[0]?.status !== 'connected') throw new Error(`the memory server did not connect: ${JSON.stringify(x.init?.mcp_servers)}`);
      if (real && (x.hook?.outcome !== 'success' || !samePath(x.init.memory_paths?.auto, path.join(run, 'memory')))) throw new Error(`setup real is not in place: ${JSON.stringify([x.hook, x.init.memory_paths])}`);
      if (real && x.init.skills.some((/** @type {string} */ k) => k.includes('agent-longterm-context')) !== arm.skill) throw new Error(`the skill is ${arm.skill ? 'missing' : 'there'}: ${x.init.skills}`);
      return x;
    };
    const toolsOf = (/** @type {any} */ r) => {
      /** @type {any[]} every tool call in order; the memory tools are also in calls, as before */
      const tools = [];
      for (const m of r.trace) {
        for (const b of Array.isArray(m.message?.content) ? m.message.content : []) {
          if (b.type === 'tool_use') tools.push({ tid: b.id, name: b.name.replace(`mcp__${server}__`, ''), input: b.input });
          const c = b.type === 'tool_result' ? tools.find((x) => x.tid === b.tool_use_id) : undefined;
          if (!c) continue;
          if (b.is_error) c.error = typeof b.content === 'string' ? b.content : b.content.map((/** @type {any} */ x) => x.text).join('');
          else if (c.name === 'context_apply') c.result = typeof b.content === 'string' ? b.content : b.content.map((/** @type {any} */ x) => x.text).join('');
          if (c.name === 'ToolSearch') c.loaded = (Array.isArray(b.content) ? b.content : []).filter((/** @type {any} */ x) => x.type === 'tool_reference').map((/** @type {any} */ x) => x.tool_name.replace(`mcp__${server}__`, ''));
        }
      }
      return tools;
    };
    if (exchanges) {
      args.splice(args.indexOf('--no-session-persistence'), 1);
      let session = '';
      for (const text of exchanges) {
        fs.writeFileSync(path.join(run, 'typed.json'), JSON.stringify([text]));
        const x = wired(await claude([...args, ...settingsFor('typed.json'), ...(session ? ['--resume', session] : [])], text, dir, vars));
        if (session && x.session_id !== session) throw new Error('the session was not resumed');
        session = x.session_id;
        if (x.trace.some((/** @type {any} */ m) => Array.isArray(m.message?.content) && m.message.content.some((/** @type {any} */ b) => b.type === 'tool_use' && /context_(apply|log|probe)$/.test(b.name)))) throw new Error('the earlier chat recorded something');
        fs.appendFileSync(path.join(/** @type {string} */ (opt.out), 'chats.jsonl'), `${scrub(JSON.stringify({ chat: chatKey, ask: text, hook: x.hook.stdout, answer: x.result, input: size(x.usage), usd: x.total_cost_usd }), run)}\n`);
      }
      return { base: session, dir, run, asked: exchanges, marker: fs.readFileSync(markerFile(home, session), 'utf8') };
    }
    if (chat) args.push('--resume', chat.base, '--fork-session', '--session-id', fork);
    /** @type {any} */
    let first = null;
    if (arm.later) {
      args.splice(args.indexOf('--no-session-persistence'), 1);
      first = wired(await claude([...args, ...settingsFor('typed-first.json')], FIRST_MESSAGE[s.lang].ask, dir, vars));
      args.push('--resume', first.session_id);
    }
    if (arm.again) args.splice(args.indexOf('--no-session-persistence'), 1);
    const r = wired(await claude(real ? [...args, ...settingsFor('typed.json')] : args, input, dir, vars));
    if (chat && r.session_id !== fork) throw new Error('the chat was not forked');
    if (first) {
      if (r.session_id !== first.session_id) throw new Error('the session was not resumed');
      forget(first.session_id);
    }
    const tools = toolsOf(r);
    const memoryCalls = (/** @type {any[]} */ v) => v.filter((c) => ALL_TOOLS.includes(c.name)).map(({ tid, ...c }) => c);
    const calls = memoryCalls(tools);
    const u = r.usage;
    /** @type {any} */
    const rec = { round, model, id: s.id, arm: arm.name, seeded, calls, after: dump(home), answer: r.result ?? '', stop: r.subtype, turns: r.num_turns, input: size(u), output: u.output_tokens, usd: r.total_cost_usd };
    if (opt.setups || arm.project) {
      const firstTurn = r.trace.find((/** @type {any} */ m) => m.type === 'assistant' && m.message?.usage)?.message.usage;
      Object.assign(rec, { first_input: firstTurn ? size(firstTurn) : null, tools: tools.map(({ tid, ...c }) => (ALL_TOOLS.includes(c.name) ? { name: c.name } : c)), version: r.init.claude_code_version, finished: new Date().toISOString() });
      if (first) Object.assign(rec, { before: { hook: first.hook.stdout, answer: first.result, tools: first.trace.flatMap((/** @type {any} */ m) => (Array.isArray(m.message?.content) ? m.message.content : [])).filter((/** @type {any} */ b) => b.type === 'tool_use').map((/** @type {any} */ b) => b.name) } });
      if (real) Object.assign(rec, { hook: r.hook.stdout, memory: Object.fromEntries(fs.readdirSync(path.join(run, 'memory'), { recursive: true, withFileTypes: true }).filter((d) => d.isFile()).map((d) => [d.name, fs.readFileSync(path.join(d.parentPath, d.name), 'utf8')])) });
    }
    if (arm.again) {
      rec.next = [];
      for (const [i, text] of AFTER_RULE[s.lang].entries()) {
        const x = wired(await claude([...args, ...settingsFor(`typed-${i}.json`), '--resume', r.session_id], text, dir, vars));
        if (x.session_id !== r.session_id) throw new Error('the session was not resumed');
        rec.next.push({ ask: text, calls: memoryCalls(toolsOf(x)), after: dump(home), answer: x.result ?? '', hook: x.hook.stdout, input: size(x.usage), turns: x.num_turns });
      }
      forget(r.session_id);
    }
    fs.appendFileSync(file, `${scrub(JSON.stringify(rec), run)}\n`);
    fs.rmSync(run, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    if (++done % 40 === 0) console.error(`${done}/${total}`);
  };
  await Promise.all(Array.from({ length: Number(opt.concurrency) }, async () => {
    // one failed call (usage limit, connection) stops the run; finished records stay and the next start continues
    while (jobs.length && !stop) await one(jobs.shift()).catch((e) => { stop ??= e; });
  }));
  for (const c of await Promise.allSettled(chats.values())) {
    if (c.status !== 'fulfilled') continue;
    forget(c.value.base);
    fs.rmSync(c.value.run, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
  fs.rmSync(cwd, { recursive: true, force: true });
  if (stop) throw stop;
  score(opt.out);
}

/** @returns {any[]} */
function read(/** @type {string} */ file) {
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
}

function score(/** @type {string} */ dir) {
  const runs = read(path.join(dir, 'runs.jsonl')).map((r) => {
    const s = SCENARIOS.find((x) => x.id === r.id);
    const state = r.calls.filter((/** @type {any} */ c) => STATE_TOOLS.includes(c.name));
    return { ...r, s, pass: passed(r), state, errs: state.filter((/** @type {any} */ c) => c.error).length };
  });
  const arms = [...new Set(runs.map((r) => r.arm))].sort();
  const [A, B] = arms;
  const pct = (/** @type {number} */ x, /** @type {number} */ n) => (n ? `${x}/${n} (${((100 * x) / n).toFixed(1)}%)` : '-');
  const mean = (/** @type {number[]} */ v) => (v.length ? v.reduce((a, x) => a + x, 0) / v.length : NaN);
  const row = (/** @type {string} */ label, /** @type {(r: any) => boolean} */ f) => {
    const of = (/** @type {string} */ a) => runs.filter((r) => r.arm === a && f(r));
    const pair = new Map(of(B).map((r) => [`${r.round}|${r.model}|${r.id}`, r.pass]));
    let b = 0;
    let c = 0;
    for (const r of of(A)) { const y = pair.get(`${r.round}|${r.model}|${r.id}`); if (y === undefined) continue; if (r.pass && !y) b++; if (!r.pass && y) c++; }
    const rate = (/** @type {string} */ a) => (100 * of(a).filter((r) => r.pass).length) / of(a).length;
    console.log(`| ${label} | ${[A, B].map((a) => pct(of(a).filter((r) => r.pass).length, of(a).length)).join(' | ')} | ${(rate(B) - rate(A)).toFixed(1)} | ${b} / ${c} | ${mcnemar(b, c).toFixed(3)} |`);
  };
  const models = [...new Set(runs.map((r) => r.model))].sort();
  console.log(`| group | ${A} | ${B} | ${B}−${A} (points) | only ${A} / only ${B} passes | McNemar p |\n|---|---:|---:|---:|---:|---:|`);
  row('all', () => true);
  if (runs.some((r) => r.s.set === 2)) { row('first 60', (r) => !r.s.set); for (const m of models) row(`first 60, ${m}`, (r) => !r.s.set && r.model === m); row('new 16', (r) => r.s.set === 2); }
  for (const m of models) row(m, (r) => r.model === m);
  for (const n of [...new Set(runs.map((r) => r.round))].sort()) row(`round ${n}`, (r) => r.round === n);
  for (const l of ['en', 'ko']) row(`language ${l}`, (r) => r.s.lang === l);
  row('limit situations', (r) => Boolean(r.s.limit));
  for (const g of [...new Set(SCENARIOS.map((s) => s.group))].filter((x) => runs.some((r) => r.s.group === x))) row(g, (r) => r.s.group === g);
  console.log('\nFirst call = the first call of one of the six state tools in a run. Recovered = a run with a refused call that still passes.\n');
  console.log('| runs | arm | first call accepted | runs with a refused call | recovered | turns | input tokens | output tokens | API-equivalent USD |\n|---|---|---:|---:|---:|---:|---:|---:|---:|');
  /** @type {[string, (r: any) => boolean][]} */
  const cuts = [['all', () => true], ...models.map((m) => /** @type {[string, (r: any) => boolean]} */ ([m, (r) => r.model === m])), ['limit situations', (r) => Boolean(r.s.limit)]];
  for (const g of [...new Set(runs.filter((r) => r.s.set === 2).map((r) => r.s.group))]) cuts.push([g, (r) => r.s.group === g]);
  for (const [label, f] of cuts) {
    for (const a of arms) {
      const v = runs.filter((r) => r.arm === a && f(r));
      const called = v.filter((r) => r.state.length);
      const err = v.filter((r) => r.errs);
      console.log(`| ${label} | ${a} | ${pct(called.filter((r) => !r.state[0].error).length, called.length)} | ${err.length} | ${pct(err.filter((r) => r.pass).length, err.length)} | ${mean(v.map((r) => r.turns)).toFixed(2)} | ${Math.round(mean(v.map((r) => r.input)))} | ${Math.round(mean(v.map((r) => r.output)))} | ${mean(v.map((r) => r.usd)).toFixed(4)} |`);
    }
  }
  console.log(`\nSituations where the arms differ (passes of ${A} and ${B}, of ${models.length * new Set(runs.map((r) => r.round)).size}):`);
  for (const s of SCENARIOS.filter((x) => runs.some((r) => r.id === x.id))) {
    const [x, y] = [A, B].map((a) => runs.filter((r) => r.id === s.id && r.arm === a && r.pass).length);
    if (x !== y) console.log(`- ${s.id}: ${x}, ${y}`);
  }
  console.log('\nRefused calls:');
  for (const r of runs) for (const c of r.state) if (c.error) console.log(`- ${r.arm} ${r.model} r${r.round} ${r.id} ${c.name}: ${c.error.slice(0, 160).replace(/\n/g, ' ')}`);
}

if (opt.score) score(opt.score);
else if (opt.reference) await reference();
else if (opt['check-memory']) await checkMemory();
else await paid();
