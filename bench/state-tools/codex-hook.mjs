#!/usr/bin/env node
// UserPromptSubmit hook of codex-run.mjs: the shipped command with --hook-json, then the user's words in the bank (as hook.mjs does for Claude Code).
// Everything that differs between runs comes from the environment, so that the command is the same in every run and one trusted hash covers it.
//   ALC_TEST_ROOT the checkout, ALC_TEST_BANK the bank, ALC_TEST_TYPED a file with what the user typed, ALC_TEST_OUT where the output is kept
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { bankFile } from '../../src/paths.mjs';

const env = /** @type {Record<string, string>} */ (process.env);
const [root, bank] = [env.ALC_TEST_ROOT, env.ALC_TEST_BANK];
const input = fs.readFileSync(0, 'utf8');
const r = spawnSync(process.execPath, [path.join(root, 'bin/alc.mjs'), 'auto-recall', '--hook-json', '--bank', bank], { input, windowsHide: true });
if (r.status !== 0) { process.stderr.write(r.stderr); process.exit(1); }
const { Store } = await import(pathToFileURL(path.join(root, 'src/store.mjs')).href);
const store = new Store({ file: bankFile(env.ALC_HOME, bank), bank, now: () => env.ALC_NOW });
for (const text of JSON.parse(fs.readFileSync(env.ALC_TEST_TYPED, 'utf8'))) store.log({ role: 'user', text, session: JSON.parse(input).session_id, channel: 'hook' });
store.close();
fs.writeFileSync(env.ALC_TEST_OUT, r.stdout);
process.stdout.write(r.stdout);
