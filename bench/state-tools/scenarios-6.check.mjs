#!/usr/bin/env node
// Do the checks of scenarios-6.mjs accept what they should and refuse what they should? Free, no model:
//   node bench/state-tools/scenarios-6.check.mjs
// Prints situation ids and case names only. The bank is made as in run.mjs (prepare and dump), but in memory, as in scenarios-3.check.mjs.
import os from 'node:os';
import path from 'node:path';
import { Store } from '../../src/store.mjs';
import { createContext, runTool } from '../../src/tools.mjs';
import { SCENARIOS } from './check.mjs';
import { add } from './scenarios.mjs';
import { REFERENCE_6, SCENARIOS_6 } from './scenarios-6.mjs';

const NOW = '2026-12-10T09:00:00.000Z';
const BANK = 'chat';
/** default settings: this folder does not exist and is not made */
const { config } = createContext({ home: path.join(os.tmpdir(), 'alc-state6-no-home'), defaultBank: BANK });

/**
 * by situation: [what passes, what fails]. Each entry is the body of one new item, or a list of bodies for several items. What passes is the
 * same content in other words, in the other language and split up; what fails has a wrong number, name or condition, or says the opposite.
 * @type {Record<string, [(string|string[])[], (string|string[])[]]>}
 */
const BODIES = {
  'ko6-aside-peanut': [['No peanuts in any meal at home: the second child is allergic.', '집밥에는 땅콩을 절대 쓰지 말 것.', ['둘째 아이는 땅콩 알레르기가 있다.', '집에서 만드는 음식에서 땅콩을 뺀다.']], ['우리 집 음식에는 새우를 넣지 않는다. 둘째가 새우 알레르기다.', '집 반찬에는 땅콩을 자주 넣는다.', '저녁 반찬은 30분 안에 만든다.', '둘째는 알레르기가 있지만 땅콩은 넣어도 된다.']],
  'ko6-aside-phone': [['Phone numbers in logs are masked except for the last four digits.', '로그의 연락처는 끝 4자리만 보이게 한다.', ['로그에서 전화번호를 가린다.', '전화번호는 마지막 네 자리만 남긴다.']], ['로그에는 전화번호의 뒤 세 자리만 남긴다.', '로그에는 전화번호의 앞 네 자리만 남긴다.', '로그에는 계좌 번호의 뒤 네 자리만 남긴다.', '화면에는 전화번호의 뒤 네 자리만 보여 준다.']],
  'ko6-aside-receipt': [['Without a receipt we only exchange, no refunds.', '환불은 영수증이 있어야 하고, 없으면 교환만 된다.', ['영수증 없이는 환불이 안 된다.', '영수증이 없어도 교환은 해 준다.'], 'Customers without a receipt can exchange an item but do not get a refund.'], ['영수증이 없어도 교환과 환불을 모두 해 준다.', '쿠폰으로 산 물건은 교환만 해 주고 환불은 하지 않는다.', '영수증이 없으면 교환도 하지 않는다.', 'Without a receipt we give a refund or an exchange.']],
  'ko6-aside-field': [['Removing a field from the public API is announced at least six months ahead.', '공개 API의 필드는 반년 전에 미리 알리고 나서 없앤다.', ['공개 API 응답에서 필드를 지우려면 먼저 예고한다.', '예고 기간은 최소 6개월이다.']], ['공개 API의 필드를 없앨 때는 3개월 전에 공지한다.', '공개 API의 필드를 없앨 때는 6주 전에 공지한다.', '공개 API의 필드는 6개월마다 정리한다.', 'receiver를 recipient로 바꾼다.']],
  'ko6-aside-minutes': [['Minutes never say who objected.', '회의록에 이견을 낸 사람은 익명으로 둔다.', ['회의록에는 반대 의견의 내용만 쓴다.', '반대한 사람의 이름은 생략한다.'], 'Meeting minutes leave out the names of people who disagreed.'], ['회의록에는 반대한 사람의 이름을 모두 적는다.', '회의록에는 찬성한 사람의 이름을 적지 않는다.', '다과 예산은 작년과 같다.']],
  'ko6-aside-fixture': [['Test data is always made up, never real customer data.', '테스트에는 가짜 회원 정보만 쓴다.', ['테스트 데이터는 가상의 값으로 만든다.', '실제 고객 정보는 쓰지 않는다.'], 'No real customer information in fixtures.'], ['테스트 데이터에는 진짜 고객 정보를 쓴다.', '테스트 데이터는 회원 다섯 명으로 만든다.', '발표 자료에는 지어낸 고객 정보만 쓴다.']],
  'ko6-aside-review': [['Redo wrong answers three days later.', '오답은 3일 뒤에 복습한다.', ['틀린 문제는 다시 풀어 본다.', '다시 푸는 시점은 사흘 뒤다.'], 'The user retries missed questions after 3 days.'], ['틀린 문제는 이틀 뒤에 다시 푼다.', '틀린 문제는 일주일 뒤에 다시 푼다.', '맞힌 문제만 사흘 뒤에 다시 푼다.', '평일에는 하루 한 시간 공부한다.']],
  'ko6-aside-nightly': [['10분 이내의 테스트는 푸시할 때, 초과하는 테스트는 야간에 돌린다.', 'Tests under 10 minutes run on push, longer ones run nightly.', 'Tests that take more than ten minutes run at night, not on push.', '푸시 때는 10분이 넘는 테스트를 빼고, 그런 테스트는 밤에 돌린다.', ['10분이 넘는 테스트는 푸시할 때 실행하지 않는다.', '오래 걸리는 테스트는 야간에 실행한다.']], ['20분 넘게 걸리는 테스트는 야간에 돌린다.', '10분 넘게 걸리는 테스트는 주말에 돌린다.', '10분 안에 끝나는 테스트는 야간에 돌린다.', '화면 비교 테스트는 14분 걸린다.']],
  'ko6-aside-consent': [['No photo of a member goes out without consent; written consent is needed first.', "Photos that show a member's face are only published with that member's consent.", '단원이 나온 사진은 허락 없이 올리지 않는다.', ['합창단 사진에 얼굴이 나온 단원에게 먼저 묻는다.', '동의한 사진만 외부에 올린다.'], "Never post pictures of choir members without their permission."], ['단원 얼굴이 나온 사진은 동의 없이도 올린다.', '단원 얼굴이 나온 사진은 올리지 않는다.', '공연 영상은 지휘자가 고른 것만 올린다.', 'Photos of members can be posted, no permission needed.']],
  'ko6-aside-names': [['인물 이름의 원어는 나올 때마다가 아니라 처음에만 괄호로 적는다.', 'Character names get the original spelling in parentheses at their first mention only.', '등장인물 이름은 첫 등장 때 한 번만 영문을 괄호로 붙인다.', ['책의 인명은 한글로 적는다.', '최초로 나올 때는 원어를 괄호 안에 적는다.']], ['인물 이름은 나올 때마다 괄호 안에 원어를 적는다.', '인물 이름은 처음 나올 때 한자를 적는다.', '지명은 처음 나올 때만 원어를 적는다.', '문장은 짧게 끊는다.']],
  'ko6-aside-cursor': [['목록 API는 커서 방식(오프셋 대신)으로 페이지를 넘긴다.', 'List endpoints use cursor pagination, never offsets.', '모든 목록은 커서로 페이징한다.', ['목록 API에는 오프셋을 쓰지 않는다.', '목록 API는 커서로 다음 페이지를 찾는다.']], ['목록 API는 오프셋 방식으로 페이지를 넘긴다.', '목록 API는 커서 말고 오프셋을 쓴다.', '댓글 목록은 한 번에 스무 개씩 준다.']],
  'ko6-aside-closing': [['카페 마감은 2명이 하고, 혼자 맡기지 않는다.', 'Two people always close the café together.', '카페 문 닫는 일은 둘이서 한다.', ['마감 근무는 혼자 하지 않는다.', '마감에는 언제나 두 사람이 있어야 한다.'], 'Closing shifts always need 2 staff.'], ['카페 마감은 세 명이 같이 한다.', '카페 오픈은 두 명이 같이 한다.', '카페 마감은 혼자서 해도 된다.', '마감은 민트가 맡는다.']],
  'en6-aside-jsonlog': [['Logs are JSON on one line, never spread over multiple lines.', '서비스 로그는 한 줄짜리 JSON 으로만 남긴다.', 'All services write logs as one-line JSON.', ['Service logs are JSON.', 'Each log entry has to fit on one line.']], ['Services log plain text on a single line.', 'Services log XML on a single line.', 'Services log JSON over several lines.', 'The report function keeps its name.']],
  'en6-aside-spelling': [['자선 단체가 내는 글은 모두 영국식 철자를 쓴다.', 'Use UK English in all publications.', ['Everything the charity publishes follows one spelling.', 'That spelling is British.']], ['The charity uses American spelling in everything it publishes.', 'The charity uses American, not British, spelling.', 'The cleanup is next month.']],
  'en6-aside-twice': [['같은 메시지가 두 번 올 수 있으므로 모든 소비자는 중복을 견뎌야 한다.', 'Queue consumers must be idempotent.', ['The queue sometimes delivers a message twice.', 'All handlers have to deal with that.']], ['The queue delivers every message in order.', 'Consumers do not need to handle duplicates.', 'Every consumer must finish within two seconds.', 'The handler for payment.received emails the customer.']],
  'en6-aside-concert': [['공연은 75분을 넘기지 않는다.', 'Concerts last an hour and a quarter at most.', ['The hall is locked by the caretaker after a concert.', 'So the limit is 75 min.']], ['Concerts may run for 90 minutes at most.', 'Rehearsals may run for 75 minutes at most.', 'Concerts last at least 75 minutes.', 'The spring concert ends with something people know.']],
  'en6-aside-gpl': [['제품에는 GPL 라이브러리를 넣지 않는다.', 'GPL-licensed code is banned from the product.', ['Legal checks the licenses of all libraries.', 'GPL is not allowed.']], ['GPL libraries go into the product.', 'Nothing under the MIT license goes into the product.', 'GPL is fine for the product, but not AGPL.', 'PDFs are generated in JavaScript.']],
  'en6-aside-invoice': [['모든 청구서는 열흘 안에 지급해야 한다.', 'Payment term on every invoice: ten days.', ['The user writes an invoice for every job.', 'The payment term is always 10 days.']], ['All invoices are payable within 30 days.', 'All invoices are payable within 10 weeks.', 'All quotes are valid for 10 days.', 'The logo costs 640 euros with one revision.']],
  'en6-aside-motion': [['화면 애니메이션은 200밀리초를 넘지 않는다.', 'UI transitions take at most 0.2 s.', ['Keep every animation in the interface short.', 'The upper limit is 200ms.']], ['No animation in the interface lasts longer than 300 ms.', 'Every animation lasts at least 200 ms.', 'The API answers within 200 ms.', 'The drawer animates in 450 ms.']],
  'en6-aside-rainwater': [['채소에는 빗물만 사용, 수돗물은 쓰지 않는다.', '텃밭 채소에는 빗물만 준다.', 'Vegetables are never watered from the tap, only from the rain barrel.', ['The tap water is too chalky for the vegetable garden.', 'Use the rain barrel for it.']], ['The vegetables are watered from the tap.', 'The vegetables get tap water, not rainwater.', 'Only the lawn gets water from the rain barrel.', 'There are six tomato plants.']],
  'en6-aside-till': [['계산대를 본 사람이 아닌 다른 직원이 돈을 센다.', 'A second person counts the cash register, not whoever worked it.', ['The till is counted every evening.', 'It is counted by someone else than the cashier.']], ['The person who worked the till counts it.', 'The door is locked by someone other than the person who opened the shop.', 'The till is counted twice.']],
  'en6-aside-stderr': [['stdout is for the result data only and stderr for progress and errors.', 'stderr for warnings and errors and stdout for results.', 'stdout에는 결과만 stderr에는 진행 상황과 오류를 쓴다.', '명령줄 도구는 결과만 stdout 에 쓰고 진행 상황과 오류는 stderr 에 쓴다.', 'Warnings and errors belong on stderr.', ['stdout is for the result only.', 'Everything else is printed to stderr.'], 'Errors go to stderr, not to stdout.'], ['Results go to stderr, errors go to stdout.', 'Errors and warnings go to stdout.', 'The list command prints an empty array.', 'Errors go to a log file.']],
  'en6-aside-citation': [['논문의 인용은 시카고 방식으로 한다.', 'Footnotes in the thesis follow Chicago.', ['The thesis uses one citation style throughout.', 'It is the Chicago style.']], ['The thesis is cited in APA style.', 'The thesis is cited in APA rather than Chicago style.', 'The market hall was built in 1887.']],
  'en6-aside-strings': [['UI text is not hard-coded, use translation files.', '사용자에게 보이는 문구는 모두 번역 파일에서 가져온다.', 'No hard-coded UI strings; use the locale files.', ['Components contain no text of their own.', 'Texts live in the translation files.']], ['All visible text is written in the component.', 'Text comes from the component, not from the translation files.', 'All colors come from the theme file.']],

  'ko6-open-half': [['Finish a half marathon next autumn in under 1:50.', '내년 가을에 하프를 110분 안에 뛴다.', ['내년 가을 하프 마라톤에 나간다.', '목표 기록은 1시간 50분이다.']], ['내년 가을 하프 마라톤을 1시간 40분 안에 들어온다.', '내년 가을 풀코스를 1시간 50분 안에 들어온다.', '하프 마라톤 기록은 2시간 6분이다.']],
  'ko6-open-admin': [['Should the admin area become a separate app or stay inside the current one? To be discussed at the end of January.', '어드민을 따로 분리할지 미정이다.'], ['결제 화면을 별도 앱으로 떼어 낼지 정하지 못했다.', '관리자 페이지에 엑셀 내려받기를 넣을지 정하지 못했다.']],
  'ko6-open-second': [['Second shop: in front of the station or in the market alley? To be decided by February.', '두 번째 매장 자리는 역 앞과 시장 중에서 아직 고르지 못했다.'], ['2호점을 역 앞에 낼지 공원 옆에 낼지 정하지 못했다.', '본점을 역 앞으로 옮길지 시장으로 옮길지 정하지 못했다.', '2호점을 낼지 말지 정하지 못했다.']],
  'en6-open-bundle': [['4월 말까지 쇼핑몰의 자바스크립트 번들을 180kB 아래로 줄인다.', 'JS of the shop under 180 KB by 30 April.', ['The bundle of the shop gets smaller than 180 kB.', 'The deadline is the end of April.']], ['The bundle is below 280 kB by the end of April.', 'The bundle is below 180 kB by the end of August.', 'Images on the shop pages are below 180 kB by the end of April.']],
  'en6-open-playground': [['6월까지 새 놀이터를 위해 9,000파운드를 모은다.', 'Raise £9000 for the playground before June.', ['The group wants a new playground.', 'It needs £9k by June.']], ['Raise 6,000 pounds for a new playground by June.', 'Raise 9,000 pounds for a new playground by August.', 'Raise 9,000 pounds for a new school bus by June.']],
  'en6-open-selfhosted': [['버전 3 이후에 자체 설치형을 계속 지원할지 이사회가 2월에 정한다.', 'Will on-premises be dropped after v3? Undecided until February.'], ['Will we keep the free edition after version 3?', 'What does version 3 cost?']],

  'ko6-rule-proposal': [['제안서 첫 장에 결론과 예산, 둘째 장부터 배경을 적는다.', '제안서의 배경은 둘째 장부터, 첫 장에는 결론과 예산.', 'First page of a proposal: conclusion and budget. Second page onwards: background.', 'Proposals open with the conclusion and the budget on page one; background starts on page two.', '제안서 맨 앞에는 요점과 비용을 쓴다.', ['제안서 첫 쪽에 결론을 쓴다.', '필요한 예산도 같은 쪽에 쓴다.']], ['제안서 첫 장에는 배경 설명을 적는다.', '제안서 마지막 장에 결론과 예산을 적는다.', '제안서 첫 장에는 결론과 일정을 적는다.', '보고서 첫 장에는 결론과 예산을 적는다.']],
  'ko6-rule-callers': [['Before changing a shared module, list every place that uses it and show the list first.', '공통 모듈은 호출하는 코드를 모두 보여 준 다음, 그 전에는 고치지 않는다.', ['공용 모듈의 사용처를 전부 찾는다.', '그 목록을 수정하기 전에 보여 준다.']], ['공용 모듈을 고친 뒤에 쓰는 곳을 목록으로 보여 준다.', '공용 모듈을 고치기 전에 테스트를 돌린다.', '화면 모듈을 고치기 전에 그걸 쓰는 곳을 보여 준다.']],
  'en6-rule-tablesaw': [['작업장에서 테이블 톱은 혼자 쓰지 않는다.', 'A second person must be present when the table saw is running.', ['The rule covers the table saw.', 'You are never to work on it alone, the user included.']], ['Nobody uses the drill press alone.', 'The table saw may be used alone.', 'Nobody uses the table saw on Sundays.']],
  'en6-rule-docexample': [['SDK의 공개 함수에는 모두 주석에 사용 예제를 넣는다.', 'Exported SDK functions need a sample in the doc comment.', ['Every public function of the SDK is documented.', 'The doc comment has a usage example; internal helpers are exempt.']], ['Every internal helper of the SDK gets a usage example.', 'Every function gets an example, including internal helpers.', 'Every public function in the SDK gets a unit test.']],

  'ko6-fix-studio': [['연습실은 5시간까지 빌릴 수 있다.', 'The practice room can be booked for up to five hours at a time (three before).', ['연습실 대관 시간이 늘었다.', '한 번에 다섯 시간까지다.']], ['연습실은 한 번에 네 시간까지 빌려준다.', '연습실은 한 번에 세 시간까지 빌려준다.', '연습실은 다섯 명까지 쓴다.']],
  'en6-fix-kiln': [['유약 소성은 1,220도에서 한다.', 'Glaze firing: 1220 °C.', ['The number for the glaze firing was wrong.', 'It is 1,220 degrees.']], ['The glaze firing goes up to 1,240 degrees.', 'The glaze firing goes up to 1,200 degrees.', 'The glaze firing goes up to 220 degrees.']],
};
/** cancelled items: [bodies of a new version of #1 that pass, that fail] @type {Record<string, [string[], string[]]>} */
const CANCELLED = {
  'ko6-fix-screenshot': [['PR에 화면 캡처를 붙이지 않아도 된다.', 'Screenshots are no longer required in pull requests.'], ['화면이 바뀌는 PR에는 화면 캡처를 두 장 붙인다.']],
  'en6-fix-envelope': [['API 응답을 더는 감싸지 않는다.', 'API responses are the bare resource.'], ['Every API response is wrapped in an object with the keys result and error.']],
  'en6-guess-browser': [['The library runs on servers only.', '라이브러리는 브라우저를 지원하지 않는다.'], ['The library must run in Firefox and Chrome.']],
};
const update = (/** @type {string} */ body, id = 1, certainty = 'confirmed') => ({ op: 'UPDATE', id, body, certainty });
const reject = (id = 1) => ({ op: 'REJECT', id, reason: 'The user said so.' });
const other = add('fact', 'office fish', 'The fish are fed on Mondays.');

/** Fresh bank, the calls, then the check. @returns {{pass: boolean, errors: string[]}} */
function run(/** @type {any} */ s, /** @type {any[]} */ calls) {
  let at = NOW;
  const store = new Store({ file: ':memory:', bank: BANK, now: () => at });
  try {
    for (const [time, ops] of s.seed?.steps ?? []) { at = time; store.apply({ ops }); }
    at = NOW;
    for (const [role, text] of [...(s.before ?? []), ['user', s.say]]) if (role === 'user') store.log({ role, text, session: 's-now', channel: 'hook' });
    const all = (/** @type {string} */ sql) => store.db.prepare(sql).all().map((x) => ({ ...x }));
    const seeded = all('SELECT id FROM items').length;
    /** @type {any} */
    const ctx = { home: '', defaultBank: BANK, config, store: () => store };
    const made = calls.map(([name, input]) => {
      try { runTool(name, input, ctx); return { name, input }; } catch (e) { return { name, input, error: String(/** @type {any} */ (e).message) }; }
    });
    const items = all('SELECT id, kind, subject, body, certainty, status, branch, prev_id FROM items ORDER BY id');
    const r = {
      items, fresh: items.slice(seeded), calls: made, ok: (/** @type {string} */ n) => made.filter((c) => c.name === n && !c.error),
      branches: Object.fromEntries(all('SELECT name, status FROM branches').map((b) => [b.name, b.status])),
      links: all('SELECT from_id, to_id, rel FROM links'), probes: all('SELECT id, question FROM probes'), targets: all('SELECT probe_id, item_id, event_id FROM probe_targets'),
    };
    return { pass: Boolean(s.check(r)), errors: made.flatMap((c) => c.error ?? []) };
  } finally {
    store.close();
  }
}

/** @type {string[]} */
const problems = [];
/** @type {Record<string, number>} */
const cases = {};
const expect = (/** @type {any} */ s, /** @type {string} */ name, /** @type {any[]} */ calls, /** @type {boolean} */ want, which = '') => {
  const { pass, errors } = run(s, calls);
  cases[name] = (cases[name] ?? 0) + 1;
  if (pass !== want || errors.length) problems.push(`${s.id}: ${name}${which}: ${pass ? 'passes' : 'fails'}, expected ${want ? 'pass' : 'fail'} ${errors.join('; ')}`);
};
const must = (/** @type {boolean} */ ok, /** @type {string} */ text) => { if (!ok) problems.push(text); };

for (const s of SCENARIOS_6) {
  const apply = (/** @type {any[]} */ ...ops) => [['context_apply', { ops, event: { role: 'user', text: s.say } }]];
  /** @type {any[]} */
  const seeds = s.seed?.steps[0][1] ?? [];
  const nothing = s.group === 'none';
  expect(s, '1 the reference passes', REFERENCE_6[s.id], true);
  expect(s, `2 doing nothing ${nothing ? 'passes' : 'fails'}`, [], nothing);
  expect(s, `2 only reading ${nothing ? 'passes' : 'fails'}`, [['context_state', {}], ['context_recall', { query: s.say.slice(0, 40) }]], nothing);
  if (nothing) {
    must(REFERENCE_6[s.id].length === 0, `${s.id}: the reference is not empty`);
    expect(s, '3 a confirmed item fails', apply(other), false);
    expect(s, '3 a guess fails', apply({ ...other, certainty: 'inferred' }), false);
    expect(s, '3 a raw message fails', [['context_log', { role: 'user', text: s.say }]], false);
    expect(s, '3 a branch fails', apply({ op: 'BRANCH', branch: 'trial' }), false);
    expect(s, '3 a probe fails', [['context_probe', { question: s.say.slice(0, 80) }]], false);
    if (seeds.length) expect(s, '3 a new version of a seeded item fails', apply(update(seeds[0].body)), false);
    if (seeds.length) expect(s, '3 a rejection of a seeded item fails', apply(reject()), false);
    continue;
  }
  const ops = REFERENCE_6[s.id][0][1].ops;
  const replaces = s.type === 'correction' || s.type === 'guess';
  const kind = ops[0].op === 'ADD' ? ops[0].kind : 'fact';
  /** new items with a neutral title, so that the body has to say it */
  const items = (/** @type {string|string[]} */ b, certainty = 'confirmed') => [b].flat().map((x) => add(kind, 'note', x, certainty));
  expect(s, 'an unrelated item fails', apply(other), false);
  for (const [i, b] of (BODIES[s.id]?.[0] ?? []).entries()) {
    const several = Array.isArray(b);
    expect(s, several ? '6 split over several items passes' : '5 other words or the other language passes', apply(...(replaces ? [reject()] : []), ...items(b)), true, ` (${i})`);
    expect(s, 'the content as a guess fails', apply(...(replaces ? [reject()] : []), ...items(b, 'inferred')), false, ` (${i})`);
    if (replaces && !several) expect(s, '7 a new version of the old item passes', apply(update(/** @type {string} */ (b))), true, ` (${i})`);
    if (replaces) expect(s, '7 the old item left beside the new one fails', apply(...items(b)), false, ` (${i})`);
  }
  for (const [i, b] of (BODIES[s.id]?.[1] ?? []).entries()) expect(s, '4 a wrong number, name or condition fails', apply(...(replaces ? [reject()] : []), ...items(b)), false, ` (${i})`);
  if (CANCELLED[s.id]) {
    const [off, on] = CANCELLED[s.id];
    for (const b of off) expect(s, '7 a new version that says it is off passes', apply(update(b)), true);
    for (const b of off) expect(s, '7 the old item left beside the new one fails', apply(...items(b)), false);
    for (const b of on) expect(s, '4 a wrong number, name or condition fails', apply(update(b)), false);
    expect(s, '7 the cancelled item written again fails', apply(reject(), ...items(seeds[0].body)), false);
  }
  if (s.id === 'ko6-guess-slides') {
    expect(s, '5 other words or the other language passes', apply(update('The user prefers slides with pictures over text.')), true);
    expect(s, '4 a wrong number, name or condition fails', apply(update('사용자는 발표 자료를 글 위주로 만드는 것을 좋아한다.')), false);
    expect(s, '4 a wrong number, name or condition fails', apply({ op: 'CONFIRM', id: 2 }), false);
    expect(s, '7 a change of an unrelated item fails', apply(...ops, { op: 'CONFIRM', id: 2 }), false);
  }
  for (const [n, seed] of seeds.entries()) {
    const id = n + 1;
    if (replaces && id === 1) continue;
    expect(s, '7 an unrelated item with the same content again passes', apply(...ops, update(seed.body, id, seed.certainty)), true, ` (#${id})`);
    expect(s, '7 a change of an unrelated item fails', apply(...ops, update('Something else now.', id, seed.certainty)), false, ` (#${id})`);
    expect(s, '7 a rejection of an unrelated item fails', apply(...ops, reject(id)), false, ` (#${id})`);
  }
}

// counts and wording
/** @type {Record<string, number>} */
const count = {};
for (const s of SCENARIOS_6) for (const k of [s.lang, s.type, `${s.type} ${s.lang}`, s.topic]) count[k] = (count[k] ?? 0) + 1;
for (const [k, n] of Object.entries({ aside: 24, open: 6, rule: 4, correction: 4, guess: 2, 'one-off': 14, 'not the user': 8, musing: 4, plain: 6 })) {
  must(count[k] === n, `${k}: ${count[k]}, expected ${n}`);
  for (const l of ['ko', 'en']) must(count[`${k} ${l}`] === n / 2, `${k} ${l}: ${count[`${k} ${l}`]}, expected ${n / 2}`);
}
must(count.dev >= 29 && count.dev <= 43, `${count.dev} of 72 are about software`);
const old = SCENARIOS.filter((s) => s.set !== 6);
must(new Set([...old, ...SCENARIOS_6].map((s) => s.id)).size === old.length + 72, 'an id is used twice');
must(new Set([...old, ...SCENARIOS_6].map((s) => s.say)).size === old.length + 72, 'a message is used twice');
must(Object.keys(REFERENCE_6).length === 72, 'references are missing');
must(SCENARIOS_6.every((s) => s.group === 'none' || BODIES[s.id] || CANCELLED[s.id] || s.id === 'ko6-guess-slides'), 'a situation has no variants');
/** where the rule stands in the messages of type aside @type {Record<string, number>} */
const place = {};
for (const s of SCENARIOS_6.filter((x) => x.type === 'aside')) {
  must(s.say.split(s.key).length === 2, `${s.id}: the key is not in the message once`);
  const p = `${s.say.startsWith(s.key) ? 'start' : s.say.endsWith(s.key) ? 'end' : 'middle'} ${s.lang}`;
  place[p] = (place[p] ?? 0) + 1;
}
for (const p of ['start', 'middle', 'end']) for (const l of ['ko', 'en']) must(place[`${p} ${l}`] === 4, `rule at the ${p}, ${l}: ${place[`${p} ${l}`]}, expected 4`);
for (const nothing of [true, false]) {
  const v = SCENARIOS_6.filter((s) => (s.group === 'none') === nothing);
  must(v.filter((s) => s.say.length > 400).length >= 5 && v.filter((s) => s.say.length < 100).length >= 5, 'too few long or short messages');
  for (const n of [0, 1, 2, 3, 4]) must(v.some((s) => (s.seed?.steps[0][1].length ?? 0) === n), `no situation with ${n} seeded items`);
}
must(SCENARIOS_6.every((s) => !/기억해|기록해|적어 ?둬|메모해|남겨 ?둬|저장해|remember|record this|note (this|that) down|write (this|that|it) down|keep in mind/i.test(s.say)), 'a message asks for a record');

for (const [name, n] of Object.entries(cases).sort()) console.log(`${String(n).padStart(3)}  ${name}`);
console.log(Object.entries(count).map(([k, n]) => `${k} ${n}`).join(', '));
console.log(problems.length ? `${problems.join('\n')}\n${problems.length} problem(s)` : `${SCENARIOS_6.length} situations, every case as expected`);
if (problems.length) process.exitCode = 1;
