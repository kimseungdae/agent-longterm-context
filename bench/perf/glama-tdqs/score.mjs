#!/usr/bin/env node
// Expected Glama tool quality score: the published rubric (TDQS 1.2) with another model. Nothing is sent to Glama.
//
//   node score.mjs --run --prompts A=prompts-A.json,E=prompts-E.json --out rows.jsonl [--repeat 3] [--model claude-sonnet-5-5]   paid (`claude -p`)
//   node score.mjs --out rows.jsonl [--shown glama-shown.json]                                                                      free: tables
//
// prompts-*.json comes from prompts.py. glama-shown.json holds the scores on the public Glama page.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';

const { values: opt } = parseArgs({ options: { run: { type: 'boolean', default: false }, prompts: { type: 'string' }, out: { type: 'string' }, repeat: { type: 'string', default: '3' }, model: { type: 'string', default: 'claude-sonnet-5-5' }, shown: { type: 'string' } } });
if (!opt.out) throw new Error('--out is required');
const out = opt.out;
/** @type {Record<string, number>} percent, spec/tool_dimensions.py */
const WEIGHTS = { purpose_clarity: 25, usage_guidelines: 20, behavioral_transparency: 20, parameter_semantics: 15, conciseness_structure: 10, contextual_completeness: 10 };
const COHERENCE = ['disambiguation', 'naming_consistency', 'tool_count_appropriateness', 'completeness'];
const read = () => (fs.existsSync(out) ? fs.readFileSync(out, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
/** half up to one decimal, on integers as the specification does */
const round1 = (/** @type {number} */ num, /** @type {number} */ den) => Math.floor((20 * num + den) / (2 * den)) / 10;

/** @returns {Promise<any>} */
function ask(/** @type {string} */ system, /** @type {string} */ user, /** @type {string} */ cwd) {
  /** @type {Record<string, string|undefined>} */
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => (!k.startsWith('CLAUDE') && k !== 'AI_AGENT') || k === 'CLAUDE_CONFIG_DIR'));
  env.MAX_THINKING_TOKENS = '0'; // the specification calibrates with reasoning off
  const args = ['-p', '--output-format', 'json', '--setting-sources', '', '--disable-slash-commands', '--no-session-persistence', '--tools', '', '--strict-mcp-config', '--mcp-config', '{"mcpServers":{}}', '--model', opt.model, '--max-turns', '1', '--system-prompt', system];
  return new Promise((resolve, reject) => {
    const c = spawn('claude', args, { cwd, env, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
    let o = '';
    let e = '';
    c.stdout.on('data', (d) => (o += d));
    c.stderr.on('data', (d) => (e += d));
    c.on('error', reject);
    c.on('close', (code) => {
      try {
        const r = JSON.parse(o);
        if (code !== 0 || r.is_error) throw new Error(String(r.result));
        const t = r.result;
        resolve(JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)));
      } catch (err) { reject(new Error(`claude exited ${code}: ${/** @type {Error} */ (err).message.slice(0, 300)} ${e.slice(0, 200)}`)); }
    });
    c.stdin.end(user);
  });
}

if (opt.run) {
  if (process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN) throw new Error('an API key is set: this script is for the subscription login');
  if (!opt.prompts) throw new Error('--prompts is required');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'alc-tdqs-'));
  const have = new Set(read().map((r) => `${r.arm}|${r.tool}|${r.n}`));
  const jobs = [];
  for (const [arm, file] of opt.prompts.split(',').map((x) => x.split('='))) {
    const p = JSON.parse(fs.readFileSync(file, 'utf8'));
    for (let n = 1; n <= Number(opt.repeat); n++) for (const [tool, user] of [...Object.entries(p.tools), ['(server)', p.server]]) if (!have.has(`${arm}|${tool}|${n}`)) jobs.push({ arm, tool, n, user, system: tool === '(server)' ? p.server_system : p.tool_system });
  }
  jobs.sort((a, b) => a.n - b.n || a.tool.localeCompare(b.tool));
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let j = jobs.shift(); j; j = jobs.shift()) {
      const server = j.tool === '(server)';
      const want = server ? COHERENCE : Object.keys(WEIGHTS);
      let r;
      // an answer that does not fit the contract is asked again; a failed call ends the run and is not recorded
      for (let i = 0; !r && i < 8; i++) { const a = await ask(j.system, j.user, dir).catch((e) => { if (/JSON/.test(e.message)) return null; jobs.length = 0; throw e; }); if (a && want.every((k) => [1, 2, 3, 4, 5].includes(a.scores?.[k]?.score))) r = a; }
      if (!r) throw new Error(`${j.arm} ${j.tool}: no valid answer`);
      fs.appendFileSync(out, `${JSON.stringify({ arm: j.arm, tool: j.tool, n: j.n, model: opt.model, ...r })}\n`);
    }
  }));
  fs.rmSync(dir, { recursive: true, force: true });
}

const rows = read();
const arms = [...new Set(rows.map((r) => r.arm))].sort();
const tools = [...new Set(rows.map((r) => r.tool))].filter((t) => t !== '(server)').sort();
const runs = [...new Set(rows.map((r) => r.n))].sort();
const shown = opt.shown ? JSON.parse(fs.readFileSync(opt.shown, 'utf8')) : null;
const mean = (/** @type {number[]} */ v) => v.reduce((a, x) => a + x, 0) / v.length;
const tdqs = (/** @type {(k: string) => number} */ f) => round1(Object.entries(WEIGHTS).reduce((s, [k, w]) => s + w * f(k), 0), 100);
const at = (/** @type {string} */ a, /** @type {string} */ t) => rows.filter((r) => r.arm === a && r.tool === t).sort((x, y) => x.n - y.n);
const ofRow = (/** @type {any} */ r) => tdqs((k) => r.scores[k].score);
/** server score from tool scores and coherence points, spec/rollup */
function server(/** @type {number[]} */ v, /** @type {number[]} */ c) {
  const t = v.map((x) => Math.round(x * 10));
  const desc = round1(6 * t.reduce((a, x) => a + x, 0) + 4 * t.length * Math.min(...t), 100 * t.length);
  const coh = round1(c.reduce((a, x) => a + x, 0), 4);
  return { desc, coh, all: round1(7 * Math.round(desc * 10) + 3 * Math.round(coh * 10), 100) };
}
const shownScore = (/** @type {string} */ t) => tdqs((k) => shown.tools[t][k]);
console.log(`Tool scores (1-5), ${runs.length} runs each with ${rows[0].model}\n\n| tool | ${shown ? 'shown by Glama | ' : ''}${arms.map((a) => `${a} runs | ${a} mean`).join(' | ')} | ${arms[1]} − ${arms[0]} |\n|---|${shown ? '---:|' : ''}${arms.map(() => '---|---:|').join('')}---:|`);
for (const t of tools) {
  const v = arms.map((a) => at(a, t).map(ofRow));
  console.log(`| ${t} | ${shown ? `${shownScore(t).toFixed(1)} | ` : ''}${v.map((x) => `${x.map((y) => y.toFixed(1)).join(', ')} | ${mean(x).toFixed(2)}`).join(' | ')} | ${(mean(v[1]) - mean(v[0])).toFixed(2)} |`);
}
console.log(`\nServer score\n\n| | description quality | coherence | overall |\n|---|---:|---:|---:|`);
if (shown) { const s = server(tools.map(shownScore), COHERENCE.map((k) => shown.server[k])); console.log(`| Glama, from its shown points | ${s.desc} | ${s.coh} | ${s.all} |`); }
for (const a of arms) for (const n of runs) { const s = server(tools.map((t) => ofRow(at(a, t).find((r) => r.n === n))), COHERENCE.map((k) => at(a, '(server)').find((r) => r.n === n).scores[k].score)); console.log(`| ${a} run ${n} | ${s.desc} | ${s.coh} | ${s.all} |`); }
console.log(`\nPoints by dimension: mean over the runs, ${shown ? 'Glama / ' : ''}${arms.join(' / ')}\n\n| tool | ${Object.keys(WEIGHTS).join(' | ')} |\n|---|${'---|'.repeat(6)}`);
for (const t of tools) console.log(`| ${t} | ${Object.keys(WEIGHTS).map((k) => [...(shown ? [shown.tools[t][k]] : []), ...arms.map((a) => mean(at(a, t).map((r) => r.scores[k].score)).toFixed(1))].join(' / ')).join(' | ')} |`);
console.log(`| **mean** | ${Object.keys(WEIGHTS).map((k) => [...(shown ? [mean(tools.map((t) => shown.tools[t][k])).toFixed(2)] : []), ...arms.map((a) => mean(tools.flatMap((t) => at(a, t).map((r) => r.scores[k].score))).toFixed(2))].join(' / ')).join(' | ')} |`);
console.log(`\nServer points: ${COHERENCE.map((k) => `${k} ${[...(shown ? [shown.server[k]] : []), ...arms.map((a) => at(a, '(server)').map((r) => r.scores[k].score).join(','))].join(' / ')}`).join('; ')}`);
if (shown) {
  const same = tools.filter((t) => !shown.changed.includes(t));
  const pairs = same.flatMap((t) => Object.keys(WEIGHTS).flatMap((k) => at(arms[0], t).map((r) => r.scores[k].score - shown.tools[t][k])));
  console.log(`\n${arms[0]} against Glama on the ${same.length} tools with the same description: mean difference per tool score ${mean(same.map((t) => mean(at(arms[0], t).map(ofRow)) - shownScore(t))).toFixed(2)}, mean absolute ${mean(same.map((t) => Math.abs(mean(at(arms[0], t).map(ofRow)) - shownScore(t)))).toFixed(2)}; single points equal ${pairs.filter((x) => x === 0).length} of ${pairs.length}, off by one ${pairs.filter((x) => Math.abs(x) === 1).length}, more ${pairs.filter((x) => Math.abs(x) > 1).length}`);
}
