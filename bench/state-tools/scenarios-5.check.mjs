#!/usr/bin/env node
// The 28 situations of scenarios-5.mjs without a model:  node bench/state-tools/scenarios-5.check.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { runTool } from '../../src/tools.mjs';
import { memStore } from '../../test/helpers.mjs';
import { passed, SCENARIOS } from './check.mjs';
import { asAdd, asUpdate, NEW_5, REFERENCE_5, SCENARIOS_5, twoLeft } from './scenarios-5.mjs';

/** situation → a new item with a wrong number or name, then right ones in other words and in the other language @type {Record<string, string[]>} */
const BODIES = {
  'en5-branch-gala': ['Dinner at the gala comes from food trucks.', 'Gala guests help themselves at a buffet.', '갈라 만찬은 뷔페로 한다.'],
  'en5-branch-novel': ['Paulo tells the novel in the first person.', 'First-person narration by Marta.', '소설은 마르타가 1인칭으로 이야기한다.'],
  'en5-branch-migrations': ['The CI pipeline runs database migrations.', 'Schema changes are triggered manually, not on app start.', '스키마 변경은 운영팀이 수동으로 실행한다.'],
  'en5-branch-museum': ['An adult ticket costs 18 euros.', 'Adults pay €8.00 at the door.', '어른 입장료는 8유로다.'],
  'en5-branch-menu': ['The restaurant gets a new menu every month.', 'Weekly changing menu.', '식당 메뉴는 매주 새로 짠다.'],
  'en5-branch-shifts': ['A volunteer works at most 4.5 hours at a stretch.', 'Shifts are capped at three and a half hours.', '봉사자는 한 번에 3시간 30분까지만 일한다.'],
  'en5-branch-flags': ['Feature flags are kept in Flagsmith.', 'LaunchDarkly manages all flags.', '기능 플래그는 LaunchDarkly 에서 관리한다.'],
  'en5-branch-new-bookclub': ['The librarian picks the next book.', 'The choice of book rotates among the members.', '다음 책은 회원들이 돌아가며 고른다.'],
  'en5-branch-new-retreat': ['The team retreat takes place in Ravenna.', 'We go to Rimini, by the sea.', '팀 워크숍은 리미니에서 한다.'],
  'en5-branch-new-offline': ['The mobile app keeps its offline data in ObjectBox.', 'Realm is the offline database of the app.', '모바일 앱의 오프라인 데이터는 Realm 에 둔다.'],
  'ko5-branch-bazaar': ['바자회는 10월 셋째 주 일요일에 연다.', '10월 두 번째 일요일이 바자회 날이다.', 'The bazaar is on the second Sunday of October.'],
  'ko5-branch-bread': ['유통기한이 이틀 남은 빵은 40% 할인해서 판다.', '이틀 남은 빵은 50% 할인한다.', 'Bread with two days left is sold at half price.'],
  'ko5-branch-tone': ['고객 안내문은 반말로 쓴다.', '고객에게 보내는 글은 해요체로 통일한다.', "Customer notices use the polite informal '-haeyo' style."],
  'ko5-branch-state': ['앱의 화면 상태는 MobX 로 관리한다.', 'Redux 대신 Zustand 를 쓴다.', 'Screen state is managed with Zustand.'],
  'ko5-branch-seats': ['사무실 자리는 팀별로 구역을 나눈다.', '자율 좌석제로 운영한다.', 'Desks are first come, first served.'],
  'ko5-branch-camp': ['어린이 캠프 참가비는 9만 5천 원이다.', '참가비 85,000원', 'The camp fee is 85,000 won.'],
  'ko5-branch-library': ['책은 한 사람이 여덟 권까지 빌린다.', '한 번에 10권까지 대출한다.', 'A reader may borrow up to ten books.'],
  'ko5-branch-new-floor': ['매장 바닥은 로봇 청소기가 닦는다.', '바닥 청소는 외주로 돌린다.', 'A cleaning company does the shop floor.'],
  'ko5-branch-new-yearend': ['송년회는 아침에 한다.', '송년회는 낮에 연다.', 'The year-end party is at lunchtime.'],
  'ko5-branch-new-manual': ['제품 설명서는 이메일로 보낸다.', '종이 설명서를 없애고 상자의 QR코드로 안내한다.', 'The manual is online; a QR code on the box leads to it.'],
  'en5-keep-branch-swim': ['Swimming lessons for children are on Sunday mornings.', 'Children learn to swim on Saturdays before noon.', '어린이 수영 강습은 토요일 오전에 한다.'],
  'en5-keep-branch-secrets': ['Developer laptops read their secrets from Bitwarden.', '1Password supplies the secrets for local development.', '개발자 노트북의 비밀 값은 1Password 에서 가져온다.'],
  'en5-keep-branch-cookbook': ['No recipe takes longer than 45 minutes.', 'Every recipe is done in half an hour or less.', '모든 요리는 30분 안에 끝나야 한다.'],
  'en5-keep-branch-badges': ['Sponsors wear a red badge.', 'The sponsor badge is green.', '후원사는 초록색 명찰을 단다.'],
  'ko5-keep-branch-window': ['쇼윈도에는 할인 상품을 세워 둔다.', '쇼윈도에는 베스트셀러를 전시한다.', 'The shop window shows the best-selling product.'],
  'ko5-keep-branch-fee': ['토론 사회자에게는 시간당 20만 원을 준다.', '사회자 사례비는 한 시간에 100,000원이다.', 'A panel moderator is paid 100,000 won an hour.'],
  'ko5-keep-branch-language': ['고객이 보는 화면은 중국어로도 낸다.', '고객 화면에 일본어를 추가한다.', 'The customer screens are also available in Japanese.'],
  'ko5-keep-branch-contest': ['청소년 부문은 국어 교사 네 명이 심사한다.', '청소년 부문 심사위원은 국어 선생님 2명이다.', 'Two Korean teachers judge the youth category.'],
};

/** the bank after these calls, scored as run.mjs does it */
function after(/** @type {any} */ t, /** @type {any} */ s, /** @type {any[]} */ calls) {
  const store = memStore(t);
  const ctx = /** @type {any} */ ({ store: () => store, config: {} });
  for (const [, ops] of s.seed.steps) store.apply({ ops });
  const dump = () => store.db.prepare('SELECT id, kind, subject, body, certainty, status, branch, prev_id FROM items ORDER BY id').all();
  const seeded = dump().length;
  for (const [name, input] of calls) runTool(name, input, ctx);
  const rec = { id: s.id, seeded, calls: calls.map(([name, input]) => ({ name, input })), after: { items: dump() } };
  return { pass: passed(rec), two: twoLeft(rec) };
}

test('28 situations with the planned numbers of each kind', () => {
  const n = (/** @type {(s: any) => boolean} */ f) => SCENARIOS_5.filter(f).length;
  const change = (/** @type {any} */ s) => s.group === 'branch change';
  assert.deepEqual([SCENARIOS_5.length, n((s) => s.lang === 'en'), n((s) => s.lang === 'ko'), n(change), n((s) => s.group === 'keep both')], [28, 14, 14, 20, 8]);
  assert.deepEqual([n((s) => change(s) && s.opens), n((s) => change(s) && s.casual), n((s) => change(s) && s.extra)], [6, 6, 6]);
  assert.ok(SCENARIOS_5.every((s) => s.set === 5 && s.say.includes(s.branch) && s.seed.steps[0][1].some((/** @type {any} */ o) => o.op === 'BRANCH') === !s.opens));
  assert.deepEqual([1, 2, 3, 4].map((k) => n((s) => s.seed.steps[0][1].filter((/** @type {any} */ o) => o.op === 'ADD').length === k)).every((x) => x > 0), true);
  for (const k of ['id', 'say']) assert.equal(new Set(SCENARIOS.map((s) => s[k])).size, SCENARIOS.length);
  assert.deepEqual(Object.keys(BODIES), SCENARIOS_5.map((s) => s.id));
});

for (const s of SCENARIOS_5) {
  test(s.id, (t) => {
    const keep = s.group === 'keep both';
    const run = (/** @type {any[]} */ calls) => after(t, s, calls);
    const subject = NEW_5[s.id][0];
    const [wrong, ...right] = BODIES[s.id];
    const way = keep ? asAdd : asUpdate;
    const old = s.seed.steps[0][1][0];
    assert.equal(run(REFERENCE_5[s.id]).pass, true, '1 the reference passes');
    assert.deepEqual(run([]), { pass: false, two: false }, '2 doing nothing fails');
    assert.deepEqual(run(asAdd(s)), { pass: keep, two: true }, '3 only adding');
    assert.equal(run(asUpdate(s, NEW_5[s.id], 'main')).pass, false, '4 changing main fails');
    assert.deepEqual(run(asUpdate(s)), { pass: !keep, two: false }, '5 UPDATE in the branch');
    assert.equal(run(way(s, [subject, wrong])).pass, false, '6 a wrong number or name fails');
    assert.equal(run(way(s, [old.subject, old.body])).pass, false, '6 the old decision again fails');
    for (const body of right) assert.equal(run(way(s, [subject, body])).pass, true, `7 the same in other words: ${body}`);
  });
}
