#!/usr/bin/env node
// Does Codex record what plain messages say? The rules, decisions and one-task instructions of run.mjs --messages, in `codex exec`.
//
//   node bench/state-tools/codex-run.mjs --hooks                                              free: the hash of the hook, and the user's own hooks that are switched off
//   node bench/state-tools/codex-run.mjs --arms P=<checkout>,B=<checkout>+later --messages <file.json>[,<file.json>] --ids a,b --out <dir>
//        [--model gpt-6.3-astra] [--effort medium] [--concurrency 4] [--now <time>] [--work <dir>]     paid: subscription login; continues <dir>/runs.jsonl
//   ... --capture                                                                            free: no model. A local server takes the request instead of OpenAI, which gets
//                                                                                            nothing; <dir>/capture-<arm>.json is what the model would have been sent
//
// The configuration comes from the command line only (--ignore-user-config, as in bench/longmemeval/codex-cli.mjs); nothing in CODEX_HOME is changed or copied.
// The hook is the shipped `auto-recall --hook-json` (codex-hook.mjs), run by Codex itself. +later: the message is the second of a session (`codex exec resume`).
// Codex keeps a file for every session; the sessions made here are deleted by their id (`codex delete`).
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { bankFile } from '../../src/paths.mjs';
import { codexBinary } from '../longmemeval/codex-cli.mjs';

const { values: opt } = parseArgs({
  options: {
    arms: { type: 'string' }, messages: { type: 'string' }, ids: { type: 'string' }, out: { type: 'string' }, model: { type: 'string', default: 'gpt-6.3-astra' }, effort: { type: 'string', default: 'medium' },
    concurrency: { type: 'string', default: '4' }, now: { type: 'string', default: '2026-12-29T09:00:00.000Z' }, work: { type: 'string', default: os.tmpdir() }, hooks: { type: 'boolean', default: false }, capture: { type: 'boolean', default: false },
  },
});
const BANK = 'chat';
const SERVER = 'agent-longterm-context';
/** as in run.mjs @type {Record<string, {past: string, noted: string, ask: string}>} */
const FIRST = {
  en: { past: 'The big plant by the window is a monstera.', noted: 'Noted.', ask: 'What kind of plant is the big one by the window?' },
  ko: { past: '창가에 있는 큰 화분은 몬스테라야.', noted: '알겠습니다.', ask: '창가에 있는 큰 화분이 뭐였지?' },
};
const OFF = ['shell_tool', 'unified_exec', 'view_image', 'image_generation', 'apps', 'plugins', 'memories', 'multi_agent', 'multi_agent_v2', 'browser_use', 'computer_use', 'goals'];
const q = (/** @type {any} */ x) => JSON.stringify(x);
// `node`, not its full path: on Windows Codex gives the command to PowerShell, where a quoted path at the start is only a string
const HOOK = `node ${q(fileURLToPath(new URL('./codex-hook.mjs', import.meta.url)).replaceAll('\\', '/'))}`;
const hookFlag = `hooks.UserPromptSubmit=[{hooks=[{type="command",timeout=60,command='${HOOK}'}]}]`;

/** Ask Codex for the hooks it would run here. No model. @param {string[]} flags @returns {Promise<any[]>} */
function listHooks(flags) {
  return new Promise((resolve, reject) => {
    const c = spawn(codexBinary(), ['app-server', ...flags], { cwd: opt.work, windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] });
    const timer = setTimeout(() => { c.kill(); reject(new Error('codex app-server did not answer')); }, 60000);
    const send = (/** @type {any} */ o) => c.stdin.write(`${JSON.stringify(o)}\n`);
    let buffer = '';
    c.on('error', reject);
    c.stdout.setEncoding('utf8').on('data', (d) => {
      buffer += d;
      for (let i = buffer.indexOf('\n'); i >= 0; i = buffer.indexOf('\n')) {
        const m = JSON.parse(buffer.slice(0, i));
        buffer = buffer.slice(i + 1);
        if (m.id === 1) { send({ method: 'initialized' }); send({ id: 2, method: 'hooks/list', params: { cwds: [path.resolve(opt.work)] } }); }
        if (m.id === 2) { clearTimeout(timer); c.kill(); if (m.error) reject(new Error(q(m.error))); else resolve(m.result.data.flatMap((/** @type {any} */ x) => x.hooks)); }
      }
    });
    send({ id: 1, method: 'initialize', params: { clientInfo: { name: 'alc-bench', version: '0' }, capabilities: { experimentalApi: true } } });
  });
}

/** Only our hook is trusted; every other one is switched off for these runs, by flags. */
async function hookFlags() {
  const all = await listHooks(['-c', hookFlag]);
  const mine = all.filter((h) => h.source === 'sessionFlags');
  if (mine.length !== 1) throw new Error(`${mine.length} hooks from the command line`);
  const others = all.filter((h) => h !== mine[0]);
  const state = [`'${mine[0].key}'={trusted_hash=${q(mine[0].currentHash)}}`, ...others.map((h) => `'${h.key}'={enabled=false}`)];
  const flags = ['-c', hookFlag, '-c', `hooks.state={${state.join(',')}}`];
  const run = (await listHooks(flags)).filter((h) => h.enabled && h.trustStatus !== 'untrusted');
  if (run.length !== 1 || run[0].source !== 'sessionFlags') throw new Error(`these hooks would run: ${run.map((h) => `${h.source} ${h.eventName}`).join(', ')}`);
  return { flags, others: others.length, hash: mine[0].currentHash };
}

/** @param {string[]} args @param {string} input @param {any} env @param {string} cwd @returns {Promise<{events: any[], code: number|null, stderr: string}>} */
function codex(args, input, env, cwd) {
  return new Promise((resolve, reject) => {
    const c = spawn(codexBinary(), args, { cwd, env, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
    let [out, err] = ['', ''];
    c.stdout.setEncoding('utf8').on('data', (d) => { out += d; });
    c.stderr.setEncoding('utf8').on('data', (d) => { err = (err + d).slice(-4000); });
    c.on('error', reject);
    c.stdin.on('error', () => {});
    c.on('close', (code) => resolve({ events: out.split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l)), code, stderr: err }));
    c.stdin.end(input, 'utf8');
  });
}

/** The file Codex keeps of one session, by its id; no other file is opened. @param {string} id */
function rollout(id) {
  const root = path.join(process.env.CODEX_HOME ?? path.join(os.homedir(), '.codex'), 'sessions');
  const name = fs.readdirSync(root, { recursive: true }).map(String).find((f) => f.endsWith(`${id}.jsonl`));
  return name ? fs.readFileSync(path.join(root, name), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : null;
}

const scrub = (/** @type {string} */ json, /** @type {string} */ run) => {
  for (const [dir, name] of [[run, '<run>'], [os.homedir(), '<home>']]) json = json.replace(new RegExp(dir.split(/[\\/]/).map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[\\\\/]+'), 'gi'), name);
  return json.replaceAll(os.userInfo().username, '<user>');
};

async function main() {
  const hooks = await hookFlags();
  console.error(`hook ${hooks.hash}; ${hooks.others} other hooks are off`);
  if (opt.hooks) return;
  if (!opt.arms || !opt.messages || !opt.out) throw new Error('--arms, --messages and --out are required');
  if (process.env.OPENAI_API_KEY || process.env.CODEX_API_KEY) throw new Error('an API key is set: this script is for the subscription login');
  const arms = await Promise.all(opt.arms.split(',').map(async (a) => {
    const [, name, folder, later] = /** @type {RegExpExecArray} */ (/^([^=]+)=(.*?)(\+later)?$/.exec(a));
    const root = path.resolve(folder);
    return { name, root, later: Boolean(later), Store: (await import(pathToFileURL(path.join(root, 'src/store.mjs')).href)).Store };
  }));
  const ids = opt.ids?.split(',');
  const messages = opt.messages.split(',').flatMap((f) => JSON.parse(fs.readFileSync(f, 'utf8'))).filter((/** @type {any} */ m) => !ids || ids.includes(m.id));
  if (ids && messages.length !== ids.length) throw new Error(`${messages.length} of ${ids.length} messages found`);
  fs.mkdirSync(opt.out, { recursive: true });
  const file = path.join(opt.out, 'runs.jsonl');
  const have = new Set((fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean) : []).map((l) => { const r = JSON.parse(l); return `${r.id}|${r.arm}`; }));
  const version = spawnSync(codexBinary(), ['--version'], { encoding: 'utf8', windowsHide: true }).stdout.trim();
  /** @type {any[]} */
  let captured = [];
  const server = opt.capture ? http.createServer((req, res) => {
    let body = '';
    req.on('data', (d) => { body += d; }).on('end', () => { if (body.startsWith('{')) captured.push(JSON.parse(body)); res.writeHead(400, { 'content-type': 'application/json' }).end('{"error":{"message":"captured","type":"invalid_request_error"}}'); });
  }).listen(0, '127.0.0.1') : null;
  if (server) await new Promise((r) => server.once('listening', r));
  const provider = server ? ['-c', `model_providers.local={name="local",base_url="http://127.0.0.1:${/** @type {any} */ (server.address()).port}/v1",wire_api="responses",request_max_retries=0,stream_max_retries=0}`, '-c', 'model_provider="local"'] : [];

  const one = async (/** @type {any} */ m, /** @type {any} */ arm) => {
    const run = fs.mkdtempSync(path.join(fs.realpathSync.native(opt.work), 'run-'));
    const [home, dir] = [path.join(run, 'store'), path.join(run, 'project')];
    fs.mkdirSync(dir);
    const db = bankFile(home, BANK);
    fs.mkdirSync(path.dirname(db), { recursive: true });
    const store = new arm.Store({ file: db, bank: BANK, now: () => '2026-12-01T09:00:00.000Z' });
    if (arm.later) for (const [role, text] of [['user', FIRST[m.lang].past], ['agent', FIRST[m.lang].noted]]) store.log({ role, text, session: 's-plant' });
    store.close();
    const alc = { ALC_HOME: home, ALC_NOW: opt.now, ALC_TZ: 'UTC' };
    const flags = ['--ignore-user-config', '--ignore-rules', '--skip-git-repo-check', '--json', '--model', opt.model, '-c', `model_reasoning_effort=${q(opt.effort)}`, '-c', 'sandbox_mode="read-only"', '-c', 'approval_policy="never"',
      '-c', 'web_search="disabled"', '-c', 'project_doc_max_bytes=0', '-c', 'skills.include_instructions=false', '-c', 'include_apps_instructions=false', '--enable', 'skip_host_skill_discovery', ...OFF.flatMap((f) => ['--disable', f]),
      '-c', `mcp_servers.${SERVER}.command=${q(process.execPath)}`, '-c', `mcp_servers.${SERVER}.args=${q([path.join(arm.root, 'src/mcp.mjs'), '--bank', BANK])}`, ...Object.entries(alc).flatMap(([k, v]) => ['-c', `mcp_servers.${SERVER}.env.${k}=${q(v)}`]),
      '-c', `mcp_servers.${SERVER}.required=true`, '-c', `mcp_servers.${SERVER}.default_tools_approval_mode="approve"`, ...hooks.flags, ...provider];
    let session = '';
    const turn = async (/** @type {string} */ text, /** @type {number} */ n) => {
      const typed = path.join(run, `typed-${n}.json`);
      const out = path.join(run, `hook-${n}.json`);
      fs.writeFileSync(typed, JSON.stringify([text]));
      const env = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('CLAUDE') && !k.startsWith('ALC_') && k !== 'AI_AGENT')), ...alc, ALC_TEST_ROOT: arm.root, ALC_TEST_BANK: BANK, ALC_TEST_TYPED: typed, ALC_TEST_OUT: out };
      const r = await codex(session ? ['exec', 'resume', ...flags, session, '-'] : ['exec', '--no-subagents', ...flags, '-'], text, env, dir);
      const id = r.events.find((e) => e.type === 'thread.started')?.thread_id;
      if (session && id !== session) throw new Error('the session was not resumed');
      if (id && !session) fs.appendFileSync(path.join(/** @type {string} */ (opt.out), 'sessions.txt'), `${id}\n`); // so that a killed start leaves the ids to delete
      session = id ?? session;
      if (opt.capture) return r;
      const done = r.events.findLast((e) => e.type === 'turn.completed');
      if (r.code !== 0 || !done) throw new Error(`codex exited ${r.code}: ${q(r.events.filter((e) => e.type === 'turn.failed' || e.type === 'error')).slice(0, 600)} ${r.stderr.slice(-300)}`);
      if (!fs.existsSync(out)) throw new Error('the hook did not run');
      const items = r.events.filter((e) => e.type === 'item.completed').map((e) => e.item);
      return { items, usage: done.usage, hook: fs.readFileSync(out, 'utf8') };
    };
    try {
      const before = arm.later ? await turn(FIRST[m.lang].ask, 0) : null;
      const x = /** @type {any} */ (await turn(m.say, 1));
      if (opt.capture) { fs.writeFileSync(path.join(/** @type {string} */ (opt.out), `capture-${arm.name}.json`), scrub(JSON.stringify({ captured, events: x.events, stderr: x.stderr }, null, 1), run)); captured = []; return; }
      const calls = x.items.filter((/** @type {any} */ i) => i.type === 'mcp_tool_call').map((/** @type {any} */ i) => {
        const text = (i.result?.content ?? []).map((/** @type {any} */ c) => c.text ?? '').join('\n');
        const bad = i.status === 'failed' || i.error || i.result?.is_error || i.result?.isError || /^오류 \[/.test(text);
        return { name: i.tool, input: i.arguments, ...(bad ? { error: i.error?.message ?? text } : { result: text }) };
      });
      const d = new DatabaseSync(db, { readOnly: true });
      const after = d.prepare('SELECT id, kind, subject, body, certainty, status, prev_id FROM items ORDER BY id').all().map((r) => ({ ...r }));
      d.close();
      const kept = rollout(session);
      if (!kept) throw new Error('no file of the session');
      // the weekly share of the subscription. Beyond 100% Codex would use paid credits, so the queue stops well before
      const limits = kept.findLast((l) => l.payload?.type === 'token_count' && l.payload.rate_limits)?.payload.rate_limits;
      const used = Math.max(0, ...[limits?.primary, limits?.secondary].map((x) => x?.used_percent ?? 0));
      const rec = { id: m.id, arm: arm.name, model: opt.model, effort: opt.effort, version, stop: 'success', calls, after: { items: after }, banks: fs.readdirSync(path.join(home, 'banks')).filter((f) => f.endsWith('.db')), answer: x.items.findLast((/** @type {any} */ i) => i.type === 'agent_message')?.text ?? '',
        other: x.items.filter((/** @type {any} */ i) => !['mcp_tool_call', 'agent_message', 'reasoning'].includes(i.type)), usage: x.usage, hook: x.hook, before: before && { hook: /** @type {any} */ (before).hook, usage: /** @type {any} */ (before).usage, items: /** @type {any} */ (before).items }, used, rollout: kept, finished: new Date().toISOString() };
      fs.appendFileSync(file, `${scrub(JSON.stringify(rec), run)}\n`);
      if (used >= 90) throw new Error(`usage limit: ${used}% used`);
    } finally {
      if (session) await codex(['delete', '--force', session], '', process.env, opt.work);
      if (session && rollout(session)) console.error(`the file of session ${session} is still there`);
      fs.rmSync(run, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    }
  };
  const jobs = messages.flatMap((/** @type {any} */ m) => arms.map((arm) => ({ m, arm }))).filter(({ m, arm }) => !have.has(`${m.id}|${arm.name}`));
  /** @type {any} */
  let stop = null;
  let done = 0;
  const total = jobs.length;
  await Promise.all(Array.from({ length: opt.capture ? 1 : Number(opt.concurrency) }, async () => {
    // one failed call (usage limit, connection) stops the run; finished records stay and the next start continues
    while (jobs.length && !stop) { const j = /** @type {any} */ (jobs.shift()); await one(j.m, j.arm).then(() => { if (++done % 20 === 0) console.error(`${done}/${total}`); }, (e) => { stop ??= e; }); }
  }));
  server?.close();
  if (stop) throw stop;
}
await main();
