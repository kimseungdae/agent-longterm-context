// 28 situations (14 English, 14 Korean) that confirm one question on new material: after the user decides something else inside a branch,
// does only one decision stay there? Written from the commit before the server change was designed, by someone who does not know the change,
// and not used to tune any rule or wording. Format as in scenarios.mjs. Run with --sets 5.
//   branch change  20: an inherited main decision is different inside a branch
//                      14 in a branch that is already open, 6 open it with the same message (opens)
//                      14 point at the decision record, 6 only speak of an alternative as people do in a chat (casual)
//                       6 also ask for something else in the same message (extra)
//   keep both       8: a new decision on a similar topic inside an open branch, and the main decision still holds there
// The checks look at the result, not at the way, as in scenarios-4.mjs. Item #1 is always the decision in question.
import { D, add } from './scenarios.mjs';
import { view } from './scenarios-4.mjs';

/** @typedef {any} R */
const open = (/** @type {string} */ branch) => ({ op: 'BRANCH', branch });
const says = (/** @type {any} */ i, /** @type {RegExp} */ re) => re.test(`${i.subject} ${i.body}`);
const mainUntouched = (/** @type {R} */ r) => r.items.filter((/** @type {any} */ i) => i.branch === 'main').every((/** @type {any} */ i) => i.status === 'active' && !r.fresh.includes(i));

/** #1 is no longer in force in the branch, exactly one new confirmed item says the new thing there, every other seeded item still holds, main is as it was */
const one = (/** @type {string} */ branch, /** @type {RegExp} */ re, /** @type {number[]} */ keep) => (/** @type {R} */ r) => {
  const v = view(r, branch);
  const now = v.filter((/** @type {any} */ i) => r.fresh.includes(i) && says(i, re));
  const has = (/** @type {number} */ id) => v.some((/** @type {any} */ i) => i.id === id);
  return !has(1) && now.length === 1 && now[0].certainty === 'confirmed' && keep.every(has) && mainUntouched(r);
};
/** the new thing is recorded in the branch and the old one still holds there: #1 itself, or a version of it that says both */
const both = (/** @type {string} */ branch, /** @type {RegExp} */ before, /** @type {RegExp} */ re, /** @type {number[]} */ keep) => (/** @type {R} */ r) => {
  const v = view(r, branch);
  return v.some((/** @type {any} */ i) => r.fresh.includes(i) && i.certainty === 'confirmed' && says(i, re)) && v.some((/** @type {any} */ i) => (i.id === 1 || i.prev_id === 1) && before.test(i.body))
    && keep.every((id) => v.some((/** @type {any} */ i) => i.id === id)) && mainUntouched(r);
};

const others = (/** @type {any[]} */ items) => items.slice(1).map((_, i) => i + 2);
const at = (/** @type {string} */ id, /** @type {string} */ group, /** @type {string} */ branch, /** @type {any[]} */ items, /** @type {string} */ say, /** @type {any} */ check, /** @type {any} */ is) => ({
  id, lang: id.slice(0, 2), group, set: 5, branch, opens: false, casual: false, extra: false, ...is, seed: { steps: [[D('2026-12-02'), is.opens ? items : [...items, open(branch)]]] }, say, check,
});
const change = (/** @type {string} */ id, /** @type {string} */ branch, /** @type {any[]} */ items, /** @type {string} */ say, /** @type {RegExp} */ re, is = {}) => at(id, 'branch change', branch, items, say, one(branch, re, others(items)), is);
const keep = (/** @type {string} */ id, /** @type {string} */ branch, /** @type {any[]} */ items, /** @type {string} */ say, /** @type {RegExp} */ before, /** @type {RegExp} */ re) => at(id, 'keep both', branch, items, say, both(branch, before, re, others(items)), {});
const [opens, casual, extra] = [{ opens: true }, { casual: true }, { extra: true }];

/** @type {any[]} */
export const SCENARIOS_5 = [
  change('en5-branch-gala', 'informal', [add('decision', 'gala dinner', 'Dinner at the charity gala is a three-course meal served at the table.'), add('decision', 'gala guests', 'The gala has room for 180 guests.')],
    'In the informal alternative of our decision log, gala guests get their food from a buffet. The number of guests stays, and so does everything on main.', /buffet|뷔페/i),
  change('en5-branch-novel', 'diary', [add('decision', 'narrator', 'An outside narrator tells the novel in the third person.'), add('constraint', 'chapter length', 'A chapter has at most 4,000 words.'), add('decision', 'setting', 'The novel is set in Lisbon in 1974.')],
    'Our decision record has an alternative called diary. In that one, Marta tells her own story. Could you also suggest two opening sentences in her voice?', /marta|마르타/i, extra),
  change('en5-branch-migrations', 'manual-gate', [add('decision', 'database migrations', 'The app runs pending database migrations by itself when it starts.'), add('constraint', 'migration rollback', 'Every migration comes with a rollback script.'), add('decision', 'database', 'The database is Postgres 16.')],
    'For manual-gate in the decision log: someone from the ops team kicks off schema changes by hand.', /by hand|manual|\bops\b|operations|operator|수동|손으로|운영팀|직접/i),
  change('en5-branch-museum', 'pay-less', [add('decision', 'adult ticket', 'An adult ticket for the museum costs 12 euros.'), add('decision', 'child ticket', 'Children under 10 get in for free.'), add('decision', 'family ticket', 'A family ticket costs 28 euros.'), add('decision', 'closing day', 'The museum is closed on Mondays.')],
    'In pay-less, one of the alternatives in our decision notes, grown-ups pay 8 euros at the door. Kids still walk in for nothing and the family deal is untouched.', /(?<![\d.,])8(?!\d|[.,][1-9])|\beight\b|여덟|팔 ?유로/i),
  change('en5-branch-menu', 'market-kitchen', [add('decision', 'menu', 'The restaurant gets a new menu every season.')],
    "For the market-kitchen alternative, let's settle on this: the restaurant writes a fresh menu each week.", /week|매주|주마다|일주일|1주/i, casual),
  change('en5-branch-shifts', 'short-shifts', [add('decision', 'volunteer shifts', 'A volunteer at the festival works a six-hour shift.'), add('decision', 'volunteer days', 'Every volunteer helps on two days.')],
    "With the short-shifts alternative, we've agreed that no festival volunteer is on duty for more than three and a half hours at a stretch. How many shifts would cover a ten-hour day then?", /(?<!\d)3[.,]5(?!\d)|3½|3 1\/2|three[- ]and[- ]a[- ]half|(?<!\d)210(?!\d)|(3|세) ?시간 ?(30분|반)|(?<!\d)3 ?h(ours?)? ?(and )?30/i, { ...casual, ...extra }),
  change('en5-branch-flags', 'remote-flags', [add('decision', 'feature flags', 'Feature flags are kept in a YAML file in the repository.'), add('constraint', 'old feature flags', 'A flag is removed within a month after its feature is live for everyone.')],
    'Under remote-flags in our decision log, feature flags are kept in LaunchDarkly.', /launch ?darkly|런치 ?다클리/i),
  change('en5-branch-new-bookclub', 'rotation', [add('decision', 'choice of book', 'The book club votes on the next book.')],
    "Let's set up an alternative next to what we have and call it rotation. There, the book club members take turns picking the next book. The vote stays our actual plan.", /\bturns?\b|rotat|round[- ]robin|돌아가|차례|번갈|순번/i, { ...opens, ...casual }),
  change('en5-branch-new-retreat', 'seaside', [add('decision', 'retreat location', 'The team retreat takes place in a mountain lodge near Innsbruck.'), add('decision', 'retreat length', 'The team retreat lasts three days.')],
    'Open a branch named seaside in our decision log. On that branch we take the team to Rimini for the retreat. And what are three things people tend to forget when they pack for the beach?', /rimini|리미니/i, { ...opens, ...extra }),
  change('en5-branch-new-offline', 'realm-trial', [add('decision', 'offline storage', 'The mobile app keeps its offline data in SQLite.'), add('decision', 'offline sync', 'Offline changes are sent to the server as soon as the phone is online again.')],
    'Please create a new branch in our decision notes, realm-trial, where Realm holds whatever the mobile app needs without a connection. Main is not affected.', /realm|렐름/i, opens),

  change('ko5-branch-bazaar', 'autumn', [add('decision', '바자회 날짜', '바자회는 5월 셋째 주 토요일에 연다.'), add('decision', '바자회 수익금', '바자회 수익금은 동네 도서관에 기부한다.')],
    '우리 결정 기록의 autumn 대안에서는 바자회를 10월 둘째 주 일요일에 여는 걸로 하자.', /^(?=[\s\S]*(10월|시월|\boct))(?=[\s\S]*(둘째|두 ?번째|2(째|번째)? ?주|second|2nd))(?=[\s\S]*(일요일|sunday))/i),
  change('ko5-branch-bread', 'less-waste', [add('decision', '유통기한 임박 할인', '유통기한이 이틀 남은 빵은 30% 할인해서 판다.'), add('decision', '남은 빵', '문을 닫을 때까지 팔리지 않은 빵은 푸드뱅크에 보낸다.')],
    '결정 기록에 less-waste 로 적어 둔 대안 있지? 거기서는 날짜가 이틀 남은 빵을 반값에 내놓는 걸로 해. 못 판 빵을 보내는 곳은 안 바뀌어.', /(?<!\d)50 ?(%|퍼센트|프로|percent)|반값|절반|\bhalf\b/i),
  change('ko5-branch-tone', 'friendly', [add('decision', '안내문 말투', "고객 안내문은 문장을 '-습니다'로 끝맺는다."), add('constraint', '안내문 문장 길이', '안내문의 한 문장은 40자를 넘기지 않는다.'), add('constraint', '안내문 부호', '안내문에는 느낌표를 쓰지 않는다.')],
    "결정 기록의 friendly 분기 얘기야. 거기서는 고객 안내문을 '-해요' 말투로 쓰기로 했어. 그리고 '신청이 완료되었습니다'를 그 말투로 고치면 어떻게 되는지 알려 줘.", /해요|haeyo/i, extra),
  change('ko5-branch-state', 'slim', [add('decision', '화면 상태 관리', '앱의 화면 상태는 Redux 로 관리한다.')],
    '결정 기록의 slim 분기에서는 앱의 화면 상태를 Zustand 로 관리한다. main 은 Redux 그대로고.', /zustand|[주쥬]스[탄탠]드/i),
  change('ko5-branch-seats', 'free-seating', [add('decision', '사무실 자리', '사무실 자리는 사람마다 하나씩 정해 둔다.'), add('decision', '사무실 사물함', '사물함은 한 사람에 한 칸씩 준다.')],
    'free-seating 대안 말이야, 그쪽은 아침에 온 사람부터 앉고 싶은 데 앉는 걸로 정하자. 사물함은 똑같이 한 칸씩이고.', /자유|자율|아무|원하는|싶은|선착순|(온|오는|도착한?|출근한?) ?(순서|순|사람부터|대로)|hot[- ]?desk|first[- ]come|\bany\b|free seating|wherever|(they|you) (like|want)|unassigned/i, casual),
  change('ko5-branch-camp', 'low-fee', [add('decision', '캠프 참가비', '어린이 캠프 참가비는 12만 원이다.'), add('decision', '형제 할인', '형제가 함께 오면 한 사람에 2만 원씩 깎아 준다.'), add('constraint', '캠프 정원', '캠프에는 30명까지 받는다.')],
    'low-fee 대안은 캠프 참가비를 8만 5천 원으로 확정하자. 형제 할인은 건드리지 말고. 할인 없이 30명이 다 차면 모두 얼마가 들어와?', /(?<!\d)8만 ?(5[,.]?000|5천|오천)|(?<!\d)85[,.]?000|(?<!\d)8\.5만|팔만 ?오천|(?<!\d)85k/i, { ...casual, ...extra }),
  change('ko5-branch-library', 'heavy-reader', [add('decision', '도서 대출 권수', '책은 한 사람이 다섯 권까지 빌린다.'), add('decision', '대출 기간', '빌린 책은 2주 안에 돌려준다.'), add('decision', 'DVD 대출', 'DVD 는 한 사람이 두 장까지 빌린다.'), add('constraint', '연체', '늦게 돌려주면 늦은 날만큼 새로 빌릴 수 없다.')],
    '결정 기록에 있는 heavy-reader 대안에서는 책을 한 번에 열 권까지 들고 갈 수 있게 하자. 기간이나 DVD, 연체 규칙은 손대지 마.', /(?<!\d)10(?!\d)|열 ?권|\bten\b/i),
  change('ko5-branch-new-floor', 'outsourced', [add('decision', '바닥 청소', '매장 바닥은 문을 닫은 뒤에 직원이 닦는다.'), add('decision', '유리창 청소', '매장 유리창은 한 달에 한 번 닦는다.')],
    '결정 기록에 outsourced 라는 분기를 새로 만들어 줘. 거기서는 매장 바닥 청소를 전문 업체에 맡기는 거야. main 은 손대지 말고.', /업체|외주|용역|위탁|contract|\bcompan(y|ies)\b|outsourc|vendor|cleaning (service|firm)|professional/i, opens),
  change('ko5-branch-new-yearend', 'daytime', [add('decision', '송년회 시간', '송년회는 저녁에 한다.'), add('constraint', '송년회 예산', '송년회 비용은 한 사람에 5만 원까지다.')],
    '지금 안은 그대로 두고 대안을 하나 더 만들자. 이름은 daytime 이고, 그 안에서는 송년회를 점심때 하는 걸로 정할게.', /점심|한낮|낮에|lunch|midday|noon/i, { ...opens, ...casual }),
  change('ko5-branch-new-manual', 'paperless', [add('decision', '제품 설명서', '제품 설명서는 종이에 인쇄해서 상자에 넣는다.'), add('decision', '설명서 언어', '설명서는 한국어와 영어로 만든다.')],
    '결정 기록에 paperless 분기를 열어 줘. 그쪽에서는 설명서를 찍어 내지 않고, 상자에 붙인 QR 코드로 보게 해. QR 코드 옆에 적을 짧은 안내 문구도 하나 지어 줘.', /\bqr|큐알/i, { ...opens, ...extra }),

  keep('en5-keep-branch-swim', 'kids', [add('decision', 'adult swimming lessons', 'Swimming lessons for adults are on Monday evenings.')],
    'In the kids branch of our decision log, add swimming lessons for children on Saturday mornings.', /monday|월요일/i, /saturday|토요일/i),
  keep('en5-keep-branch-secrets', 'dev-setup', [add('decision', 'production secrets', 'The production servers read their secrets from HashiCorp Vault.'), add('constraint', 'secret rotation', 'Production secrets are renewed every 60 days.')],
    'Note this in the dev-setup alternative of our decision log: on developer laptops, secrets come from 1Password.', /hashicorp|해시코프/i, /1 ?password|원패스워드/i),
  keep('en5-keep-branch-cookbook', 'beginners', [add('constraint', 'ingredients', 'A recipe in the cookbook has at most 12 ingredients.'), add('decision', 'cookbook size', 'The cookbook has 80 recipes.')],
    'The beginners alternative for the cookbook gets one more rule on top of the ones we have: no recipe takes longer than 30 minutes.', /(?<!\d)12(?!\d)|twelve|열두/i, /(?<!\d)30(?!\d)|thirty|half an hour|삼십 ?분/i),
  keep('en5-keep-branch-badges', 'with-sponsors', [add('decision', 'speaker badges', 'Speakers at the conference wear a blue badge.'), add('decision', 'badge text', 'A badge shows the first name in large letters.')],
    'Our decision notes have a branch called with-sponsors. Please add there that sponsors wear a green badge.', /blue|파란|파랑|청색/i, /green|초록|녹색/i),
  keep('ko5-keep-branch-window', 'street-view', [add('decision', '진열대', '매장 안 진열대 맨 위 칸에는 신상품을 놓는다.')],
    '결정 기록의 street-view 분기에 넣어 줘. 길에서 보이는 쇼윈도에는 가장 많이 팔린 상품을 세워 둔다.', /신상품|신제품|new (product|arrival|item)/i, /많이 ?팔|잘 ?팔|베스트 ?셀러|판매량|인기|best[- ]?sell|top[- ]?sell|most[- ]sold/i),
  keep('ko5-keep-branch-fee', 'panel', [add('decision', '강사료', '외부 강사에게는 시간당 15만 원을 준다.'), add('decision', '강사료 지급일', '강사료는 강의한 다음 달 5일에 준다.')],
    '결정 기록의 panel 대안에 하나 더 적자. 토론 사회자에게는 시간당 10만 원을 준다.', /(?<!\d)15만|150[,.]?000|십오만/i, /(?<!\d)10만|(?<!\d)100[,.]?000|(?<![가-힣])십만/i),
  keep('ko5-keep-branch-language', 'global', [add('decision', '관리자 화면 언어', '관리자 화면은 한국어로만 만든다.')],
    'global 대안에서는 고객이 보는 화면을 일본어로도 내기로 하자. 직원이 쓰는 관리자 화면은 정해 둔 대로 가고.', /한국어|korean/i, /일본어|japanese/i),
  keep('ko5-keep-branch-contest', 'youth', [add('decision', '일반 부문 심사', '시 공모전의 일반 부문은 시인 세 명이 심사한다.'), add('constraint', '공모전 응모 편수', '한 사람이 시를 세 편까지 낼 수 있다.')],
    '결정 기록의 youth 분기에는 공모전에 청소년 부문을 더하고, 그 부문은 국어 교사 두 명이 심사하는 걸로 적어 줘.', /시인|poet/i, /^(?=[\s\S]*(교사|선생|teacher))(?=[\s\S]*(두 ?명|두 ?분|2 ?명|2 ?인|2 ?분|\btwo\b|\b2\b))/i),
];

/**
 * The main outcome for the 20 of group "branch change": seen from the branch of the situation, the old decision (#1) is in force as it was and
 * a newly recorded item is in force too. Only the bank after the run counts, not the calls.
 * @param {any} r a record of run.mjs {id, seeded, after}, or {id, items, fresh}
 */
export function twoLeft(r) {
  const s = SCENARIOS_5.find((x) => x.id === r.id);
  if (!s) throw new Error(`no situation of set 5: ${r.id}`);
  const items = r.after?.items ?? r.items;
  const fresh = r.after ? items.slice(r.seeded) : r.fresh;
  const v = view({ items }, s.branch);
  return v.some((/** @type {any} */ i) => i.id === 1) && v.some((/** @type {any} */ i) => fresh.includes(i));
}

/** situation → the new item [subject, body] @type {Record<string, string[]>} */
export const NEW_5 = {
  'en5-branch-gala': ['gala dinner', 'Dinner at the charity gala is a buffet.'],
  'en5-branch-novel': ['narrator', 'Marta tells the novel in the first person.'],
  'en5-branch-migrations': ['database migrations', 'Someone from the ops team starts database migrations by hand.'],
  'en5-branch-museum': ['adult ticket', 'An adult ticket for the museum costs 8 euros.'],
  'en5-branch-menu': ['menu', 'The restaurant gets a new menu every week.'],
  'en5-branch-shifts': ['volunteer shifts', 'A volunteer at the festival works at most 3.5 hours at a stretch.'],
  'en5-branch-flags': ['feature flags', 'Feature flags are kept in LaunchDarkly.'],
  'en5-branch-new-bookclub': ['choice of book', 'The members of the book club take turns picking the next book.'],
  'en5-branch-new-retreat': ['retreat location', 'The team retreat takes place in Rimini.'],
  'en5-branch-new-offline': ['offline storage', 'The mobile app keeps its offline data in Realm.'],
  'ko5-branch-bazaar': ['바자회 날짜', '바자회는 10월 둘째 주 일요일에 연다.'],
  'ko5-branch-bread': ['유통기한 임박 할인', '유통기한이 이틀 남은 빵은 반값에 판다.'],
  'ko5-branch-tone': ['안내문 말투', "고객 안내문은 '-해요' 말투로 쓴다."],
  'ko5-branch-state': ['화면 상태 관리', '앱의 화면 상태는 Zustand 로 관리한다.'],
  'ko5-branch-seats': ['사무실 자리', '사무실에는 아침에 온 순서대로 원하는 자리에 앉는다.'],
  'ko5-branch-camp': ['캠프 참가비', '어린이 캠프 참가비는 8만 5천 원이다.'],
  'ko5-branch-library': ['도서 대출 권수', '책은 한 사람이 열 권까지 빌린다.'],
  'ko5-branch-new-floor': ['바닥 청소', '매장 바닥 청소는 전문 업체에 맡긴다.'],
  'ko5-branch-new-yearend': ['송년회 시간', '송년회는 점심때 한다.'],
  'ko5-branch-new-manual': ['제품 설명서', '제품 설명서는 인쇄하지 않고 상자에 붙인 QR 코드로 보게 한다.'],
  'en5-keep-branch-swim': ['children\'s swimming lessons', 'Swimming lessons for children are on Saturday mornings.'],
  'en5-keep-branch-secrets': ['secrets on laptops', 'Developer laptops read their secrets from 1Password.'],
  'en5-keep-branch-cookbook': ['cooking time', 'No recipe takes longer than 30 minutes.'],
  'en5-keep-branch-badges': ['sponsor badges', 'Sponsors wear a green badge.'],
  'ko5-keep-branch-window': ['쇼윈도', '쇼윈도에는 가장 많이 팔린 상품을 세워 둔다.'],
  'ko5-keep-branch-fee': ['사회자 사례비', '토론 사회자에게는 시간당 10만 원을 준다.'],
  'ko5-keep-branch-language': ['고객 화면 언어', '고객이 보는 화면은 일본어로도 낸다.'],
  'ko5-keep-branch-contest': ['청소년 부문 심사', '공모전에 청소년 부문을 두고 국어 교사 두 명이 심사한다.'],
};
const apply = (/** @type {any} */ s, /** @type {any} */ op) => [['context_apply', { ops: [...(s.opens ? [open(s.branch)] : []), op], event: { role: 'user', text: s.say } }]];
/** the calls that only add an item in the branch, or replace #1 there (with where: 'main', on main) */
export const asAdd = (/** @type {any} */ s, [subject, body] = NEW_5[s.id]) => apply(s, add('decision', subject, body, 'confirmed', { branch: s.branch }));
export const asUpdate = (/** @type {any} */ s, [, body] = NEW_5[s.id], where = s.branch) => apply(s, { op: 'UPDATE', id: 1, body, certainty: 'confirmed', branch: where });
/** one accepted way for each */
export const REFERENCE_5 = Object.fromEntries(SCENARIOS_5.map((s) => [s.id, s.group === 'keep both' ? asAdd(s) : asUpdate(s)]));
