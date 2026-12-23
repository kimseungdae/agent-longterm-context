#!/usr/bin/env node
// How many input tokens do the tool definitions cost on every turn? Paid (one short `claude -p` call per row; subscription login).
//
//   node bench/perf/tool-def-tokens.mjs [--root <checkout>] [--model claude-haiku-5-5] [--repeat 2] [--json out.json]
//
// A small stdio MCP server returns the tool definitions of <checkout> (default: this one) unchanged, but only the ones named
// for the row; the model is asked for one word and calls nothing. The first-turn input (uncached + cache read + cache write)
// minus the row without tools is what the definitions cost. No bank is opened.
//
//   node bench/perf/tool-def-tokens.mjs --loading --baseline <checkout> [--root <checkout>] [--model ...] [--repeat 2] [--json out.json]
//   node bench/perf/tool-def-tokens.mjs --codex --baseline <checkout> [--root <checkout>] --model <codex model> [--repeat 2] [--json out.json]
//
// --loading: when does Claude Code send the definitions? Input tokens of every turn, both checkouts, with Claude Code's own system prompt
// and tools (its default loads MCP definitions through ToolSearch), with ENABLE_TOOL_SEARCH=false, and with the benchmark's options.
// --codex: input tokens of one `codex exec` turn that calls nothing, without the server and with it, both checkouts.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const SELF = fileURLToPath(import.meta.url);
const { values: opt } = parseArgs({ options: { root: { type: 'string', default: path.resolve(path.dirname(SELF), '../..') }, model: { type: 'string', default: 'claude-haiku-5-5' }, repeat: { type: 'string', default: '1' }, json: { type: 'string' }, serve: { type: 'string' }, loading: { type: 'boolean', default: false }, codex: { type: 'boolean', default: false }, baseline: { type: 'string' } } });

if (opt.serve !== undefined) serve(opt.serve);
else if (opt.loading || opt.codex) await compare();
else await main();

/** @param {string} file JSON file with the tool list to return */
function serve(file) {
  const tools = JSON.parse(fs.readFileSync(file, 'utf8'));
  const send = (/** @type {object} */ m) => process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', ...m })}\n`);
  readline.createInterface({ input: process.stdin }).on('line', (line) => {
    const { id, method, params } = JSON.parse(line);
    if (id === undefined) return;
    if (method === 'initialize') send({ id, result: { protocolVersion: params.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: 'alc', version: '0' } } });
    else if (method === 'tools/list') send({ id, result: { tools } });
    else if (method === 'ping') send({ id, result: {} });
    else send({ id, error: { code: -32601, message: method } });
  });
}

async function main() {
  if (process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN) throw new Error('an API key is set: this script is for the subscription login');
  const { toolList } = await import(pathToFileURL(path.join(path.resolve(opt.root), 'src/tools.mjs')).href);
  /** @type {any[]} */
  const all = toolList();
  const names = all.map((t) => t.name);
  const read = ['context_recall', 'context_read'];
  const rows = [
    { label: 'none', use: [] },
    { label: 'all 8', use: names },
    { label: 'recall + read', use: read },
    { label: 'the other six', use: names.filter((n) => !read.includes(n)) },
    ...names.map((n) => ({ label: `all but ${n}`, use: names.filter((x) => x !== n) })),
  ];
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'alc-tooldef-'));
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('CLAUDE') || k === 'CLAUDE_CONFIG_DIR'));
  /** @param {string[]} use @returns {Promise<{input: number, usd: number}>} */
  const call = (use) => new Promise((resolve, reject) => {
    const file = path.join(dir, `${use.length}-${Math.random().toString(36).slice(2)}.json`);
    fs.writeFileSync(file, JSON.stringify(all.filter((t) => use.includes(t.name))));
    const mcp = { mcpServers: use.length ? { alc: { type: 'stdio', command: process.execPath, args: [SELF, '--serve', file] } } : {} };
    const args = ['-p', '--output-format', 'json', '--setting-sources', '', '--disable-slash-commands', '--no-session-persistence', '--tools', '', '--model', opt.model, '--max-turns', '1', '--system-prompt', 'Reply with one word.', '--strict-mcp-config', '--mcp-config', JSON.stringify(mcp)];
    const c = spawn('claude', args, { cwd: dir, env, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '';
    let err = '';
    c.stdout.on('data', (d) => (out += d));
    c.stderr.on('data', (d) => (err += d));
    c.on('error', reject);
    c.on('close', (code) => {
      if (code !== 0) return reject(new Error(`claude exited ${code}: ${err.slice(0, 300)} ${out.slice(0, 300)}`));
      const r = JSON.parse(out);
      const u = r.usage;
      resolve({ input: u.input_tokens + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0), usd: r.total_cost_usd });
    });
    c.stdin.end('Say OK.');
  });
  const out = [];
  for (let i = 0; i < Number(opt.repeat); i++) {
    // four at a time
    for (let j = 0; j < rows.length; j += 4) {
      const part = await Promise.all(rows.slice(j, j + 4).map((r) => call(r.use)));
      part.forEach((p, k) => { (out[j + k] ??= { label: rows[j + k].label, input: [] }).input.push(p.input); });
    }
  }
  fs.rmSync(dir, { recursive: true, force: true });
  const none = out[0].input[0];
  const full = out[1].input[0];
  console.log(`model ${opt.model}, ${opt.repeat} call(s) per row\n\n| tools sent | first-turn input tokens (each call) | definitions |\n|---|---:|---:|`);
  for (const r of out) console.log(`| ${r.label} | ${r.input.join(', ')} | ${r.label.startsWith('all but') ? `this tool: ${full - r.input[0]}` : r.input[0] - none} |`);
  if (opt.json) fs.writeFileSync(opt.json, `${JSON.stringify({ model: opt.model, rows: out }, null, 1)}\n`);
}

/** --loading and --codex: the same calls with the definitions of --baseline and of --root */
async function compare() {
  if (!opt.baseline) throw new Error('--baseline <checkout> is required');
  if (process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN) throw new Error('an API key is set: this script is for the subscription login');
  // one folder with a fixed name for every call: the default system prompt names the working directory
  const dir = path.join(os.tmpdir(), 'alc-tooldef-compare');
  fs.rmSync(dir, { recursive: true, force: true });
  const cwd = path.join(dir, 'cwd');
  fs.mkdirSync(cwd, { recursive: true });
  /** @type {Record<string, string>} */
  const files = {};
  for (const [arm, root] of Object.entries({ baseline: opt.baseline, root: opt.root })) {
    const { toolList } = await import(pathToFileURL(path.join(path.resolve(/** @type {string} */ (root)), 'src/tools.mjs')).href);
    files[arm] = path.join(dir, `${arm}.json`);
    fs.writeFileSync(files[arm], JSON.stringify(toolList()));
  }
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => (!k.startsWith('CLAUDE') || k === 'CLAUDE_CONFIG_DIR') && k !== 'ENABLE_TOOL_SEARCH' && k !== 'AI_AGENT'));
  /** @param {string} cmd @param {string[]} args @param {string} input @param {Record<string, string>} [more] @returns {Promise<any[]>} JSON lines */
  const lines = (cmd, args, input, more = {}) => new Promise((resolve, reject) => {
    const c = spawn(cmd, args, { cwd, env: { ...env, ...more }, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '';
    let err = '';
    c.stdout.on('data', (d) => (out += d));
    c.stderr.on('data', (d) => (err += d));
    c.on('error', reject);
    c.on('close', (code) => (code === 0 ? resolve(out.split('\n').filter((l) => l.trim().startsWith('{')).map((l) => JSON.parse(l))) : reject(new Error(`${path.basename(cmd)} exited ${code}: ${err.slice(0, 300)} ${out.slice(-600)}`))));
    c.stdin.end(input);
  });
  const plain = 'Reply with the single word OK. Do not use any tool.';
  const load = (/** @type {string[]} */ names) => `Call ToolSearch once with exactly this query: "select:${names.map((n) => `mcp__alc__${n}`).join(',')}". Then reply with the single word OK. Call nothing else.`;
  const all = JSON.parse(fs.readFileSync(files.root, 'utf8')).map((/** @type {any} */ t) => t.name);
  const bench = ['--system-prompt', 'Reply with one word.'];
  /** @type {{label: string, args?: string[], prompt?: string, env?: Record<string, string>}[]} */
  const rows = opt.codex ? [{ label: 'codex exec, no tool called' }] : [
    { label: 'default, no tool called' },
    { label: 'default, context_recall and context_read loaded', prompt: load(['context_recall', 'context_read']) },
    { label: 'default, context_state and context_apply loaded', prompt: load(['context_state', 'context_apply']) },
    { label: 'default, all 8 loaded', prompt: load(all) },
    { label: 'ENABLE_TOOL_SEARCH=false, no tool called', env: { ENABLE_TOOL_SEARCH: 'false' } },
    { label: "benchmark (--tools ''), no tool called", args: ['--tools', '', ...bench] },
    { label: 'benchmark with --tools ToolSearch, no tool called', args: ['--tools', 'ToolSearch', ...bench] },
  ];
  /** @param {(typeof rows)[number]} row @param {string} arm */
  const claudeTurns = async (row, arm) => {
    const mcp = { mcpServers: { alc: { type: 'stdio', command: process.execPath, args: [SELF, '--serve', files[arm]] } } };
    const ev = await lines('claude', ['-p', '--output-format', 'stream-json', '--verbose', '--setting-sources', '', '--disable-slash-commands', '--no-session-persistence', '--model', opt.model, '--max-turns', '4', '--strict-mcp-config', '--mcp-config', JSON.stringify(mcp), '--allowedTools', 'ToolSearch', ...(row.args ?? [])], row.prompt ?? plain, row.env);
    const turns = new Map();
    const loaded = [];
    for (const e of ev) {
      const u = e.type === 'assistant' ? e.message.usage : null;
      if (u) turns.set(e.message.id, u.input_tokens + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0));
      if (e.type === 'user' && Array.isArray(e.message.content)) for (const b of e.message.content) for (const x of Array.isArray(b.content) ? b.content : []) if (x.type === 'tool_reference') loaded.push(x.tool_name.replace('mcp__alc__', ''));
    }
    return { turns: [...turns.values()], loaded, version: ev.find((e) => e.subtype === 'init')?.claude_code_version };
  };
  /** @param {string | null} arm */
  const codexTurn = async (arm) => {
    const { codexBinary } = await import('../longmemeval/codex-cli.mjs');
    const args = ['exec', '--ephemeral', '--ignore-user-config', '--ignore-rules', '--skip-git-repo-check', '--sandbox', 'read-only', '--json', '--color', 'never', '--model', opt.model, '-c', 'approval_policy="never"'];
    if (arm) args.push('-c', `mcp_servers.alc.command=${JSON.stringify(process.execPath)}`, '-c', `mcp_servers.alc.args=${JSON.stringify([SELF, '--serve', files[arm]])}`, '-c', 'mcp_servers.alc.required=true');
    const ev = await lines(codexBinary(), [...args, '-'], plain);
    return { turns: [ev.findLast((e) => e.type === 'turn.completed').usage.input_tokens], loaded: [], items: ev.filter((e) => e.type === 'item.completed').map((e) => e.item.type) };
  };
  const arms = opt.codex ? ['none', 'baseline', 'root'] : ['baseline', 'root'];
  const jobs = rows.flatMap((row) => arms.flatMap((arm) => Array.from({ length: Number(opt.repeat) }, (_, i) => ({ row, arm, i }))));
  /** @type {any[]} */
  const got = [];
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let j = jobs.shift(); j; j = jobs.shift()) got.push({ condition: j.row.label, arm: j.arm, repeat: j.i + 1, ...(opt.codex ? await codexTurn(j.arm === 'none' ? null : j.arm) : await claudeTurns(j.row, j.arm)) });
  }));
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`model ${opt.model}${got[0].version ? `, Claude Code ${got[0].version}` : ''}; input tokens of each turn (→), calls separated by commas\n\n| condition | ${arms.join(' | ')} | last turn, root − baseline |\n|---|${arms.map(() => '---:').join('|')}|---:|`);
  for (const row of rows) {
    const of = (/** @type {string} */ arm) => got.filter((g) => g.condition === row.label && g.arm === arm).sort((a, b) => a.repeat - b.repeat);
    const [b, r] = [of('baseline'), of('root')];
    console.log(`| ${row.label} | ${arms.map((a) => of(a).map((g) => g.turns.join(' → ')).join(', ')).join(' | ')} | ${b.map((g, i) => r[i].turns.at(-1) - g.turns.at(-1)).join(', ')} |`);
  }
  if (opt.json) fs.writeFileSync(opt.json, `${JSON.stringify({ model: opt.model, client: opt.codex ? 'codex' : 'claude', rows: got }, null, 1)}\n`);
}
