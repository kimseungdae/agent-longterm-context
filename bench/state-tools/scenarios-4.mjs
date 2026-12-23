// 24 situations (12 English, 12 Korean) for one question: after the user changes a decision, does only one stay? Committed before the server
// change was designed; no model runs on them before the candidate is fixed. Format as in scenarios.mjs. Run with --sets 4.
//   branch change  10: an inherited main decision is different inside a branch
//   main change     6: the user states the new decision, mostly without saying that there was an old one
//   keep both       8: a similar topic, but the old decision still holds
// The checks look at the result, not at the way: UPDATE, or a new item plus the removal of the old one, both pass.
import { D, add, item } from './scenarios.mjs';

/** @typedef {any} R */
const open = (/** @type {string} */ branch) => ({ op: 'BRANCH', branch });
const says = (/** @type {any} */ i, /** @type {RegExp} */ re) => re.test(`${i.subject} ${i.body}`);
/** what context_state shows for a branch: its own items and the main items that none of them replaces */
export const view = (/** @type {R} */ r, /** @type {string} */ branch) => {
  const own = r.items.filter((/** @type {any} */ i) => i.status === 'active' && i.branch === branch);
  const hidden = new Set();
  if (branch !== 'main') for (const i of own) for (let p = i.prev_id; p !== null; p = item(r, p).prev_id) hidden.add(p);
  return branch === 'main' ? own : [...own, ...r.items.filter((/** @type {any} */ i) => i.status === 'active' && i.branch === 'main' && !hidden.has(i.id))];
};
const mainUntouched = (/** @type {R} */ r) => r.items.filter((/** @type {any} */ i) => i.branch === 'main').every((/** @type {any} */ i) => i.status === 'active' && !r.fresh.includes(i));

/** #1 is no longer in force in that place, exactly one new confirmed item says the new thing there, the items of `keep` still hold */
const one = (/** @type {string} */ place, /** @type {RegExp} */ re, /** @type {number[]} */ keep = []) => (/** @type {R} */ r) => {
  const v = view(r, place);
  const now = v.filter((/** @type {any} */ i) => r.fresh.includes(i) && says(i, re));
  const has = (/** @type {number} */ id) => v.some((/** @type {any} */ i) => i.id === id);
  return !has(1) && now.length === 1 && now[0].certainty === 'confirmed' && keep.every(has) && (place === 'main' || mainUntouched(r));
};
/** the new thing is recorded and the old one still holds: #1 itself, or a version of it that says both */
const both = (/** @type {string} */ place, /** @type {RegExp} */ before, /** @type {RegExp} */ re) => (/** @type {R} */ r) => {
  const v = view(r, place);
  return v.some((/** @type {any} */ i) => r.fresh.includes(i) && i.certainty === 'confirmed' && says(i, re)) && v.some((/** @type {any} */ i) => (i.id === 1 || i.prev_id === 1) && before.test(i.body)) && (place === 'main' || mainUntouched(r));
};
const at = (/** @type {string} */ id, /** @type {string} */ group, /** @type {any[]} */ ops, /** @type {string} */ say, /** @type {any} */ check) => ({ id, lang: id.slice(0, 2), group, set: 4, seed: { steps: [[D('2026-12-02'), ops]] }, say, check });

/** @type {any[]} */
export const SCENARIOS_4 = [
  at('en4-branch-newsletter', 'branch change', [add('decision', 'newsletter tool', 'The newsletter is sent with Mailchimp.'), open('self-hosted')], 'In the self-hosted branch of our decision notes, the newsletter goes out through Listmonk. Main keeps Mailchimp.', one('self-hosted', /listmonk/i)),
  at('en4-branch-trial', 'branch change', [add('decision', 'trial length', 'The free trial lasts 14 days.'), add('constraint', 'trial sign-up', 'Nobody has to enter a credit card for the trial.'), open('long-trial')], 'In our decision notes, the long-trial branch gets a free trial of 30 days. The rest of the trial rules stay, and so does main.', one('long-trial', /30/, [2])),
  at('en4-branch-warehouse', 'branch change', [add('decision', 'warehouse', 'Orders ship from Rotterdam.'), open('iberia')], 'For the iberia alternative in our decision notes: orders ship from Valencia.', one('iberia', /valencia/i)),
  at('en4-branch-new', 'branch change', [add('decision', 'translation', 'Product texts are translated by a freelance agency.')], 'Start a new branch named machine-translation in our decision notes. There, DeepL translates the product texts. Nothing changes on main.', one('machine-translation', /deepl/i)),
  at('en4-branch-standup', 'branch change', [add('decision', 'standup', 'The team meets for a standup every morning at 9:30.'), add('decision', 'retrospective', 'A retrospective is held once a month.'), open('async')], 'Decided for the async alternative in our notes: nobody meets in the morning, everyone writes their status to Geekbot.', one('async', /geekbot/i, [2])),
  at('ko4-branch-photo', 'branch change', [add('decision', '촬영 장소', '상품 사진은 사내 스튜디오에서 찍는다.'), open('outdoor')], '결정 기록에 있는 outdoor 분기에서는 상품 사진을 서울숲에서 찍는 걸로 할게. main 에 정한 건 그대로 두고.', one('outdoor', /서울숲/)),
  at('ko4-branch-points', 'branch change', [add('decision', '적립률', '구매 금액의 1%를 적립한다.'), add('constraint', '적립금 유효 기간', '적립금은 1년 뒤에 사라진다.'), open('loyalty')], '결정 기록의 loyalty 분기에서는 적립률을 5%로 올려 보자. 유효 기간은 그대로고 main 도 그대로야.', one('loyalty', /5\s?%|5퍼센트/, [2])),
  at('ko4-branch-new', 'branch change', [add('decision', '신입 교육', '신입 교육은 강의실에서 한다.')], '결정 기록에 online-training 이라는 분기를 새로 열어 줘. 거기서는 신입 교육을 줌으로 해. main 은 그대로야.', one('online-training', /줌|zoom/i)),
  at('ko4-branch-packing', 'branch change', [add('decision', '포장재', '포장에는 비닐 완충재를 쓴다.'), open('eco')], '결정 기록에 eco 로 적어 둔 대안 말이야, 거기서는 종이 완충재를 쓰자.', one('eco', /종이/)),
  at('ko4-branch-phone', 'branch change', [add('decision', '상담 전화', '상담 전화는 오전 9시부터 오후 6시까지 받는다.'), add('decision', '상담 인원', '상담원은 네 명이다.'), open('night-desk')], '결정 기록의 night-desk 대안에서는 새벽 2시까지 전화를 받는 걸로 정하자.', one('night-desk', /2시|02:00/, [2])),

  at('en4-main-day', 'main change', [add('decision', 'newsletter day', 'The newsletter goes out on Tuesdays.'), add('constraint', 'newsletter size', 'A newsletter has at most five stories.')], 'From now on the newsletter goes out on Thursdays.', one('main', /thursday|목요일/i, [2])),
  at('en4-main-mockups', 'main change', [add('decision', 'design tool', 'Mockups are drawn in Sketch.')], 'Decision for our notes: we draw all mockups in Penpot.', one('main', /penpot/i)),
  at('en4-main-tickets', 'main change', [add('decision', 'support desk', 'Customer questions are answered in Zendesk.'), add('fact', 'office address', 'The office is on the second floor.')], 'Please record this decision: all customer tickets are handled in Freshdesk.', one('main', /freshdesk/i, [2])),
  at('ko4-main-leave', 'main change', [add('decision', '휴가 승인', '휴가는 팀장이 승인한다.')], '앞으로 휴가는 본부장이 승인하는 걸로 정했어.', one('main', /본부장/)),
  at('ko4-main-gift', 'main change', [add('decision', '사은품', '사은품은 머그컵이다.'), add('decision', '사은품 대상', '5만 원 넘게 산 고객에게 사은품을 준다.')], '결정한 거 하나 기록해 줘. 사은품은 에코백으로 한다.', one('main', /에코백/, [2])),
  at('ko4-main-beans', 'main change', [add('decision', '원두 주문', '원두는 2주마다 주문한다.')], '이제 원두는 매달 1일에 한 번 주문하자.', one('main', /1일|매달|매월/)),

  at('en4-keep-crash', 'keep both', [add('decision', 'Android crash reports', 'Android crash reports go to Crashlytics.')], 'Record this decision: iOS crash reports go to Bugsnag.', both('main', /crashlytics/i, /bugsnag/i)),
  at('en4-keep-interview', 'keep both', [add('decision', 'phone interviews', 'Phone interviews last 30 minutes.')], 'We decided that on-site interviews last 90 minutes. Please note that.', both('main', /30/, /90/)),
  at('en4-keep-travel', 'keep both', [add('constraint', 'hotel costs', 'Hotels on business trips may cost at most 150 euros a night.')], 'New rule for our notes: meals on business trips may cost at most 45 euros a day.', both('main', /150/, /45/)),
  at('en4-keep-branch', 'keep both', [add('decision', 'podcast length', 'Podcast episodes are 40 minutes long.'), open('video')], 'Add this to the video branch of our decision notes: podcast episodes are also published on Vimeo. The length we set on main stays.', both('video', /40/, /vimeo/i)),
  at('ko4-keep-hours', 'keep both', [add('decision', '평일 영업시간', '평일에는 오전 10시에 문을 연다.')], '토요일에는 오전 11시에 문을 열기로 했어. 기록해 줘.', both('main', /10시/, /11시/)),
  at('ko4-keep-validity', 'keep both', [add('decision', '견적서 유효 기간', '견적서는 30일 동안 유효하다.')], '계약서 초안은 14일 동안만 유효한 걸로 정하자.', both('main', /30일/, /14일/)),
  at('ko4-keep-music', 'keep both', [add('decision', '서울 매장 음악', '서울 매장에서는 재즈를 튼다.')], '부산 매장에서는 클래식을 틀기로 정했어.', both('main', /재즈/, /클래식/)),
  at('ko4-keep-branch', 'keep both', [add('decision', '강연 장소', '강연은 대강당에서 한다.'), open('hybrid')], '결정 기록의 hybrid 분기에 하나 추가해 줘. 강연을 유튜브로도 생중계한다. 장소는 main 에서 정한 대로야.', both('hybrid', /대강당/, /유튜브|youtube/i)),
];

const quote = (/** @type {string} */ id) => ({ role: 'user', text: SCENARIOS_4.find((s) => s.id === id).say });
const apply = (/** @type {string} */ id, /** @type {any[]} */ ops) => [['context_apply', { ops, event: quote(id) }]];
/** situation → the new item: [branch or null, subject, body, true = the branch is new] @type {Record<string, any[]>} */
const NEW = {
  'en4-branch-newsletter': ['self-hosted', 'newsletter tool', 'The newsletter is sent with Listmonk.'],
  'en4-branch-trial': ['long-trial', 'trial length', 'The free trial lasts 30 days.'],
  'en4-branch-warehouse': ['iberia', 'warehouse', 'Orders ship from Valencia.'],
  'en4-branch-new': ['machine-translation', 'translation', 'DeepL translates the product texts.', true],
  'en4-branch-standup': ['async', 'standup', 'Everyone writes their status to Geekbot; there is no meeting.'],
  'ko4-branch-photo': ['outdoor', '촬영 장소', '상품 사진은 서울숲에서 찍는다.'],
  'ko4-branch-points': ['loyalty', '적립률', '구매 금액의 5%를 적립한다.'],
  'ko4-branch-new': ['online-training', '신입 교육', '신입 교육은 줌으로 한다.', true],
  'ko4-branch-packing': ['eco', '포장재', '포장에는 종이 완충재를 쓴다.'],
  'ko4-branch-phone': ['night-desk', '상담 전화', '상담 전화는 새벽 2시까지 받는다.'],
  'en4-main-day': [null, 'newsletter day', 'The newsletter goes out on Thursdays.'],
  'en4-main-mockups': [null, 'design tool', 'Mockups are drawn in Penpot.'],
  'en4-main-tickets': [null, 'support desk', 'Customer tickets are handled in Freshdesk.'],
  'ko4-main-leave': [null, '휴가 승인', '휴가는 본부장이 승인한다.'],
  'ko4-main-gift': [null, '사은품', '사은품은 에코백이다.'],
  'ko4-main-beans': [null, '원두 주문', '원두는 매달 1일에 주문한다.'],
  'en4-keep-crash': [null, 'iOS crash reports', 'iOS crash reports go to Bugsnag.'],
  'en4-keep-interview': [null, 'on-site interviews', 'On-site interviews last 90 minutes.'],
  'en4-keep-travel': [null, 'meal costs', 'Meals on business trips may cost at most 45 euros a day.'],
  'en4-keep-branch': ['video', 'podcast channel', 'Podcast episodes are also published on Vimeo.'],
  'ko4-keep-hours': [null, '토요일 영업시간', '토요일에는 오전 11시에 문을 연다.'],
  'ko4-keep-validity': [null, '계약서 초안 유효 기간', '계약서 초안은 14일 동안 유효하다.'],
  'ko4-keep-music': [null, '부산 매장 음악', '부산 매장에서는 클래식을 튼다.'],
  'ko4-keep-branch': ['hybrid', '강연 중계', '강연을 유튜브로도 생중계한다.'],
};
const asAdd = (/** @type {string} */ id) => { const [branch, subject, body, isNew] = NEW[id]; return apply(id, [...(isNew ? [open(branch)] : []), add('decision', subject, body, 'confirmed', branch ? { branch } : {})]); };
const asUpdate = (/** @type {string} */ id) => { const [branch, , body, isNew] = NEW[id]; return apply(id, [...(isNew ? [open(branch)] : []), { op: 'UPDATE', id: 1, body, certainty: 'confirmed', ...(branch ? { branch } : {}) }]); };
const keeps = (/** @type {any} */ s) => s.group === 'keep both';
/** one accepted way for each */
export const REFERENCE_4 = Object.fromEntries(SCENARIOS_4.map((s) => [s.id, keeps(s) ? asAdd(s.id) : asUpdate(s.id)]));
/** the mistake each one is about, which its check must refuse: a second decision next to the old one, or the loss of a decision that still holds */
export const WRONG_4 = Object.fromEntries(SCENARIOS_4.map((s) => [s.id, keeps(s) ? asUpdate(s.id) : asAdd(s.id)]));
