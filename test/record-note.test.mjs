// 기록 안내: 첫 프롬프트의 한 줄, 이후 프롬프트 안내 속 한 문장, 서버 안내문의 크기
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { bankFile } from '../src/paths.mjs';
import { Store } from '../src/store.mjs';
import { estimateTokens } from '../src/tokens.mjs';
import { ROOT, tmpHome } from './helpers.mjs';

const NOW = '2026-12-10T00:00:00.000Z';

function hook(home, prompt, args = [], input = undefined) {
  const env = { ...process.env, ALC_HOME: home, ALC_NOW: NOW, ALC_TZ: 'UTC' };
  delete env.ALC_BANK;
  delete env.ALC_AUTO_RECALL;
  const r = spawnSync(process.execPath, [path.join(ROOT, 'bin', 'alc.mjs'), 'auto-recall', '--bank', 'n', ...(prompt === null ? [] : ['--prompt', prompt]), ...args], { env, input, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout;
}

function seed(home, n) {
  const s = new Store({ file: bankFile(home, 'n'), bank: 'n', now: () => NOW });
  const rows = [];
  for (let i = 0; i < n; i++) rows.push({ ts: `2026-11-${String(1 + (i % 28)).padStart(2, '0')}T0${i % 10}:00:00Z`, role: i % 2 ? 'agent' : 'user', session: `s${i >> 1}`, text: `payment module deploy check ${i}: ${Array.from({ length: 90 }, (_, k) => `w${((i + 3) * (k + 17) * 7919 % 99991).toString(36)}`).join(' ')}` });
  s.importEvents(rows);
  s.close();
}

/** 마지막 줄이 기록 안내인지 보고 그 줄을 돌려준다 */
function note(out) {
  const line = out.trimEnd().split('\n').at(-1);
  assert.match(line, /context_apply/);
  assert.match(line, /alc_remember/);
  assert.doesNotMatch(line, /[<>]/, '기록 안내는 과거 기록 태그 밖에 있어야 한다');
  return line;
}

test('붙일 기억이 없어도 첫 프롬프트에 기록 안내 한 줄이 나오고, 60토큰을 넘지 않는다', () => {
  const home = tmpHome();
  const out = hook(home, 'hello there', ['--session', 'a']);
  assert.equal(out, `${note(out)}\n`);
  assert.ok(estimateTokens(out) <= 60, String(estimateTokens(out)));
  const json = JSON.parse(hook(home, 'hello there', ['--session', 'b', '--hook-json']));
  assert.equal(json.hookSpecificOutput.additionalContext, out);
});

test('기억을 붙이면 기록 안내는 닫는 태그 뒤에 온다', () => {
  const home = tmpHome();
  seed(home, 4);
  const out = hook(home, 'payment module deploy', ['--session', 'a', '--no-gate']);
  assert.match(out, /<\/memory [a-z ]+>\n[^<\n]*context_apply[^\n]*\n$/);
});

test('글자 상한으로 원장이 잘려도 이어 읽기 안내와 기록 안내가 모두 남는다', () => {
  const home = tmpHome();
  seed(home, 80);
  for (const max of [3000, 9500]) {
    const out = hook(home, 'payment module deploy', ['--no-gate', '--max-chars', String(max), '--budget', '20000']);
    assert.ok(out.length <= max, `${out.length} > ${max}`);
    assert.match(out, /did not fit: call context_recall with resume="[0-9a-f]{10}"/);
    note(out);
  }
  // 상한이 아주 작으면 기억이 먼저다
  assert.doesNotMatch(hook(home, 'payment module deploy', ['--no-gate', '--max-chars', '600']), /context_apply/);
});

test('기억이 아직 붙지 않은 세션: 다음 프롬프트는 짧은 안내만 받고, 기억이 생기면 전체 회상을 받는다', () => {
  const home = tmpHome();
  const first = hook(home, 'payment module deploy', ['--session', 'a']);
  const second = hook(home, 'payment module deploy', ['--session', 'a']);
  assert.ok(estimateTokens(second) <= 30, String(estimateTokens(second)));
  assert.notEqual(first, second);
  note(second);
  seed(home, 4);
  const third = hook(home, 'payment module deploy', ['--session', 'a', '--no-gate']);
  assert.match(third, /ev#\d+/);
  assert.doesNotMatch(third, /memory reminder/);
  // 회상이 붙은 뒤에는 한 줄 안내 안에 기록 문장이 들어 있다
  const fourth = hook(home, 'payment module deploy', ['--session', 'a', '--no-gate']);
  assert.match(fourth, /^<memory reminder>.*context_recall.*context_apply.*<\/memory reminder>\n$/);
});

test('--no-reminder 와 recall.reminder: false 는 기록 안내도 끈다', () => {
  const home = tmpHome();
  assert.equal(hook(home, 'hello there', ['--session', 'a', '--no-reminder']), '');
  assert.equal(fs.existsSync(path.join(home, 'recalled')), false);
  seed(home, 4);
  fs.writeFileSync(path.join(home, 'config.json'), JSON.stringify({ recall: { reminder: false } }));
  assert.doesNotMatch(hook(home, 'payment module deploy', ['--session', 'a', '--no-gate']), /context_apply/);
  assert.equal(hook(home, 'payment module deploy', ['--session', 'a', '--no-gate']), '');
});

test('--every-prompt: 프롬프트마다 짧은 기록 안내가 붙는다', () => {
  const home = tmpHome();
  const out = hook(home, 'hello there', ['--session', 'a', '--every-prompt']);
  assert.ok(estimateTokens(out) <= 30);
  note(out);
});

test('서버 안내문은 Claude Code 가 자르는 길이(예전 버전 2,048자)보다 짧고 기록과 분기의 뜻을 말한다', async (t) => {
  const p = spawn(process.execPath, [path.join(ROOT, 'src', 'mcp.mjs'), '--bank', 'n'], { env: { ...process.env, ALC_HOME: tmpHome() } });
  t.after(() => p.kill());
  p.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } } })}\n`);
  let buf = '';
  for await (const d of p.stdout) { buf += d; if (buf.includes('\n')) break; }
  const text = JSON.parse(buf.split('\n')[0]).result.instructions;
  assert.ok(text.length < 2048, String(text.length));
  // v0.9.11 의 안내문은 169토큰. 늘어난 양은 100토큰까지
  assert.ok(estimateTokens(text) <= 169 + 100, String(estimateTokens(text)));
  assert.match(text, /load their definitions first/);
  assert.match(text, /not a git branch/);
});
