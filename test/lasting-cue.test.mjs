// 이후 프롬프트에서 오래갈 말을 짚어 주는 안내: 찾는 함수, 훅 출력, 끄는 설정, 크기
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { lastingCue } from '../src/lasting-cue.mjs';
import { bankFile } from '../src/paths.mjs';
import { Store } from '../src/store.mjs';
import { estimateTokens } from '../src/tokens.mjs';
import { ROOT, tmpHome } from './helpers.mjs';

const NOW = '2026-12-10T00:00:00.000Z';
const SHORT = 'Record lasting user decisions, constraints, corrections, preferences, goals with context_apply (Hermes: alc_remember).';
const RULE = '앞으로 배포 공지는 영어로 먼저 써 줘.';

function hook(home, prompt, args = ['--session', 'a']) {
  const env = { ...process.env, ALC_HOME: home, ALC_NOW: NOW, ALC_TZ: 'UTC' };
  delete env.ALC_BANK;
  delete env.ALC_AUTO_RECALL;
  const r = spawnSync(process.execPath, [path.join(ROOT, 'bin', 'alc.mjs'), 'auto-recall', '--bank', 'n', '--prompt', prompt, ...args], { env, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout;
}

function seed(home, n) {
  const s = new Store({ file: bankFile(home, 'n'), bank: 'n', now: () => NOW });
  s.importEvents(Array.from({ length: n }, (_, i) => ({ ts: `2026-11-${String(1 + (i % 28)).padStart(2, '0')}T0${i % 10}:00:00Z`, role: i % 2 ? 'agent' : 'user', session: `s${i >> 1}`, text: `payment module deploy check ${i}: ${Array.from({ length: 90 }, (_, k) => `w${((i + 3) * (k + 17) * 7919 % 99991).toString(36)}`).join(' ')}` })));
  s.close();
}

test('오래갈 말을 찾는다: 기한 없는 때, 이미 정한 일, 우리 쪽 습관, 정정, 목표', () => {
  for (const [text, quote] of [
    [`표 하나만 만들어 줘. ${RULE}`, RULE],
    ['이 문장 좀 고쳐 줘. 회의록은 팀장이 쓰기로 했어.', '회의록은 팀장이 쓰기로 했어.'],
    ['납품은 무조건 SVG로만 받고 있어. 브리프 초안 잡아 줘.', '납품은 무조건 SVG로만 받고 있어.'],
    ['정정할게. 마감은 금요일이야.', '정정할게. 마감은 금요일이야.'],
    ['Fix this typo, please. We never ship on Fridays.', 'We never ship on Fridays.'],
    ['Going forward, invoices are numbered per year. Can you draft one?', 'Going forward, invoices are numbered per year.'],
    ["We've agreed to use version 3.9 of the schema. What changed in it?", "We've agreed to use version 3.9 of the schema."],
  ]) assert.equal(lastingCue(text), quote);
});

test('한 번뿐인 지시, 묻는 말, 남의 말, 코드·로그·인용 속의 글은 고르지 않는다', () => {
  for (const text of [
    '이번만 앞으로 읽기 쉽게 표로 보여 줘.', '이 파일은 건드리지 말고 테스트만 고쳐 줘.', '우리 지난번에 뭘로 하기로 했지?',
    '동료가 앞으로는 다들 재택을 한다고 하더라.', '```\n앞으로 금액은 정수로 저장하자.\n```\n이 주석 어때?', '> We never ship on Fridays.\nWho wrote this?',
    '"We decided to use Go." 이 문장을 번역해 줘.', '2026-12-01 10:00:00 we never retry this job', 'Just this once, always answer in French.',
    'Keep it under 80 words and leave out the price.', "What's the difference between 301 and 302?", '',
  ]) assert.equal(lastingCue(text), null, text);
});

test('아주 긴 글도 빨리 끝난다', () => {
  for (const unit of ['우리는 ', 'we our every all ', '앞으로 ', '"', '```', '항상 해 ', '<a ', "'"]) {
    const t0 = performance.now();
    lastingCue(unit.repeat(200000 / unit.length));
    assert.ok(performance.now() - t0 < 200, JSON.stringify(unit));
  }
});

test('이후 프롬프트에 단서가 있으면 그 문장을 태그 밖에서 짚어 주고, 없으면 출력이 그대로다', () => {
  const home = tmpHome();
  seed(home, 4);
  assert.doesNotMatch(hook(home, `payment module deploy. ${RULE}`, ['--session', 'a', '--no-gate']), /The user says here/, '첫 프롬프트는 바뀌지 않는다');
  const plain = hook(home, 'thanks');
  assert.match(plain, /^<memory reminder>[^\n]*<\/memory reminder>\n$/);
  assert.ok(plain.includes(SHORT));
  const cued = hook(home, `고마워. ${RULE}`);
  const [reminder, note, ...rest] = cued.split('\n');
  assert.equal(`${reminder}\n`, plain);
  assert.ok(note.includes(`"${RULE}"`) && note.includes('do not record it'), note);
  assert.deepEqual(rest, ['']);
});

test('짚어 주는 줄은 긴 문장에서도 120토큰을 넘지 않고, 태그와 따옴표를 옮기지 않는다', () => {
  const home = tmpHome();
  hook(home, 'hello there');
  for (const text of [`앞으로 "보고서"는 <b>굵게</b> ${'아주 '.repeat(60)}짧게 써 줘.`, `From now on every "report" is ${'very '.repeat(60)}short.`]) {
    const note = hook(home, text);
    assert.match(note, /^The user says here: /);
    assert.doesNotMatch(note, /[<>]/);
    assert.equal(note.split('"').length, 3);
    assert.ok(estimateTokens(note) <= 120, String(estimateTokens(note)));
  }
});

test('이후 프롬프트에 기억이 붙어도 기록 안내가 남고, 글자 상한을 지킨다', () => {
  for (const [prompt, want] of [['배포 공지 초안을 써 줘.', SHORT], [`초안을 써 줘. ${RULE}`, `The user says here: "${RULE}"`]]) {
    for (const max of [1200, 9500]) {
      const home = tmpHome();
      const s = new Store({ file: bankFile(home, 'n'), bank: 'n', now: () => NOW });
      for (let i = 0; i < 3; i++) s.apply({ ops: [{ op: 'ADD', kind: 'decision', subject: `배포 공지 ${i}`, body: `배포 공지 초안은 ${i}번 담당자가 쓴다. ${'자세한 절차 설명. '.repeat(180)}`, certainty: 'confirmed' }] });
      s.close();
      // 기억이 이미 붙은 세션의 표시(내용은 붙인 원문 번호, 여기서는 없음)
      const marker = path.join(home, 'recalled', 'n', createHash('sha1').update('a').digest('hex'));
      fs.mkdirSync(path.dirname(marker), { recursive: true });
      fs.writeFileSync(marker, '');
      const out = hook(home, prompt, ['--session', 'a', '--no-gate', '--max-chars', String(max)]);
      assert.match(out, /^<memory hits: new past context/);
      assert.ok(out.length <= max, String(out.length));
      const last = out.trimEnd().split('\n').at(-1);
      assert.ok(last.startsWith(want), last);
    }
  }
});

test('--no-reminder 와 recall.reminder: false 는 짚어 주는 줄도 끈다', () => {
  const home = tmpHome();
  hook(home, 'hello there');
  assert.equal(hook(home, RULE, ['--session', 'a', '--no-reminder']), '');
  fs.writeFileSync(path.join(home, 'config.json'), JSON.stringify({ recall: { reminder: false } }));
  assert.equal(hook(home, RULE), '');
});
