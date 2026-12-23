#!/usr/bin/env node
// How many input tokens do the tool definitions cost on every turn? Paid (one short `claude -p` call per row; subscription login).
//
//   node bench/perf/tool-def-tokens.mjs [--root <checkout>] [--model claude-haiku-5-5] [--repeat 2] [--json out.json]
//
// A small stdio MCP server returns the tool definitions of <checkout> (default: this one) unchanged, but only the ones named
// for the row; the model is asked for one word and calls nothing. The first-turn input (uncached + cache read + cache write)
// minus the row without tools is what the definitions cost. No bank is opened.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const SELF = fileURLToPath(import.meta.url);
const { values: opt } = parseArgs({ options: { root: { type: 'string', default: path.resolve(path.dirname(SELF), '../..') }, model: { type: 'string', default: 'claude-haiku-5-5' }, repeat: { type: 'string', default: '1' }, json: { type: 'string' }, serve: { type: 'string' } } });

if (opt.serve !== undefined) serve(opt.serve);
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
