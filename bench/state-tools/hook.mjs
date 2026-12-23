#!/usr/bin/env node
// UserPromptSubmit hook of the setup "real" (run.mjs --setups): the shipped command, then the user's words in the bank.
//
//   node bench/state-tools/hook.mjs <checkout> <bank> <typed.json>
//
// The first step is `node <checkout>/bin/alc.mjs auto-recall --bank <bank>` with the hook's own input; its output is passed on unchanged.
// Only then is what the user typed logged, one message each, the way run.mjs does it before the other setups: `auto-recall --log` would
// store the whole input, earlier agent turns included, as words of the user, and a confirmed item could then quote the agent.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { bankFile } from '../../src/paths.mjs';

const [root, bank, typed] = process.argv.slice(2);
const input = fs.readFileSync(0, 'utf8');
const r = spawnSync(process.execPath, [path.join(root, 'bin/alc.mjs'), 'auto-recall', '--bank', bank], { input, windowsHide: true });
if (r.status !== 0) { process.stderr.write(r.stderr); process.exit(1); }
const { Store } = await import(pathToFileURL(path.join(root, 'src/store.mjs')).href);
const store = new Store({ file: bankFile(/** @type {string} */ (process.env.ALC_HOME), bank), bank, now: () => /** @type {string} */ (process.env.ALC_NOW) });
for (const text of JSON.parse(fs.readFileSync(typed, 'utf8'))) store.log({ role: 'user', text, session: JSON.parse(input).session_id, channel: 'hook' });
store.close();
process.stdout.write(r.stdout);
