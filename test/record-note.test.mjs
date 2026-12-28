// 기록 안내: 첫 프롬프트의 한 줄, 이후 프롬프트 안내 속 한 문장, 서버 안내문의 크기
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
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
  assert.ok(estimateTokens(second) <= 50, String(estimateTokens(second)));
  assert.notEqual(first, second);
  note(second);
  seed(home, 4);
  const third = hook(home, 'payment module deploy', ['--session', 'a', '--no-gate']);
  assert.match(third, /ev#\d+/);
  assert.doesNotMatch(third, /memory reminder/);
  // 회상이 붙은 뒤에는 검색 안내 다음 줄에 기록 안내가 온다
  const fourth = hook(home, 'payment module deploy', ['--session', 'a', '--no-gate']);
  assert.match(fourth, /^<memory reminder>[^\n]*context_recall[^\n]*<\/memory reminder>\n[^\n]*\n$/);
  assert.equal(note(fourth), note(second));
  // v0.9.12 의 안내 속 문장보다 20토큰 넘게 늘지 않는다
  assert.ok(estimateTokens(note(fourth)) <= estimateTokens('Record lasting user decisions, constraints, corrections, preferences, goals with context_apply (Hermes: alc_remember).') + 20);
});

test('이후 프롬프트에 기억이 붙어도 끝에 기록 안내가 남고, 글자 상한을 지킨다', () => {
  for (const max of [1200, 9500]) {
    const home = tmpHome();
    const s = new Store({ file: bankFile(home, 'n'), bank: 'n', now: () => NOW });
    for (let i = 0; i < 3; i++) s.apply({ ops: [{ op: 'ADD', kind: 'decision', subject: `배포 공지 ${i}`, body: `배포 공지 초안은 ${i}번 담당자가 쓴다. ${'자세한 절차 설명. '.repeat(180)}`, certainty: 'confirmed' }] });
    s.close();
    // 기억이 이미 붙은 세션의 표시(내용은 붙인 원문 번호, 여기서는 없음)
    const marker = path.join(home, 'recalled', 'n', createHash('sha1').update('a').digest('hex'));
    fs.mkdirSync(path.dirname(marker), { recursive: true });
    const later = (...args) => { fs.writeFileSync(marker, ''); return hook(home, '배포 공지 초안을 써 줘.', ['--session', 'a', '--no-gate', '--max-chars', String(max), ...args]); };
    const out = later();
    assert.match(out, /^<memory hits: new past context/);
    assert.match(out, /<\/memory hits>\n[^<\n]*context_apply[^\n]*\n$/);
    assert.ok(out.length <= max, String(out.length));
    assert.doesNotMatch(later('--no-reminder'), /context_apply/);
  }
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
  assert.equal(out, 'Record lasting user decisions, constraints, corrections, preferences, goals with context_apply (Hermes: alc_remember).\n');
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
