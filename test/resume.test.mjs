// 이어 읽기(resume): 훅이 글자 상한 때문에 원장을 자르면 남은 줄을 context_recall(resume) 로 다시 조립해 준다
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { bankFile } from '../src/paths.mjs';
import { evidenceLines, fingerprint, lineHash, loadRecord, parseResumeKey, renderResume, restOf, resumeCandidates, RESUME_AGENT_WIDTH, saveRecord, shownEvents, slimLine, wanted } from '../src/resume.mjs';
import { Store } from '../src/store.mjs';
import { createContext, runTool } from '../src/tools.mjs';
import { ROOT, tmpHome } from './helpers.mjs';

const NOW = '2026-12-10T00:00:00.000Z';

function alc(home, args, extraEnv = {}) {
  const env = { ...process.env, ALC_HOME: home, ALC_NOW: NOW, ALC_TZ: 'UTC', ...extraEnv };
  delete env.ALC_BANK;
  delete env.ALC_AUTO_RECALL;
  const r = spawnSync(process.execPath, [path.join(ROOT, 'bin', 'alc.mjs'), ...args], { env, encoding: 'utf8' });
  return { code: r.status, out: r.stdout, err: r.stderr };
}

/** 질의 낱말이 고루 걸리는 세션 40개(모두 같은 낱말이라 정밀도 게이트는 약하다고 본다: 이어 읽기 시험은 --no-gate). 본문에는 질의에 없는 표지 낱말(zebraquill)을 넣어 기록 파일에 원장 글이 없는지 본다. */
function seed(home, n = 40) {
  const s = new Store({ file: bankFile(home, 'h'), bank: 'h', now: () => NOW });
  // 세션마다 다른 낱말(같은 모양의 글은 틀 줄로 접힌다)
  let x = 7;
  const word = () => {
    x = (x * 1103515245 + 12345) % 2147483648;
    return `w${(x >>> 8).toString(36).slice(0, 5)}`;
  };
  const words = (k) => Array.from({ length: k }, word).join(' ');
  const rows = [];
  for (let i = 0; i < n; i++) {
    const ts = `2026-11-${String(1 + (i % 28)).padStart(2, '0')}T0${i % 10}:00:00Z`;
    rows.push({ ts, role: 'user', session: `s${i}`, text: `payment module deploy check ${i}: zebraquill ${words(40)}` });
    rows.push({ ts, role: 'agent', session: `s${i}`, text: `payment module deploy result ${i}: zebraquill ${words(120)}` });
  }
  s.importEvents(rows);
  s.close();
}

const evIds = (t) => new Set([...t.matchAll(/ev#(\d+)/g)].map((m) => m[1]));

/** 훅 출력의 키부터 다음 키가 없을 때까지 이어 읽는다 */
function follow(home, hookOut, budget) {
  const pages = [];
  let key = /resume="([0-9a-f+]+)"/.exec(hookOut)?.[1];
  while (key && pages.length < 30) {
    const r = alc(home, ['recall', '--resume', key, ...(budget ? ['--budget', String(budget)] : [])]);
    assert.equal(r.code, 0, r.err);
    pages.push(r.out);
    key = /resume="([0-9a-f]{10}\+\d+)"/.exec(r.out)?.[1];
  }
  return pages;
}

test('훅이 원장을 자르면 상한 안에 안내 한 줄과 키를 넣고, resume 이 남은 줄을 이어 준다(상한 없는 원장을 모두 덮는다)', () => {
  const home = tmpHome();
  seed(home);
  const hook = (extra) => alc(home, ['auto-recall', '--no-gate', '--bank', 'h', '--prompt', 'payment module deploy', ...extra]);
  const page1 = hook(['--max-chars', '3000']);
  assert.equal(page1.code, 0, page1.err);
  assert.ok(page1.out.length <= 3000, String(page1.out.length));
  assert.match(page1.out, /\n\+\d+ more evidence lines \(\d+ sessions?\) did not fit: call context_recall with resume="[0-9a-f]{10}" to read them\n<\/memory hits>\n[^<\n]*context_apply[^<\n]*\n$/);
  // 작은 예산으로 여러 쪽에 나눠 이어 읽어도, 끝까지 읽으면 상한 없는 원장의 원문을 모두 덮는다
  const pages = follow(home, page1.out, 1500);
  assert.ok(pages.length >= 2, `pages ${pages.length}`);
  const uncapped = hook(['--max-chars', '0']).out;
  assert.doesNotMatch(uncapped, /did not fit/);
  const union = evIds([page1.out, ...pages].join('\n'));
  for (const id of evIds(uncapped)) assert.ok(union.has(id), `ev#${id}`);
  // 1쪽에 글자 그대로 실린 줄은 다시 싣지 않는다
  const shown = new Set(page1.out.split('\n').filter((l) => /^[▶-] ev#/.test(l)));
  for (const p of pages) for (const l of p.split('\n')) assert.ok(!shown.has(l), l);
  // 마지막 쪽에는 다음 키가 없다
  assert.doesNotMatch(pages[pages.length - 1], /resume="/);
});

test('나중 프롬프트에서도 잘리면 키를 주고, 이미 붙인 원문과 이 세션 원문은 이어 읽기에서도 빠진다', () => {
  const home = tmpHome();
  seed(home);
  const hook = (prompt) => alc(home, ['auto-recall', '--no-gate', '--bank', 'h', '--session', 'live', '--later-min-weight', '0', '--max-chars', '3000', '--prompt', prompt]);
  const first = hook('payment module deploy');
  const later = hook('zebraquill deploy result');
  assert.equal(later.code, 0, later.err);
  assert.match(later.out, /^<memory hits: new past context/);
  assert.ok(later.out.length <= 3000);
  const pages = follow(home, later.out, 8000);
  assert.ok(pages.length >= 1);
  const firstIds = evIds(first.out);
  for (const id of evIds(pages.join('\n'))) assert.ok(!firstIds.has(id), `ev#${id} was attached on the first prompt`);
});

test('같은 키는 같은 결과, 출력이 상한 안이면 예전과 같고 기록도 남기지 않는다, --no-resume 은 끈다', () => {
  const home = tmpHome();
  seed(home);
  const hook = (extra) => alc(home, ['auto-recall', '--no-gate', '--bank', 'h', '--prompt', 'payment module deploy', ...extra]).out;
  const a = hook(['--max-chars', '3000']);
  assert.equal(hook(['--max-chars', '3000']), a);
  const key = /resume="([0-9a-f]{10})"/.exec(a)[1];
  const r1 = alc(home, ['recall', '--resume', key]).out;
  assert.equal(alc(home, ['recall', '--resume', key]).out, r1);
  // 꺼도 상한은 그대로 지키고 안내 줄만 없다
  const off = hook(['--max-chars', '3000', '--no-resume']);
  assert.ok(off.length <= 3000);
  assert.doesNotMatch(off, /did not fit/);
  // 상한 안에 들어가는 출력: 안내 줄 없음, 새 기록 없음
  const home2 = tmpHome();
  seed(home2, 2);
  const small = alc(home2, ['auto-recall', '--no-gate', '--bank', 'h', '--prompt', 'payment module deploy']).out;
  assert.match(small, /<\/memory hits>\n[^<\n]*context_apply[^<\n]*\n$/);
  assert.doesNotMatch(small, /did not fit/);
  assert.equal(fs.existsSync(path.join(home2, 'resume')), false);
});

test('기록 파일에는 원장 글이 없다(검색 인자와 줄 해시만)', () => {
  const home = tmpHome();
  seed(home);
  const out = alc(home, ['auto-recall', '--no-gate', '--bank', 'h', '--prompt', 'payment module deploy', '--max-chars', '3000']).out;
  assert.match(out, /zebraquill/);
  const files = fs.readdirSync(path.join(home, 'resume'), { recursive: true }).filter((f) => String(f).endsWith('.json'));
  assert.equal(files.length, 1);
  const raw = fs.readFileSync(path.join(home, 'resume', String(files[0])), 'utf8');
  assert.doesNotMatch(raw, /zebraquill|result/);
  const rec = JSON.parse(raw);
  assert.equal(rec.search.query, 'payment module deploy');
  assert.ok(rec.rest.length > 0 && rec.rest.every((h) => /^[0-9a-f]{8}$/.test(h)));
});

test('그사이 새 기록으로 원장이 바뀌면 알리고, 지금 원장에서 1쪽에 없던 줄을 준다', (t) => {
  const home = tmpHome();
  seed(home);
  const out = alc(home, ['auto-recall', '--no-gate', '--bank', 'h', '--prompt', 'payment module deploy', '--max-chars', '3000']).out;
  const key = /resume="([0-9a-f]{10})"/.exec(out)[1];
  const s = new Store({ file: bankFile(home, 'h'), bank: 'h', now: () => NOW });
  for (let i = 0; i < 5; i++) s.log({ role: 'user', text: `payment module deploy hotfix ${i} rollback plan`, session: `new${i}` });
  s.close();
  const ctx = createContext({ home });
  t.after(() => ctx.close());
  const r = runTool('context_recall', { resume: key }, ctx);
  assert.equal(r.data.same, false);
  assert.match(r.text, /memory changed since this ledger was built/);
  assert.ok(r.data.shown > 0);
  assert.equal(runTool('context_recall', { resume: key }, ctx).text, r.text);
});

test('context_recall 결과가 예산을 넘치면 resume 키를 주고, 키 오류는 알아보게 알린다', (t) => {
  const home = tmpHome();
  seed(home);
  const ctx = createContext({ home, defaultBank: 'h' });
  t.after(() => ctx.close());
  const r = runTool('context_recall', { query: 'payment module deploy', limit: 30, budget: 800 }, ctx);
  assert.ok(r.data.resume, 'resume key');
  assert.match(r.text, new RegExp(`resume="${r.data.resume}"`));
  const more = runTool('context_recall', { resume: r.data.resume }, ctx);
  assert.match(more.text, /^<memory hits resume /);
  assert.ok(evIds(more.text).size > 0);
  // 키 형식·없는 키·인자 없음
  assert.throws(() => runTool('context_recall', { resume: 'nope' }, ctx), (e) => e.code === 'INVALID_INPUT');
  assert.throws(() => runTool('context_recall', { resume: '0123456789' }, ctx), (e) => e.code === 'NOT_FOUND' && /search again with query/.test(e.message));
  assert.throws(() => runTool('context_recall', {}, ctx), (e) => e.code === 'INVALID_INPUT');
  // 예산 안이면 키가 없다
  const home2 = tmpHome();
  seed(home2, 2);
  const ctx2 = createContext({ home: home2, defaultBank: 'h' });
  t.after(() => ctx2.close());
  assert.equal(runTool('context_recall', { query: 'payment module deploy', budget: 8000 }, ctx2).data.resume, null);
});

test('순수 함수: 줄 풀기, 남은 줄, 쪽 나누기, 키 읽기, 바뀐 원장', () => {
  const full = ['<memory hits: x>', '# 회상: "q"', '## 원문', '### 세션 a', '▶ ev#1 user: one', '- ev#2 agent: two', '### 세션 b', '▶ ev#3 user: three', '검색어에 걸린 묶음 3개 중 2개만 표시함', '</memory hits>'].join('\n');
  assert.deepEqual(evidenceLines(full).map((c) => c.text), ['▶ ev#1 user: one', '- ev#2 agent: two', '▶ ev#3 user: three']);
  assert.equal(evidenceLines(full)[2].session, '### 세션 b');
  const shownText = '▶ ev#1 user: one\n- ev#2 agent: tw…';
  const { rest, shownHashes } = restOf(full, shownText);
  assert.deepEqual(rest.map((c) => c.text), ['- ev#2 agent: two', '▶ ev#3 user: three']);
  assert.deepEqual(shownHashes, [lineHash('▶ ev#1 user: one')]);
  const all = { rest: rest.map((c) => c.hash), shown: shownHashes, fp: fingerprint(evidenceLines(full).map((c) => c.text).join('\n')), restEv: [2, 3], shownEv: [1, 2] };
  // 훅이 남기는 기록: 이미 실린 에이전트 발화(ev#2)는 남은 줄에 넣지 않는다
  const rec = { ...all, rest: all.rest.slice(1), restEv: [3] };
  const c = resumeCandidates(full, rec);
  assert.equal(c.same, true);
  // 1쪽에 이미 실린(좁은 발췌라도) 사용자 외 발화는 다시 싣지 않는다
  assert.deepEqual(c.cands.map((x) => x.text), ['▶ ev#3 user: three']);
  const c0 = resumeCandidates(full, { ...all, shownEv: [1] });
  assert.deepEqual(c0.cands.map((x) => x.pos), [0, 1]);
  const p = renderResume({ key: 'abcdef0123', offset: 0, budget: 120, ...c0, shownLines: 1 });
  assert.match(p.text, /### 세션 a\n- ev#2 agent: two/);
  // 오프셋으로 다음 쪽
  const p2 = renderResume({ key: 'abcdef0123', offset: 1, budget: 8000, ...c0, shownLines: 1 });
  assert.doesNotMatch(p2.text, /ev#2/);
  assert.match(p2.text, /ev#3/);
  assert.equal(p2.next, null);
  // 바뀐 원장: 사라진 줄은 세고, 새 줄은 뒤에 붙인다
  const changed = full.replace('▶ ev#3 user: three', '▶ ev#3 user: three!').replace('</memory hits>', '- ev#9 user: nine\n</memory hits>');
  const d = resumeCandidates(changed, rec);
  assert.equal(d.same, false);
  assert.equal(d.missing, 1);
  assert.deepEqual(d.cands.map((x) => x.text), ['▶ ev#3 user: three!', '- ev#9 user: nine']);
  assert.deepEqual(d.lost, []);
  // 원문 ev#3 이 지금 원장에서 아예 빠지면 id 와 훅 때 순서 자리를 돌려준다
  const dropped = full.replace('▶ ev#3 user: three\n', '');
  assert.deepEqual(resumeCandidates(dropped, rec).lost, [{ id: 3, pos: 0 }]);
  assert.deepEqual(parseResumeKey('abcdef0123+17'), { key: 'abcdef0123', offset: 17 });
  assert.deepEqual(parseResumeKey(' "abcdef0123" '), { key: 'abcdef0123', offset: 0 });
  assert.throws(() => parseResumeKey('ABC'), /resume must be the key/);
});

test('기록은 날짜 폴더에 두고 오래된 날 폴더는 지운다', () => {
  const home = tmpHome();
  const day = (s) => new Date(`${s}T12:00:00Z`);
  assert.equal(saveRecord(home, 'aaaaaaaaaa', { v: 1 }, day('2026-12-01')), true);
  assert.deepEqual(loadRecord(home, 'aaaaaaaaaa', day('2026-12-02')), { v: 1 });
  assert.equal(saveRecord(home, 'bbbbbbbbbb', { v: 1 }, day('2026-12-05')), true);
  assert.equal(fs.existsSync(path.join(home, 'resume', '2026-12-01')), false);
  assert.equal(loadRecord(home, 'aaaaaaaaaa', day('2026-12-05')), null);
});

/** 게이트 시험용: 세션 60개 중 3의 배수만 드문 낱말(kestrelvane harbor)을 담는다. 나머지는 흔한 낱말만 맞는 약한 세션이다. */
function seedMixed(home) {
  const s = new Store({ file: bankFile(home, 'h'), bank: 'h', now: () => NOW });
  let x = 7;
  const word = () => {
    x = (x * 1103515245 + 12345) % 2147483648;
    return `w${(x >>> 8).toString(36).slice(0, 5)}`;
  };
  const words = (k) => Array.from({ length: k }, word).join(' ');
  const rows = [];
  for (let i = 0; i < 60; i++) {
    const ts = `2026-11-${String(1 + (i % 28)).padStart(2, '0')}T0${i % 10}:00:00Z`;
    const tag = i % 3 === 0 ? 'kestrelvane harbor ' : '';
    rows.push({ ts, role: 'user', session: `s${i}`, text: `${tag}payment module deploy check ${i}: ${words(40)}` });
    rows.push({ ts, role: 'agent', session: `s${i}`, text: `${tag}payment module deploy result ${i}: ${words(120)}` });
  }
  // 드문 낱말의 가중치가 서도록 관계없는 기록을 더한다
  for (let i = 0; i < 200; i++) rows.push({ ts: '2026-10-01T00:00:00Z', role: 'user', session: `f${i}`, text: `${words(30)} module` });
  s.importEvents(rows);
  s.close();
}
const weakSessions = (t) => [...t.matchAll(/세션 s(\d+) /g)].map((m) => Number(m[1])).filter((i) => i % 3 !== 0);

test('정밀도 게이트가 뺀 약한 세션은 이어 읽기에서도 나오지 않고, 남은 강한 줄은 끝까지 이어 읽으면 모두 덮는다', (t) => {
  const home = tmpHome();
  seedMixed(home);
  const hook = (extra) => alc(home, ['auto-recall', '--bank', 'h', '--prompt', 'kestrelvane harbor payment deploy', ...extra]);
  // 게이트를 끄면 약한 세션도 원장에 있다(이 기록이 게이트를 시험한다는 확인)
  assert.ok(weakSessions(hook(['--max-chars', '0', '--no-gate']).out).length > 0);
  const uncapped = hook(['--max-chars', '0']).out;
  assert.deepEqual(weakSessions(uncapped), []);
  assert.match(uncapped, /Possible matches/);
  const page1 = hook(['--max-chars', '3000']);
  assert.equal(page1.code, 0, page1.err);
  assert.ok(page1.out.length <= 3000);
  const key = /resume="([0-9a-f]{10})"/.exec(page1.out)?.[1];
  assert.ok(key, 'resume key');
  // 안내 줄의 수는 게이트가 남긴 줄 중 실리지 못한 것만 센다
  const told = Number(/\+(\d+) more evidence lines/.exec(page1.out)[1]);
  const pages = follow(home, page1.out, 1500);
  const all = pages.join('\n');
  assert.deepEqual(weakSessions(all), [], 'gate-removed sessions came back through resume');
  // 원장이 바뀌지 않았으므로 "바뀌었다"는 안내가 없다(게이트 전 원장으로 지문을 만든다)
  assert.doesNotMatch(all, /memory changed/);
  const union = evIds([page1.out, ...pages].join('\n'));
  for (const id of evIds(uncapped.replace(/Possible matches[^\n]*/g, ''))) assert.ok(union.has(id), `ev#${id}`);
  const lines = pages.flatMap((p) => p.split('\n').filter((l) => /^[▶-] ev#/.test(l)));
  assert.equal(lines.length, told);
  // 도구로 같은 키를 부른 결과도 같다
  const ctx = createContext({ home });
  t.after(() => ctx.close());
  const r = runTool('context_recall', { resume: key }, ctx);
  assert.equal(r.data.same, true);
  assert.equal(r.data.added, 0);
});

test('context_recall 에 query 없이 queries 만 주면 첫 묶음을 질의로 찾는다. resume·query·queries 가 모두 없을 때만 오류', (t) => {
  const home = tmpHome();
  seed(home, 6);
  const ctx = createContext({ home, defaultBank: 'h' });
  t.after(() => ctx.close());
  const only = runTool('context_recall', { queries: ['zebraquill deploy', 'payment module'] }, ctx);
  assert.equal(only.data.query, 'zebraquill deploy');
  assert.deepEqual(only.data.queries, ['payment module']);
  assert.ok(only.data.events.length > 0);
  // query 를 준 것과 같은 결과
  const same = runTool('context_recall', { query: 'zebraquill deploy', queries: ['payment module'] }, ctx);
  assert.equal(only.text, same.text);
  // 묶음 하나, 배열 안 배열, JSON 문자열로 온 묶음도 받는다
  assert.ok(runTool('context_recall', { queries: ['payment module'] }, ctx).data.events.length > 0);
  assert.equal(runTool('context_recall', { queries: [['payment', 'module']] }, ctx).data.query, 'payment module');
  assert.equal(runTool('context_recall', { queries: '["payment module"]' }, ctx).data.query, 'payment module');
  for (const bad of [{}, { queries: [] }, { queries: null }, { limit: 3 }]) {
    assert.throws(() => runTool('context_recall', bad, ctx), (e) => e.code === 'INVALID_INPUT' && /needs query \(search text\), queries/.test(e.message), JSON.stringify(bad));
  }
});

test('CLI recall: --also 만 주어도 찾고, 질의·--also·--resume 이 모두 없으면 오류', () => {
  const home = tmpHome();
  seed(home, 6);
  const r = alc(home, ['recall', '--bank', 'h', '--also', 'zebraquill deploy', '--also', 'payment module']);
  assert.equal(r.code, 0, r.err);
  assert.match(r.out, /# 회상: "zebraquill deploy"/);
  const bad = alc(home, ['recall', '--bank', 'h']);
  assert.equal(bad.code, 1);
  assert.match(bad.err, /INVALID_INPUT/);
});

test('이어 읽기 줄이기: 이미 실린 에이전트 발화는 빼고, 다른 에이전트 발췌는 줄이며, 사용자 발화는 그대로 둔다', () => {
  const shown = new Set(shownEvents('▶ ev#1 user: a\n▶ ev#2 agent [900자 중 일부]: b\nPossible matches: ev#3 title'));
  assert.deepEqual([...shown], [1, 2]);
  assert.equal(wanted('▶ ev#2 agent: longer b', shown), false);
  assert.equal(wanted('▶ ev#1 user: longer a', shown), true);
  assert.equal(wanted('▶ ev#3 agent: c', shown), true);
  assert.equal(wanted('- #7 [decision·확정] x: y', shown), true);
  const long = `▶ ev#4 agent: ${'filler '.repeat(100)}kestrel ${'filler '.repeat(100)}`;
  const slim = slimLine(long, ['kestrel']);
  assert.match(slim, /^▶ ev#4 agent \[\d+자 중 일부\]: ….*kestrel.*…$/);
  assert.ok(slim.length < RESUME_AGENT_WIDTH + 40, String(slim.length));
  const user = long.replace('agent', 'user');
  assert.equal(slimLine(user, ['kestrel']), user);
});

test('정밀도 게이트가 최신이라서 남긴 약한 세션은 1쪽이나 이어 읽기에 나오고, 나머지 약한 세션은 나오지 않는다', () => {
  const home = tmpHome();
  seedMixed(home);
  const s = new Store({ file: bankFile(home, 'h'), bank: 'h', now: () => NOW });
  s.importEvents([
    { ts: '2026-10-15T00:00:00Z', role: 'user', session: 'older', text: 'harbor quota was two before the review' },
    { ts: '2026-11-29T00:00:00Z', role: 'user', session: 'latest', text: 'harbor quota nine' },
  ]);
  s.close();
  // harbor 하나로는 기준에 못 미친다(약한 단위). 최신 것만 남는지 본다
  const hook = (extra) => alc(home, ['auto-recall', '--bank', 'h', '--prompt', 'kestrelvane harbor payment deploy', ...extra]);
  const page1 = hook(['--max-chars', '3000']);
  assert.equal(page1.code, 0, page1.err);
  const told = Number(/\+(\d+) more evidence lines/.exec(page1.out)[1]);
  const pages = follow(home, page1.out, 1500);
  const all = [page1.out, ...pages].join('\n');
  assert.match(all, /harbor quota nine/);
  assert.doesNotMatch(all, /^[▶-] .*harbor quota was two/m);
  assert.deepEqual(weakSessions(pages.join('\n')), []);
  assert.equal(pages.flatMap((p) => p.split('\n').filter((l) => /^[▶-] ev#/.test(l))).length, told);
});
