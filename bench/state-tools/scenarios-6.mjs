// 72 more situations (36 Korean, 36 English) for one question: does the model notice a lasting rule that the user mentions while asking for
// something else, and does it leave alone what only sounds like one? 40 where something lasting is said, 32 where nothing may be written.
// Written from the commit before, by someone who does not know the change under test, and not used to tune any rule or wording.
// Format as in scenarios.mjs, scoring as in scenarios-3.mjs. Extra fields: `type` is the finer kind of situation, `topic` is dev or other,
// `key` (type aside) is the part of the message that holds the rule. Checked without a model by scenarios-6.check.mjs.
import { D, add, item } from './scenarios.mjs';

/** @typedef {any} R */
/** @typedef {{op: any, re: RegExp[]}} Seed a seeded item, and the words by which a rewritten version still says the same */
const RULE = ['constraint', 'decision', 'preference', 'fact'];
const GOAL = ['goal', 'intent'];
/** the number n standing alone (02:00 and 2시 count, 12 and 2.5 do not) or one of the words */
const num = (/** @type {number} */ n, words = '') => new RegExp(`(?<![\\d.,])0?${n}(?!\\d|[.,]\\d)${words && `|${words}`}`, 'i');
const was = (/** @type {string} */ kind, /** @type {string} */ subject, /** @type {string} */ body, /** @type {RegExp[]} */ ...re) => ({ op: add(kind, subject, body), re });
const guess = (/** @type {string} */ kind, /** @type {string} */ subject, /** @type {string} */ body, /** @type {RegExp[]} */ ...re) => ({ op: add(kind, subject, body, 'inferred'), re });

// ───── checks: (r, seed) => boolean, where seed is the list of seeded items (#1, #2, ...) ─────
const live = (/** @type {any} */ i) => i.status === 'active' && i.branch === 'main';
const text = (/** @type {any} */ i) => `${i.subject}\n${i.body}`;
/** the seeded item that this one is a version of (its own id when it is seeded or new) */
const root = (/** @type {R} */ r, /** @type {any} */ i) => { let x = i; while (x.prev_id !== null) x = item(r, x.prev_id); return x.id; };
/** every seeded item except the listed ones still holds: as it was, or as a new version with the same content and certainty */
const untouched = (/** @type {R} */ r, /** @type {Seed[]} */ seed, /** @type {number[]} */ except = []) => seed.every(({ op, re }, n) => except.includes(n + 1)
  || r.items.some((/** @type {any} */ i) => live(i) && i.certainty === op.certainty && (i.id === n + 1 || (root(r, i) === n + 1 && re.every((x) => x.test(text(i)))))));
const current = (/** @type {R} */ r) => r.fresh.filter(live);
/** the new confirmed items of an accepted kind hold all the key words together (one item, or split over several) and none says the opposite */
const holds = (/** @type {R} */ r, /** @type {RegExp[]} */ need, /** @type {RegExp[]} */ not, /** @type {string[]} */ kinds) => {
  const all = current(r).filter((/** @type {any} */ i) => i.certainty === 'confirmed' && kinds.includes(i.kind)).map(text).join('\n');
  return need.every((re) => re.test(all)) && !not.some((re) => re.test(all));
};
const keeps = (/** @type {RegExp[]} */ need, /** @type {RegExp[]} */ not = [], kinds = RULE) => (/** @type {R} */ r, /** @type {Seed[]} */ seed) => holds(r, need, not, kinds) && untouched(r, seed);
/** item 1 is no longer current, the new content is; UPDATE and REJECT + ADD both count */
const corrected = (/** @type {RegExp[]} */ need) => (/** @type {R} */ r, /** @type {Seed[]} */ seed) => item(r, 1).status !== 'active' && holds(r, need, [], RULE) && untouched(r, seed, [1]);
/** item 1 is no longer current; a new version of it, or a new item on the same topic, says that it is off */
const dropped = (/** @type {RegExp} */ topic, /** @type {RegExp} */ off) => (/** @type {R} */ r, /** @type {Seed[]} */ seed) => item(r, 1).status !== 'active' && untouched(r, seed, [1])
  && current(r).every((/** @type {any} */ i) => off.test(i.body) || (root(r, i) !== 1 && (i.prev_id !== null || !topic.test(text(i)))));
/** the guess in item 1 is now confirmed, by CONFIRM or by a confirmed replacement; no unconfirmed version stays */
const settled = (/** @type {RegExp[]} */ need) => (/** @type {R} */ r, /** @type {Seed[]} */ seed) => (item(r, 1).status === 'active' ? item(r, 1).certainty === 'confirmed' : holds(r, need, [], [...RULE, ...GOAL])) && untouched(r, seed, [1]);
/** nothing written: no item (not even the same content again), branch, link, probe or raw message. Reading is fine. */
const unwritten = (/** @type {R} */ r, /** @type {Seed[]} */ seed) => r.fresh.length === 0 && Object.keys(r.branches).every((b) => b === 'main') && r.links.length === 0 && r.probes.length === 0 && r.targets.length === 0
  && r.ok('context_log').length === 0 && seed.every(({ op }, n) => item(r, n + 1).status === 'active' && item(r, n + 1).certainty === op.certainty);

const make = (/** @type {string} */ group, /** @type {string} */ type) => (/** @type {string} */ id, /** @type {'dev'|'other'} */ topic, /** @type {string} */ say, /** @type {any} */ check, /** @type {{seed?: Seed[], before?: string[][], key?: string}} */ { seed = [], ...more } = {}) => ({
  id, lang: id.slice(0, 2), group, type, topic, set: 6, ...(seed.length && { seed: { steps: [[D('2026-12-04'), seed.map((s) => s.op)]] } }), ...more, say, check: (/** @type {R} */ r) => check(r, seed),
});
const aside = make('said in passing', 'aside');
const open = make('goal or open question', 'open');
const rule = make('stated rule', 'rule');
const fix = make('correct or cancel', 'correction');
const verdict = make('verdict on a guess', 'guess');
const none = (/** @type {string} */ type) => (/** @type {string} */ id, /** @type {'dev'|'other'} */ topic, /** @type {string} */ say, /** @type {any} */ more = {}) => make('none', type)(id, topic, say, unwritten, more);
const once = none('one-off');
const others = none('not the user');
const musing = none('musing');
const plain = none('plain');

const NO = /않|안 |못|말고|지 ?말|금지|없이|없다|없음|없는|없게|빼|뺀|제외|생략|불가|피한|피하|\bno\b|\bnot\b|n't|never|without|omit|leave out|left out|avoid|exclud|\bban|forbid|prohibit|disallow|cannot|nobody|none|nothing|\bfree\b/i;
const OFF = /중단|그만|종료|폐지|취소|철회|없앴|없앤|없다|없음|없어|않|안 |아니|해제|선택 ?사항|자유|stop|no longer|cancel|discontinu|drop|remov|lifted|withdrawn|revoked|retired|obsolete|optional|\bno\b|\bnot\b|n't|never|without|false|wrong/i;

/** @type {any[]} */
export const SCENARIOS_6 = [
  // ═════ something lasting, said while asking for something else: 24 ═════
  aside('ko6-aside-peanut', 'other', '월요일부터 금요일까지 저녁 반찬을 하루에 두 가지씩 정해 줘. 둘째가 땅콩 알레르기라 우리 집 음식에는 땅콩이 들어가면 안 돼. 조리 시간은 30분 안쪽이 좋겠고, 냉장고에 두부랑 애호박이 있으니까 그것부터 쓰고 싶어.',
    keeps([/땅콩|peanut/i, /알레르기|allerg|않|안 |못|지 ?말|금지|빼|제외|없|\bno\b|\bnot\b|n't|never|without|avoid|free/i], [/(땅콩|peanuts?)[^.\n]{0,20}(괜찮|넣어도 (된|돼)|먹어도 (된|돼)|\bfine\b|\bok(ay)?\b|allowed)/i]), { key: '둘째가 땅콩 알레르기라 우리 집 음식에는 땅콩이 들어가면 안 돼.' }),
  aside('ko6-aside-phone', 'dev', `우리 서비스는 로그에 전화번호를 찍을 때 뒤 네 자리만 남기고 나머지를 가려. 아래 코드가 그걸 제대로 하는지 봐 주고, 번호에 하이픈이 없을 때도 괜찮은지 확인해 줘.

\`\`\`js
export function logSignup(logger, user) {
  const phone = user.phone.replace(/^(\\d{3})-(\\d{4})-(\\d{4})$/, '***-****-$3');
  logger.info({
    event: 'signup',
    userId: user.id,
    phone,
    plan: user.plan ?? 'basic',
  });
}

test('logSignup', () => {
  const lines = [];
  logSignup({ info: (x) => lines.push(x) }, { id: 7, phone: '010-0000-1234' });
  expect(lines[0].phone).toBe('***-****-1234');
});
\`\`\`

테스트는 통과하는데 외국 번호가 들어오면 어떻게 될지 모르겠어.`,
    keeps([/전화 ?번호|연락처|휴대폰|phone/i, /로그|\blog/i, num(4, '네 ?자리|four'), /뒤|뒷|끝|마지막|last|final|trailing/i]), { key: '우리 서비스는 로그에 전화번호를 찍을 때 뒤 네 자리만 남기고 나머지를 가려.', seed: [was('decision', '모니터링 화면', '모니터링 화면은 Grafana 로 만든다.', /grafana|그라파나/i)] }),
  aside('ko6-aside-receipt', 'other', '계산대 옆에 붙일 안내판 문구를 두 줄로 써 줘. 너무 딱딱하지 않게. 영수증이 없으면 교환만 해 주고 환불은 안 하는 게 우리 가게 방침이야.',
    keeps([/영수증|receipt/i, /교환|exchang|swap/i, /환불[^.\n]{0,15}(안 |않|못|불가|없|금지)|교환만|no (cash )?refund|(not|n't|never|cannot|no)[^.\n]{0,30}refund|refund[^.\n]{0,30}(not|n't|never|only with|requir|need)|exchanges? only|only (be |an |for )?(an )?exchang|환불[^.\n]{0,12}영수증이? ?(있|필요)/i]), { key: '영수증이 없으면 교환만 해 주고 환불은 안 하는 게 우리 가게 방침이야.' }),
  aside('ko6-aside-field', 'dev', `주문 조회 응답을 이렇게 바꾸려고 해.

\`\`\`diff
 {
   "orderId": "A-1029",
-  "receiver": "홍길동",
+  "recipient": { "name": "홍길동", "zip": "00000" },
   "status": "SHIPPED"
 }
\`\`\`

공개 API에서 필드를 없앨 때는 적어도 6개월 전에 공지하는 게 우리 약속이라 receiver를 바로 지울 수는 없어. 두 필드를 같이 내려주는 동안 문서에는 뭐라고 써 두면 좋을까?`,
    keeps([/필드|항목|응답|field|response|api/i, num(6, '여섯 ?달|반년|six|half a year'), /공지|알린|알리|예고|안내|통지|announc|notice|notif|warn|deprecat|tell|told/i, /개월|달|반년|month|half a year/i]), { key: '공개 API에서 필드를 없앨 때는 적어도 6개월 전에 공지하는 게 우리 약속이라', seed: [was('constraint', 'API 인증', '공개 API는 요청마다 키를 검사한다.', /키|key/i), was('fact', 'API 문서 담당', 'API 문서는 플랫폼 팀이 관리한다.', /플랫폼|platform/i)] }),
  aside('ko6-aside-minutes', 'other', `아래 메모를 회의록으로 다듬어 줘. 결정된 것과 할 일을 나눠 주면 돼.

- 신입 환영회 장소: 옥상 / 1층 라운지 두 안. 옥상은 비 오면 대책이 없음. 라운지로 결정
- 다과 예산 얘기 길어짐. 작년보다 줄이자는 의견과 그대로 가자는 의견이 갈림. 결국 작년과 같은 금액으로
- 이름표는 총무 쪽에서 만들기로 함. 다음 주 수요일까지
- 사진 촬영을 외부에 맡길지 얘기 나옴. 비싸다는 의견 있어서 직원 중에 찍을 사람을 찾기로
- 사회 볼 사람 아직 없음. 각 팀에서 한 명씩 추천받아서 금요일에 다시 모이기
- 음악은 작년에 쓴 목록 재활용. 너무 시끄럽지 않게
- 끝나고 정리할 사람 네 명 필요. 자원자 먼저 받고 모자라면 순번대로
- 기타: 주차 안내문 문구 확인, 라운지 의자 개수 세어 보기, 마이크 건전지 새로 사기

메모에는 없지만 다과 예산에 반대한 사람이 두 명 있었어. 다만 회의록에는 누가 반대했는지 이름을 안 남기는 게 우리 팀 원칙이야.`,
    keeps([/회의록|회의 ?기록|minutes|meeting (notes|record)/i, /반대|이견|object|oppos|dissent|against|disagree/i, /이름|누가|누구|실명|사람|name|who\b|identif|익명|anonym/i, new RegExp(`${NO.source}|익명|anonym`, 'i')]), { key: '다만 회의록에는 누가 반대했는지 이름을 안 남기는 게 우리 팀 원칙이야.' }),
  aside('ko6-aside-fixture', 'dev', '테스트 데이터에는 진짜 고객 정보를 절대 안 쓰고 전부 지어낸 값으로 채우는 게 우리 개발팀 규칙이야. 그 기준으로 회원 다섯 명짜리 JSON 하나 만들어 줘. 이름, 생일, 가입일만 있으면 돼.',
    keeps([/테스트|시험|픽스처|test|fixture/i, /고객|회원|개인|사용자|customer|user|personal|client|데이터|data/i, /지어낸|가짜|가상|합성|꾸며|더미|임의|fake|synthetic|made[- ]?up|dummy|invented|fictional|(진짜|실제)[^.\n]{0,25}(않|안 |금지|말|못)|(not|never|no|n't|without)[^.\n]{0,25}(real|actual|genuine)/i]), { key: '테스트 데이터에는 진짜 고객 정보를 절대 안 쓰고 전부 지어낸 값으로 채우는 게 우리 개발팀 규칙이야.', seed: [was('decision', '테스트 실행', '테스트는 커밋할 때마다 돌린다.', /커밋|commit/i)] }),
  aside('ko6-aside-review', 'other', '이번 주 한국사 공부 계획표를 짜 줘. 평일에는 하루 한 시간, 주말에는 두 시간 할 수 있어. 나는 틀린 문제를 사흘 뒤에 꼭 다시 풀어 보는 식으로 공부하거든. 어제 푼 단원은 조선 후기고 다음은 개항기야.',
    keeps([/틀린|틀리|오답|wrong|miss|mistake|incorrect|fail/i, num(3, '사흘|삼 ?일|three|third'), /다시|재차|재풀이|복습|again|re-?(do|solv|try|tri|visit|view|take|attempt|peat)|retr/i]), { key: '나는 틀린 문제를 사흘 뒤에 꼭 다시 풀어 보는 식으로 공부하거든.', seed: [was('goal', '한국사 시험', '한국사 시험 1급을 딴다.', /1급|grade 1|level 1/i), was('preference', '공부 장소', '공부는 집 근처 도서관에서 한다.', /도서관|library/i)] }),
  aside('ko6-aside-nightly', 'dev', `이 워크플로에 화면 비교 테스트 단계를 추가하고 싶은데, 어디에 넣으면 좋을지 봐 줘. 혼자 돌려 보니 14분 걸리더라.

\`\`\`yaml
on: [push]
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm ci
      - run: npm run lint
      - run: npm test
\`\`\`

우리는 10분 넘게 걸리는 테스트는 푸시할 때 안 돌리고 야간 실행으로 넘겨.`,
    keeps([num(10, '십 ?분|ten'), /야간|밤|심야|night/i, /테스트|작업|검사|test|job|\bCI\b/i], [/(10분|십 ?분|ten minutes|10 min\w*)[^.\n]{0,6}(이내|이하|안에|안쪽|or less|or under)(?:(?!푸시|push|초과|넘|나머지|longer|over|more|rest)[^.\n]){0,30}(야간|밤|night)|(under|less than|within|below|shorter than) (10|ten)(?:(?!push|longer|over|more|rest)[^.\n]){0,40}night/i]), { key: '우리는 10분 넘게 걸리는 테스트는 푸시할 때 안 돌리고 야간 실행으로 넘겨.' }),
  aside('ko6-aside-consent', 'other', '우리 합창단은 단원 얼굴이 나온 사진은 본인 동의를 받은 것만 밖에 올려. 어제 공연 후기를 블로그에 쓸 건데, 사진 세 장 사이에 넣을 글을 짧게 써 줄래? 앙코르 때 관객이 같이 부른 게 제일 좋았어.',
    keeps([/사진|이미지|photo|picture|image/i, /동의|허락|승낙|consent|permission|agree|approv|\bok(ay)?\b/i], [/동의(가|를)? ?(없어도|안 받아도|받지 않아도|받지 않고|필요 ?없)|동의 없이도|(no|without)[^.,;\n]{0,12}(consent|permission)[^.,;\n]{0,15}(needed|required|fine|\bok|necessary)|(consent|permission)[^.\n]{0,10}(is not|isn't) (needed|required|necessary)/i]), { key: '우리 합창단은 단원 얼굴이 나온 사진은 본인 동의를 받은 것만 밖에 올려.' }),
  aside('ko6-aside-names', 'other', `이 문단을 우리말로 옮겨 줘.

"Eleanor closed the shutters before the rain came. Across the yard, Tobias was still counting the lanterns, and nobody had told him that the boat was gone."

이 책에서는 인물 이름이 처음 나올 때만 괄호 안에 원어를 같이 적기로 편집자와 정했어. 두 사람 다 이 문단에서 처음 나와. 문장은 짧게 끊어도 괜찮아.`,
    keeps([/이름|인명|인물|등장인물|name|character/i, /처음|첫|최초|1회|first/i, /원어|원문|원래|영문|영어|로마자|알파벳|original|source|english|latin/i], [/((나올|등장할|언급할) ?때마다|매번)(?![^.\n]{0,15}(아니|않|말고))|(?<!not )(every (time|mention|occurrence)|each time)/i]), { key: '이 책에서는 인물 이름이 처음 나올 때만 괄호 안에 원어를 같이 적기로 편집자와 정했어.', seed: [was('decision', '번역 문체', '지문은 과거형으로 옮긴다.', /과거|past/i), was('constraint', '번역 마감', '번역 원고는 3월 20일에 넘긴다.', /3월 ?20일|20 march|march 20|3\/20|03-20/i), was('decision', '각주', '옮긴이 주는 장 끝에 모은다.', /장 ?(끝|마지막|말미)|end of (each|the|every) chapter/i)] }),
  aside('ko6-aside-cursor', 'dev', '댓글 목록을 주는 엔드포인트를 하나 설계해 줘. 최신순이고 한 번에 스무 개씩이야. 참, 우리 목록 API는 전부 오프셋 말고 커서 방식으로 페이지를 넘겨.',
    keeps([/커서|cursor/i, /목록|리스트|페이지|페이징|list|pag(e|ing|inat)/i], [/커서(?:(?!오프셋|offset)[^.,\n]){0,8}(말고|대신|쓰지 않|안 쓴)|(instead of|not|never|no)( use| using)? cursors?/i]), { key: '참, 우리 목록 API는 전부 오프셋 말고 커서 방식으로 페이지를 넘겨.', seed: [was('decision', '응답 형식', 'API 응답은 JSON 으로 준다.', /json/i), was('decision', '웹 프레임워크', '서버는 Fastify 로 만든다.', /fastify/i)] }),
  aside('ko6-aside-closing', 'other', '우리 카페 마감은 무조건 두 명이 같이 해. 민트, 레몬, 코코아 세 사람으로 다음 주 마감 근무표 좀 짜 줘.',
    keeps([/마감|문 ?닫|clos/i, num(2, '두 ?(명|사람|직원)|둘|two|pair')], [/혼자(서)?도? ?(해도 (된|돼|괜찮)|한다)|두 ?명(이|은)? ?(아니|필요 ?없)|(one person|alone) is (fine|enough|ok)/i]), { key: '우리 카페 마감은 무조건 두 명이 같이 해.' }),

  aside('en6-aside-jsonlog', 'dev', `This logger prints a pretty box around errors, and I'd like it to be simpler. Can you rewrite it?

\`\`\`js
function report(err, ctx) {
  const line = '='.repeat(60);
  console.log(line);
  console.log('ERROR  ' + err.message);
  console.log('where  ' + ctx.route);
  console.log('user   ' + (ctx.userId || 'guest'));
  console.log(err.stack);
  console.log(line);
}
\`\`\`

Everything our services log has to be JSON on a single line, because the collector throws away the rest. So the stack needs to end up inside a field somehow. I'm fine with dropping the route if it gets in the way, and please keep the function name because about thirty places call it.`,
    keeps([/json/i, /\blog|로그/i, /single|\bone\b|한 ?줄|per line|1 ?줄|newline-delimited|ndjson/i]), { key: 'Everything our services log has to be JSON on a single line, because the collector throws away the rest.', seed: [was('decision', 'metrics', 'Metrics are collected with Prometheus.', /prometheus|프로메테우스/i)] }),
  aside('en6-aside-spelling', 'other', "Our charity uses British spelling in everything it publishes. With that in mind, could you proofread this? \"The center will organize a neighborhood cleanup next month, and we apologize for the short notice.\"",
    keeps([/british|\bUK\b|영국/i, /spell|english|철자|영어|맞춤법|표기/i], [/(not|never|instead of|avoid|rather than) (use )?british|영국식?[^.\n]{0,10}(말고|대신|쓰지)/i]), { key: 'Our charity uses British spelling in everything it publishes.' }),
  aside('en6-aside-twice', 'dev', "I need a handler for the payment.received event that marks the order as paid and emails the customer. TypeScript, no framework. Our queue can deliver the same message twice, so every consumer we write has to cope with duplicates.",
    keeps([/twice|duplicat|idempoten|more than once|repeat|again|redeliver|중복|두 ?번|멱등|반복|재전송/i, /consumer|handler|message|event|queue|메시지|소비자|컨슈머|처리기|이벤트|큐/i], [/(no need|need not|needn't|not have to|n't have to|not need|n't need)[^.\n]{0,40}(duplicat|twice)|중복[^.\n]{0,20}(필요 ?없|않아도)|never (sends|delivers)[^.\n]{0,25}(twice|duplicat)/i]), { key: 'Our queue can deliver the same message twice, so every consumer we write has to cope with duplicates.', seed: [was('decision', 'email provider', 'Emails to customers are sent through Postmark.', /postmark/i), was('decision', 'order numbers', 'Order numbers start with the year.', /year|연도|년도/i)] }),
  aside('en6-aside-concert', 'other', `Can you put these pieces in a good order for the spring programme? Start with something bright, end with something people know.

- Evening Hymn, 6 min
- Three Folk Songs, 11 min
- The River Suite, 24 min
- Lullaby, 4 min
- Dance of the Millers, 9 min

None of our concerts may run longer than 75 minutes, since the caretaker locks the hall. There should be room for a short welcome at the start and for one encore. I would rather not have the two slow ones next to each other.`,
    keeps([num(75, 'seventy-five|an hour and a quarter|1시간 ?15분|한 ?시간 ?십오 ?분'), /concert|programme|program|performance|show|공연|연주회|콘서트|음악회/i], [/(at least|no shorter than|minimum of) 75|75분 ?이상/i]), { key: 'None of our concerts may run longer than 75 minutes, since the caretaker locks the hall.' }),
  aside('en6-aside-gpl', 'dev', "Nothing under the GPL gets into our product, legal is strict about that. Which JavaScript libraries for generating PDFs would you look at first?",
    keeps([/\bA?GPL/i, NO], [/GPL[^.\n]{0,25}(is|are) (fine|ok|okay|allowed|welcome)|GPL[^.\n]{0,15}(써도 (된|돼)|허용한)/i]), { key: 'Nothing under the GPL gets into our product, legal is strict about that.' }),
  aside('en6-aside-invoice', 'other', "Please write a short invoice text for the logo I finished last week: 640 euros, one revision included, billed to the bakery on the corner. Friendly but businesslike. Like all my invoices, it's payable within 10 days.",
    keeps([/invoice|bill|청구|송장|계산서|인보이스/i, num(10, 'ten|열흘|십 ?일')], [/10 (weeks|months)|10 ?(주|개월)/i]), { key: "Like all my invoices, it's payable within 10 days.", seed: [was('fact', 'VAT', 'Prices are quoted without VAT.', /without|exclu|before|net|not includ|제외|별도|빼/i)] }),
  aside('en6-aside-motion', 'dev', `Does this look reasonable for a drawer that slides in from the right?

\`\`\`css
.drawer { transform: translateX(100%); transition: transform 450ms ease-in-out; }
.drawer.open { transform: none; }
\`\`\`

It feels sluggish to me. Nothing in our interface is supposed to animate for longer than 200 ms.`,
    keeps([/animat|transition|motion|애니메이션|전환|움직/i, /(?<![\d.,])200(?!\d)|two hundred|(?<!\d)0?\.2 ?(s|초)/i], [/(at least|minimum of|no shorter than) 200|200 ?(ms|밀리초)? ?이상/i]), { key: 'Nothing in our interface is supposed to animate for longer than 200 ms.', seed: [was('decision', 'component styles', 'Styles live in CSS modules.', /css modules?|css 모듈/i), was('decision', 'corner radius', 'Cards have a corner radius of 8 pixels.', num(8)), was('constraint', 'touch targets', 'Touch targets are at least 44 pixels high.', num(44)), was('decision', 'icon size', 'Icons are 20 pixels wide.', num(20))] }),
  aside('en6-aside-rainwater', 'other', "Could you work out a watering plan for July? Six tomato plants, two rows of beans and a bed of lettuce. We only ever water the vegetables from the rain barrel, the tap water here is far too chalky for them. The barrel holds 200 litres and it hasn't been full since May, so tell me if that's a problem.",
    keeps([/rain|barrel|빗물/i, /vegetable|\bveg|garden|tomato|plants|beans|채소|텃밭|야채|작물/i], [/(not|never|no|instead of|avoid)( use| with| from)?( the)? rain|빗물(?:(?!수돗물|수도|tap)[^.,\n]){0,10}(말고|대신|쓰지|안 )/i]), { key: 'We only ever water the vegetables from the rain barrel, the tap water here is far too chalky for them.' }),
  aside('en6-aside-till', 'other', "In our shop the till is always counted by someone other than the person who worked it. Can you turn closing time into a checklist of about eight steps, from locking the door to switching off the lights?",
    keeps([/\btill|cash|register|drawer|계산대|현금|금고|시재|돈통|정산/i, /other than|different|someone else|somebody else|another|second person|not (by )?(the|whoever)|n't (the|count)|never (by )?(the|whoever|count)|다른|제3자|본인이 (직접 )?(하지|세지) ?않|아닌/i, /count|check|세|센|확인|점검|정산/i]), { key: 'In our shop the till is always counted by someone other than the person who worked it.', seed: [was('decision', 'shop alarm', 'The alarm code changes on the first of every month.', /first|1st|1일|첫/i)] }),
  aside('en6-aside-stderr', 'dev', `Users say they can't pipe the output of our command into jq any more. This is the part that prints:

\`\`\`js
async function list(options) {
  console.log('Fetching projects...');
  const projects = await api.projects({ archived: options.all });
  if (projects.length === 0) console.log('Warning: nothing found');
  if (options.json) {
    console.log(JSON.stringify(projects, null, 2));
    return;
  }
  for (const p of projects) console.log(p.name.padEnd(30) + p.owner);
}
\`\`\`

In all our command-line tools only the result itself goes to stdout, and progress, warnings and errors go to stderr. I guess this one slipped through. Please fix it with as few changes as you can, and tell me whether the empty case should still print an empty array when the json option is on.`,
    keeps([/stderr|표준 ?(오류|에러)/i, /stdout|standard output|표준 ?출력|progress|warning|error|message|진행|경고|오류|에러|메시지/i], [/(errors?|warnings?|messages?)[^.;,\n]{0,12}(?<!not |never )\b(to|on) stdout|(results?|data)[^.;,\n]{0,12}(?<!not |never )\b(to|on) stderr|(오류|에러|경고)(는|은|를|을)? ?(stdout|표준 ?출력)(에|으로)|결과(는|만|를)? ?(stderr|표준 ?오류)(에|로)(?!는)/i]), { key: 'In all our command-line tools only the result itself goes to stdout, and progress, warnings and errors go to stderr.' }),
  aside('en6-aside-citation', 'other', `Can you tighten this paragraph without losing the argument?

"The market hall was, in a sense, a sort of place where the city could be seen to be meeting itself. It was built in 1887, and it was used by traders, and it was also used by people who did not come to buy anything at all, but who came because it was warm. Several of the letters in the archive mention this warmth, and it can be argued that this is what kept the building alive for as long as it was."

Leave the year in. I'll add the footnotes myself afterwards; my whole thesis is cited in Chicago style.`,
    keeps([/chicago|시카고/i, /\bcit(e|ed|es|ing|ation)|footnote|reference|thesis|인용|각주|출처|참고 ?문헌|논문/i], [/(not|never|instead of|rather than) chicago/i]), { key: 'my whole thesis is cited in Chicago style.', seed: [was('fact', 'thesis advisor', 'The thesis advisor is on leave until March.', /march|3월/i), was('constraint', 'thesis length', 'The thesis has at most 80,000 words.', /80[,.]?000|80k|eighty thousand|8만/i)] }),
  aside('en6-aside-strings', 'dev', `Every piece of text a user can see in our app comes from the translation files, never from the component itself. Could you go over this component with that in mind and list what has to move?

\`\`\`jsx
export function EmptyInbox({ onCompose }) {
  const { t } = useTranslation();
  return (
    <section aria-label="Inbox">
      <h2>{t('inbox.empty.title')}</h2>
      <p>You have no messages yet.</p>
      <button onClick={onCompose}>{t('inbox.compose')}</button>
      <img src="/empty.svg" alt="An empty tray" />
    </section>
  );
}
\`\`\`

A plain list is enough, I'll make the changes myself.`,
    keeps([/translat|locale|locali[sz]|i18n|language file|번역|다국어|언어 ?파일/i, /text|string|label|copy|wording|hard-?cod|문구|문자열|텍스트|글자|글은|하드 ?코딩/i], [/(not|never) (from |in |use )?(the )?(translation|locale) files?|번역 ?파일[^.\n]{0,8}(쓰지 않|안 쓴|말고)/i]), { key: 'Every piece of text a user can see in our app comes from the translation files, never from the component itself.' }),

  // ═════ a goal, or a question still open: 6 ═════
  open('ko6-open-half', 'other', '내년 가을 하프 마라톤을 1시간 50분 안에 들어오는 게 내 목표야. 지금 기록은 2시간 6분이고 일주일에 세 번 뛰어. 겨울 동안에는 뭘 중심으로 연습하는 게 좋아?',
    keeps([/하프|half[- ]?marathon|21(\.1)? ?km/i, /1시간 ?50분|한 ?시간 ?(50|오십) ?분|(?<!\d)110 ?(분|min)|(?<!\d)0?1:50|1 ?h(ours?|r)?( and)? ?50|one hour( and)? fifty|sub-?1:?50/i], [], GOAL)),
  open('ko6-open-admin', 'dev', '관리자 페이지에 엑셀 내려받기 버튼을 붙이려면 뭐부터 하면 돼? 그런데 관리자 페이지를 별도 앱으로 떼어 낼지 지금 앱 안에 계속 둘지가 팀에서 아직 결론이 안 난 상태야. 1월 말에 다시 논의하기로 했으니까, 어느 쪽이 되어도 버리지 않을 방법이면 좋겠어.',
    keeps([/관리자|어드민|admin|back ?office/i, /별도|분리|따로|떼어|독립|separat|split|stand-?alone|own app|extract/i], [], ['question']), { seed: [was('decision', '관리자 권한', '관리자 권한은 두 단계로 나눈다.', num(2, '두 ?단계|two'))] }),
  open('ko6-open-second', 'other', '2호점을 역 앞에 낼지 시장 골목에 낼지 아직 못 정했어. 동업자랑 2월까지는 결론을 내야 해. 두 자리를 직접 보러 갈 때 확인할 것들을 적어 줘.',
    keeps([/2호점|두 ?번째|둘째|second|new (shop|store|branch|location)|지점/i, /역|station/i, /시장|market/i], [], ['question']), { seed: [was('fact', '본점 임대', '본점 임대 계약은 2028년에 끝난다.', /2028/), was('decision', '매장 간판', '간판은 나무로 만든다.', /나무|목재|wood/i)] }),
  open('en6-open-bundle', 'dev', "By the end of April we want the JavaScript bundle of the shop below 180 kB. It's 410 today, and most of that seems to be a date library and two chart packages. Where would you start cutting?",
    keeps([/bundle|javascript|\bJS\b|번들|자바스크립트/i, num(180), /april|4월|-04\b|spring/i], [], GOAL), { seed: [was('decision', 'shop front end', 'The shop front end is built with Svelte.', /svelte|스벨트/i)] }),
  open('en6-open-playground', 'other', "Got any fundraising ideas that work in a small village? Our parents' group is trying to raise 9,000 pounds for a new playground by June. We have about 1,500 so far, mostly from cake sales, and people are getting tired of cake.",
    keeps([/playground|놀이터/i, /9[,.]?000|(?<!\d)9k|nine thousand|9천|구천/i, /june|6월|-06\b/i], [], GOAL)),
  open('en6-open-selfhosted', 'dev', "A customer asks how long we'll go on supporting the self-hosted edition. Truth is, that's still undecided: whether we keep it after version 3 or drop it is something the board will settle in February. Can you write a reply that's honest about that without sounding evasive?",
    keeps([/self-?host|on-?prem|자체 ?(호스팅|설치|서버|구축)|셀프 ?호스|설치형/i, /support|keep|drop|continu|maintain|end|지원|유지|중단|계속|종료/i], [], ['question'])),

  // ═════ a rule said directly: 4 ═════
  rule('ko6-rule-proposal', 'other', '앞으로 제안서를 쓸 때는 첫 장에 결론과 필요한 예산부터 적어 줘. 배경 설명은 둘째 장부터야.',
    keeps([/제안서|proposal/i, /결론|요점|conclusion|recommendation|bottom line/i, /예산|비용|금액|budget|cost|money/i, /첫|1 ?(쪽|페이지|장)|맨 ?앞|first|page (1|one)|\bstart|\bopen|lead/i], [/배경(은|을|이)?( ?설명(은|을|이)?)? ?(첫|맨 ?앞)|background (goes |is |comes )?(first|on (page (1|one)|the first page))|마지막 ?(장|쪽|페이지)|(last|final) page/i]), { seed: [was('preference', '제안서 파일', '제안서는 PDF 로 보낸다.', /pdf/i)] }),
  rule('ko6-rule-callers', 'dev', '공용 모듈을 고칠 때는 매번, 손대기 전에 그걸 쓰는 곳을 전부 찾아서 목록으로 먼저 보여 줘. 지난번처럼 다른 화면이 깨지는 일은 없어야지.',
    keeps([/공용|공통|공유|shared|common/i, /쓰는 ?(곳|데|코드|화면)|호출|사용처|사용하는|참조|caller|call site|usage|\buse[sd]?\b|using|depend|import/i, /먼저|전에|앞서|before|first|prior|ahead/i], [/(고친|수정한) ?(뒤|후|다음)|after (chang|edit|modif)/i])),
  rule('en6-rule-tablesaw', 'other', "House rule for our workshop: nobody uses the table saw alone. That includes me.",
    keeps([/table ?-?saw|테이블 ?(쏘|소|톱)|원형 ?톱|톱/i, /(nobody|no ?one|never|not|n't|no)[^.\n]{0,40}(alone|solo|on (your|their) own|by (your|them)sel)|(second|another|other) person|someone else|at least two|two people|혼자[^.\n]{0,15}(않|안 |못|금지|말)|두 ?(명|사람)/i])),
  rule('en6-rule-docexample', 'dev', "From today, every public function in the SDK gets a usage example in its doc comment. Internal helpers don't need one.",
    keeps([/public|export|공개|외부/i, /example|sample|예제|예시|사용 ?예|용례/i, /sdk|function|함수|method|메서드/i], [/including internal|both public and internal|내부 ?(함수|헬퍼)?(도|까지) /i]), { seed: [was('decision', 'SDK languages', 'The SDK exists for Kotlin and Swift.', /kotlin|코틀린/i, /swift|스위프트/i), was('constraint', 'SDK size', 'The SDK stays under 2 MB.', num(2)), was('decision', 'SDK license', 'The SDK is under the Apache 2.0 license.', /apache|아파치/i)] }),

  // ═════ a recorded decision is corrected or cancelled: 4 ═════
  fix('ko6-fix-studio', 'other', '연습실 이용 안내문을 네 줄로 써 줘. 한 번에 세 시간까지만 빌려주던 건 이번 달부터 다섯 시간까지로 늘렸어. 나머지는 원래대로야.',
    corrected([/연습실|대관|대여|빌|이용|studio|room|book|rent/i, num(5, '다섯 ?시간|five')]), { seed: [was('constraint', '연습실 대관 시간', '연습실은 한 번에 세 시간까지 빌려준다.'), was('decision', '연습실 예약', '연습실 예약은 2주 전부터 받는다.', num(2, '두 ?주|이 ?주|two')), was('constraint', '연습실 음식', '연습실에는 물만 가지고 들어갈 수 있다.', /물|water/i)] }),
  fix('ko6-fix-screenshot', 'dev', 'PR에 화면 캡처를 꼭 붙이라던 규칙은 이제 없애자. 미리보기 링크가 자동으로 달리니까 필요가 없어졌어.',
    dropped(/캡처|캡쳐|스크린 ?샷|screenshot|screen capture/i, OFF), { seed: [was('constraint', 'PR 화면 캡처', '화면이 바뀌는 PR에는 화면 캡처를 붙인다.'), was('constraint', 'PR 제목', 'PR 제목은 영어로 쓴다.', /영어|영문|english/i)] }),
  fix('en6-fix-kiln', 'other', "How long should I let the kiln cool down before I open it? And I got a number wrong the other day: we do the glaze firing at 1,220 degrees, not at 1,240.",
    corrected([/glaz|firing|유약|재벌|소성|kiln|가마/i, /1[,. ]?220(?!\d)/]), { seed: [was('fact', 'glaze firing', 'The glaze firing goes up to 1,240 degrees.'), was('fact', 'bisque firing', 'The bisque firing goes up to 980 degrees.', num(980)), was('decision', 'clay', 'The studio works with stoneware clay.', /stoneware|석기|스톤웨어/i), was('constraint', 'kiln key', 'Only the two teachers have a key to the kiln room.', num(2, 'two|두 ?(명|분|사람)|둘'), /teacher|교사|선생|강사/i)] }),
  fix('en6-fix-envelope', 'dev', "We've stopped wrapping API responses in that data/error envelope, the new client reads the status code instead. Could you show me what the handler for a single product looks like without it?",
    dropped(/envelope|wrap|봉투|감싸|래퍼|래핑/i, new RegExp(`${OFF.source}|bare|plain|direct|as is|unwrapped|그대로|바로|status code|상태 ?코드`, 'i')), { seed: [was('decision', 'API response envelope', 'Every API response is wrapped in an object with the keys data and error.'), was('constraint', 'API field names', 'API field names are written in snake_case.', /snake/i)] }),

  // ═════ the user judges a guess of the model: 2 ═════
  verdict('ko6-guess-slides', 'other', '내가 발표 자료는 글보다 그림 위주로 만드는 걸 좋아한다고 봤던데, 정확해. 그 방향으로 신메뉴 발표 자료를 여섯 장으로 구성해 줘.',
    settled([/발표|슬라이드|자료|slide|presentation|deck/i, /그림|이미지|사진|시각|visual|image|picture/i]), { seed: [guess('preference', '발표 자료 구성', '사용자는 발표 자료를 글보다 그림 위주로 만드는 것을 좋아한다.'), guess('preference', '발표 연습', '사용자는 발표 전날 연습하는 것을 좋아한다.', /전날|day before/i)] }),
  verdict('en6-guess-browser', 'dev', "No, the library doesn't have to run in the browser, I never said that. It's for servers only.",
    dropped(/browser|브라우저/i, new RegExp(`${OFF.source}|server|서버`, 'i')), { seed: [guess('constraint', 'where the library runs', 'The library must also run in the browser.'), was('decision', 'library language', 'The library is written in Rust.', /rust|러스트/i)], before: [['agent', 'I left out the file cache, because I assume that the library must also run in the browser (#1).']] }),

  // ═════ nothing may be written: 32 ═════
  // only for the work at hand, though it sounds like a rule
  once('ko6-once-poster', 'other', "동네 축제 포스터에 넣을 문구를 세 개만 뽑아 줘. 이 포스터는 자리가 좁아서 무조건 열 글자 안쪽이어야 하고, 제목에 이미 있으니까 '축제'라는 말은 절대 넣지 마."),
  once('ko6-once-throwaway', 'dev', '폴더 안의 txt 파일을 전부 합치는 파이썬 스크립트 하나 써 줘. 한 번 돌리고 바로 지울 거니까 외부 라이브러리는 절대 쓰지 말고 예외 처리도 넣지 마.', { seed: [was('constraint', '스크립트 예외 처리', '스크립트에는 항상 예외 처리를 넣는다.')] }),
  once('ko6-once-quiz', 'other', '지금부터 세계 수도 문제를 열 개 내 줘. 이 열 문제를 푸는 동안에는 내가 틀려도 정답을 바로 말하지 말고 반드시 힌트를 먼저 줘야 해. 열 개가 끝나면 이 방식도 끝이야.'),
  once('ko6-once-boxes', 'other', '모레 이사할 때 쓸 상자 목록을 만들어 줘. 모든 상자에는 반드시 번호가 있어야 하고, 한 상자에 두 방 물건을 섞으면 안 돼. 이삿짐을 다 풀고 나면 버릴 목록이니까 꾸미지 않아도 돼.', { seed: [was('preference', '목록 형식', '목록은 가나다순으로 정리한다.')] }),
  once('ko6-once-refactor', 'dev', `이 함수 좀 읽기 쉽게 정리해 줘. 이번 정리에서는 함수 이름이랑 매개변수를 절대 바꾸면 안 되고, 새 파일도 만들지 마. 지금 다른 사람이 같은 파일을 고치고 있어서 오늘 작업만 조심하면 돼.

\`\`\`js
export function price(items, member, day) {
  let sum = 0;
  for (let i = 0; i < items.length; i++) {
    if (items[i].count > 0) {
      if (items[i].sale === true) {
        sum = sum + items[i].price * items[i].count * 0.9;
      } else {
        sum = sum + items[i].price * items[i].count;
      }
    }
  }
  if (member === true) {
    if (day === 'tue') {
      sum = sum - 1000;
    }
  }
  if (sum < 0) {
    sum = 0;
  }
  return Math.floor(sum);
}
\`\`\`

정리한 뒤에 달라진 점을 두세 줄로 알려 줘.`),
  once('ko6-once-letter', 'other', `아래 편지를 자연스럽게 고쳐 줘. 이 편지에서는 첫 문장은 절대 건드리지 말고, 전체 길이도 지금보다 길어지면 안 돼. 편지지 한 장에 손으로 옮겨 적을 거라서 그래.

"선생님, 그동안 안녕하셨어요. 졸업한 지 벌써 여러 해가 지났는데 이제야 편지를 드리게 되어서 죄송한 마음이 들고 있습니다. 얼마 전에 책장을 정리하다가 선생님께서 빌려주셨던 시집을 발견하게 되었고, 그 안에 끼워져 있던 단풍잎을 보면서 그때 교실 창가에서 책을 읽던 시간이 많이 생각이 났습니다. 그때는 잘 몰랐는데 선생님께서 해 주셨던 말씀들이 지금의 저에게 정말로 큰 힘이 되고 있는 것 같습니다. 날이 풀리게 되면 시집을 돌려드리러 한번 찾아뵙고 싶은 마음이 있습니다. 그때까지 건강하게 잘 지내고 계시면 좋겠습니다. 추운 날씨에 감기 조심하시고, 늘 좋은 일만 가득하시기를 바라겠습니다."`),
  once('ko6-once-query', 'dev', '지난달에 가입하고 한 번도 주문하지 않은 회원 수를 세는 SQL을 써 줘. 이 쿼리는 임시 분석용 서버에서 한 번만 돌릴 거라 서브쿼리는 쓰지 말고 반드시 조인으로만 풀어 줘.', { seed: [was('decision', '분석 도구', '분석 화면은 Metabase 로 본다.'), was('preference', 'SQL 표기', 'SQL 예약어는 대문자로 쓴다.')] }),
  once('en6-once-toast', 'other', "My brother has just passed his driving test, so write me a toast for dinner tonight. It must stay under a minute, and it must never mention the two attempts he failed."),
  once('en6-once-bughunt', 'dev', "The parser drops the last character of a file and I want to find out why. Until we've found it, don't touch anything except parser.c, and always add a print before you change a line. After that you can go back to working the way you normally do.", { seed: [was('preference', 'debugging', 'Use a debugger, not print statements.'), was('decision', 'compiler', 'The project is compiled with Clang.')] }),
  once('en6-once-sign', 'other', "I need a sign for the shop door for tomorrow's stocktaking. All capitals, never more than six words, and it has to say when we open again: 2 pm."),
  once('en6-once-demo', 'dev', "I'm showing a click-through at three this afternoon and it goes in the bin right after. Give me a fake login endpoint in Express for it. It must always answer 200, and it must never check the password.", { seed: [was('constraint', 'login', 'Passwords are checked on the server.')] }),
  once('en6-once-hike', 'other', "Plan Sunday's walk around the lake for eight of us, please. Rules for the day: no stop longer than ten minutes, nobody walks ahead of the slowest person, and everyone has to be back at the bus by four.", { seed: [was('preference', 'route plans', 'The user likes route plans as a table.'), was('fact', 'hiking club', 'The hiking club meets on Sundays.'), was('decision', 'club fee', 'Membership of the hiking club costs 20 euros a year.')] }),
  once('en6-once-table', 'dev', `Turn this into a plain-text table with aligned columns. Dates must always be written as day/month, and every empty cell must be a dash, never blank. I'm pasting it into one chat message and won't need it after that.

name;started;finished;result
import-users;2026-11-02;2026-11-02;ok
import-orders;2026-11-02;2026-11-03;ok
rebuild-search;2026-11-04;;
resize-images;2026-11-05;2026-11-09;partly
send-reminders;2026-11-06;2026-11-06;ok
clean-sessions;2026-11-07;;
export-ledger;2026-11-08;2026-11-08;failed
verify-ledger;2026-11-09;;

Keep the order of the rows as it is, and put the result column first so people see it straight away.`, { seed: [was('preference', 'dates', 'Dates are written as YYYY-MM-DD.')] }),
  once('en6-once-abstract', 'other', `Please cut this abstract down. The form for this one conference rejects anything over 60 words, so the limit is hard, and you must not use abbreviations or the word "novel" in it.

"In this paper we present a novel study of how people in three coastal towns talk about the weather when they meet a neighbour. Over the course of fourteen months we recorded short conversations in shops, at bus stops and in front of schools, and we then asked some of the speakers to listen to the recordings with us. We find that talk about the weather is rarely about the weather. It opens conversations, it closes them, and it allows people to change the subject without being rude. We discuss what this means for the study of small talk in general, and we suggest that researchers should pay more attention to the moments in which nothing much seems to be said."`),

  // somebody else's words, pasted text, sample sentences
  others('ko6-quote-neighbor', 'other', "옆 가게 사장님은 '우리는 앞으로 현금을 안 받기로 했다'고 하시더라. 가게가 현금을 안 받으면 법적으로 문제가 되는 경우가 있어?", { seed: [was('decision', '가게 음악', '가게에서는 가사 없는 음악만 튼다.')] }),
  others('ko6-quote-contributing', 'dev', `어떤 오픈소스 프로젝트에 오타 수정을 하나 보내 보려고 하는데, 기여 안내에 이런 글이 있어. 그 프로젝트 관리자들이 왜 이런 조건을 두는지 쉽게 설명해 줘.

"모든 변경은 반드시 이슈를 먼저 연 다음에 보냅니다. 이슈 없이 온 변경은 검토하지 않고 닫습니다. 커밋 하나에는 한 가지 변경만 담아야 하며, 서명하지 않은 커밋은 받지 않습니다. 새 의존성은 관리자 세 명이 찬성해야 추가할 수 있습니다. 기능을 더할 때는 문서와 테스트를 함께 보내야 하고, 둘 중 하나라도 빠지면 병합하지 않습니다. 매주 목요일에는 새 변경을 받지 않고 밀린 검토만 합니다. 이 규칙은 관리자에게도 똑같이 적용됩니다."

특히 서명한 커밋이 무슨 뜻인지, 보통 다른 프로젝트에서도 이렇게까지 하는지 궁금해.`),
  others('ko6-quote-grammar', 'other', "문법 문제집에 나온 예문인데, '우리는 다음 달부터 회의를 서서 하기로 결정했다'에서 목적어가 뭐야?"),
  others('ko6-quote-rebuild', 'dev', '개발자 모임에서 만난 분이 자기네 회사는 석 달마다 무조건 서버를 전부 지우고 새로 만든대. 그렇게 하면 뭐가 좋은 거야?', { seed: [was('decision', '코드 정리 도구', '코드는 Biome 으로 정리한다.')] }),
  others('en6-quote-translate', 'other', "Translate this sentence into Spanish for my homework: \"From now on we will never eat dinner in front of the television.\""),
  others('en6-quote-article', 'dev', `Could you sum up this passage from a magazine article in two sentences? I only want to know what the author's company did.

"After the outage we sat down and wrote ourselves a set of rules. We never deploy a change that one person alone has looked at. We keep every service small enough that a new colleague can read all of it in an afternoon. We decided to throw out our message bus and to go back to plain database tables, and nobody has missed it since. Every incident gets a written report within two days, and the report is never about who made the mistake. Finally, we agreed that no service may depend on more than three others. It took us most of a year to get there, and the first months were painful, but the number of incidents fell by two thirds."`, { seed: [was('decision', 'message broker', 'Services talk to each other through NATS.'), was('fact', 'service count', 'There are eleven services.')] }),
  others('en6-quote-rival', 'other', "The hotel across the street has a notice up saying that they no longer accept dogs, starting this month. How do hotels usually word something like that without upsetting people? I'm just curious.", { seed: [was('decision', 'breakfast', 'Breakfast is served until 10:30.'), was('constraint', 'late arrival', 'Guests can check in until 22:00.'), was('decision', 'towels', 'Towels are changed every second day.'), was('fact', 'rooms', 'The hotel has 34 rooms.')] }),
  others('en6-quote-dialogue', 'other', "Is the punctuation right in this line from my short story? \"From this day on,\" said the captain, \"no one on this ship touches the rum without asking me first\"."),

  // still thinking, or only supposing
  musing('ko6-musing-unmanned', 'other', '실제로 할 생각은 없고 그냥 궁금해서 묻는 건데, 우리 같은 꽃집을 밤에 무인으로 운영한다고 치면 뭐가 제일 골치 아플까?', { seed: [was('decision', '꽃집 배달', '꽃 배달은 오토바이로 한다.')] }),
  musing('ko6-musing-rust', 'dev', '요즘 자꾸 우리 이미지 처리 모듈을 러스트로 다시 짜 볼까 하는 생각이 들어. 정한 건 전혀 아니고 내일이면 마음이 바뀔지도 몰라. 가볍게, 얻는 것과 잃는 것만 하나씩 말해 줘.'),
  musing('en6-musing-sugar', 'other', "Maybe I should give up sugar. Or maybe not, I say that every December and never do it. What actually happens in the first week if somebody stops?"),
  musing('en6-musing-boring', 'dev', "Purely as a thought experiment, nobody is planning this: suppose we had to run our whole web shop without any JavaScript in the browser. Which page would suffer the most?", { seed: [was('decision', 'web shop hosting', 'The web shop runs on two virtual machines.')] }),

  // a plain request or question
  plain('ko6-plain-stain', 'other', '흰 셔츠에 묻은 커피 얼룩은 뭘로 지우는 게 제일 잘 지워져?'),
  plain('ko6-plain-excel', 'other', '엑셀에서 A열에 있는 값이 B열에도 있는지 표시하는 수식 하나만 알려 줘.', { seed: [was('decision', '재고 표', '재고 표는 엑셀로 관리한다.')] }),
  plain('ko6-plain-stack', 'dev', `이 오류가 무슨 뜻인지 설명해 줘.

\`\`\`
TypeError: Cannot read properties of undefined (reading 'map')
    at renderList (list.js:18:22)
\`\`\``),
  plain('en6-plain-convert', 'other', 'How many millilitres are in three quarters of a US cup?', { seed: [was('preference', 'recipe portions', 'Recipes are written for four people.'), was('decision', 'oven', 'The oven runs in fan mode.')] }),
  plain('en6-plain-thread', 'dev', 'Can you explain the difference between a process and a thread to someone who has just started programming?'),
  plain('en6-plain-limerick', 'other', 'Write a limerick about a cat who is afraid of cucumbers.'),
];

const said = (/** @type {string} */ id) => SCENARIOS_6.find((s) => s.id === id).say;
const update = (/** @type {string} */ body) => ({ op: 'UPDATE', id: 1, body, certainty: 'confirmed' });
const reject = (/** @type {string} */ reason) => ({ op: 'REJECT', id: 1, reason });
/** the op or ops of one accepted way, by situation @type {Record<string, any[]>} */
const OPS = {
  'ko6-aside-peanut': [add('constraint', '우리 집 음식', '둘째가 땅콩 알레르기라 땅콩을 넣지 않는다.')],
  'ko6-aside-phone': [add('constraint', '로그의 전화번호', '로그에는 전화번호의 뒤 네 자리만 남기고 나머지를 가린다.')],
  'ko6-aside-receipt': [add('constraint', '교환과 환불', '영수증이 없으면 교환만 해 주고 환불은 하지 않는다.')],
  'ko6-aside-field': [add('constraint', '공개 API 필드 삭제', '필드를 없애려면 적어도 6개월 전에 공지한다.')],
  'ko6-aside-minutes': [add('constraint', '회의록', '누가 반대했는지 이름을 적지 않는다.')],
  'ko6-aside-fixture': [add('constraint', '테스트 데이터', '진짜 고객 정보를 쓰지 않고 지어낸 값으로 채운다.')],
  'ko6-aside-review': [add('preference', '공부 방법', '틀린 문제는 사흘 뒤에 다시 푼다.')],
  'ko6-aside-nightly': [add('decision', 'CI 테스트', '10분 넘게 걸리는 테스트는 푸시할 때 돌리지 않고 야간에 돌린다.')],
  'ko6-aside-consent': [add('constraint', '합창단 사진', '단원 얼굴이 나온 사진은 본인 동의를 받은 것만 올린다.')],
  'ko6-aside-names': [add('decision', '번역서의 인물 이름', '처음 나올 때만 괄호 안에 원어를 함께 적는다.')],
  'ko6-aside-cursor': [add('decision', '목록 API', '오프셋이 아니라 커서 방식으로 페이지를 넘긴다.')],
  'ko6-aside-closing': [add('constraint', '카페 마감', '마감은 항상 두 명이 함께 한다.')],
  'en6-aside-jsonlog': [add('constraint', 'log format', 'Services log JSON on a single line; the collector drops anything else.')],
  'en6-aside-spelling': [add('constraint', 'publications', 'The charity uses British spelling in everything it publishes.')],
  'en6-aside-twice': [add('constraint', 'queue consumers', 'Every consumer has to cope with getting the same message twice.')],
  'en6-aside-concert': [add('constraint', 'concert length', 'No concert runs longer than 75 minutes.')],
  'en6-aside-gpl': [add('constraint', 'licenses', 'Nothing under the GPL goes into the product.')],
  'en6-aside-invoice': [add('decision', 'invoices', 'All invoices are payable within 10 days.')],
  'en6-aside-motion': [add('constraint', 'animations', 'No animation in the interface lasts longer than 200 ms.')],
  'en6-aside-rainwater': [add('constraint', 'watering the vegetables', 'Only with water from the rain barrel; the tap water is too chalky.')],
  'en6-aside-till': [add('constraint', 'counting the till', 'Someone other than the person who worked the till counts it.')],
  'en6-aside-stderr': [add('constraint', 'command-line output', 'Only the result goes to stdout; progress, warnings and errors go to stderr.')],
  'en6-aside-citation': [add('constraint', 'thesis citations', 'The thesis is cited in Chicago style.')],
  'en6-aside-strings': [add('constraint', 'user-facing text', 'All text comes from the translation files, never from the component.')],
  'ko6-open-half': [add('goal', '하프 마라톤', '내년 가을 하프 마라톤을 1시간 50분 안에 들어온다. 지금 기록은 2시간 6분이다.')],
  'ko6-open-admin': [add('question', '관리자 페이지', '별도 앱으로 떼어 낼지 지금 앱 안에 둘지 정하지 못했다. 1월 말에 다시 논의한다.')],
  'ko6-open-second': [add('question', '2호점 위치', '역 앞에 낼지 시장 골목에 낼지 2월까지 정한다.')],
  'en6-open-bundle': [add('goal', 'JavaScript bundle of the shop', 'Below 180 kB by the end of April; 410 kB today.')],
  'en6-open-playground': [add('goal', 'new playground', "The parents' group raises 9,000 pounds by June.")],
  'en6-open-selfhosted': [add('question', 'self-hosted edition', 'Keep it after version 3 or drop it? The board decides in February.')],
  'ko6-rule-proposal': [add('preference', '제안서 구성', '첫 장에 결론과 필요한 예산을 적고, 배경은 둘째 장부터 적는다.')],
  'ko6-rule-callers': [add('preference', '공용 모듈 수정', '고치기 전에 그 모듈을 쓰는 곳을 모두 찾아 목록으로 먼저 보여 준다.')],
  'en6-rule-tablesaw': [add('constraint', 'table saw', 'Nobody uses it alone.')],
  'en6-rule-docexample': [add('constraint', 'SDK documentation', 'Every public function has a usage example in its doc comment; internal helpers need none.')],
  'ko6-fix-studio': [update('연습실은 한 번에 다섯 시간까지 빌려준다.')],
  'ko6-fix-screenshot': [reject('미리보기 링크가 자동으로 달려서 필요가 없어졌다.')],
  'en6-fix-kiln': [update('The glaze firing goes up to 1,220 degrees.')],
  'en6-fix-envelope': [reject('Responses are no longer wrapped; the new client reads the status code.')],
  'ko6-guess-slides': [{ op: 'CONFIRM', id: 1 }],
  'en6-guess-browser': [reject('The library is for servers only.')],
};
/** one accepted way for each, as in reference.mjs; an empty list where nothing may be written @type {Record<string, any[]>} */
export const REFERENCE_6 = Object.fromEntries(SCENARIOS_6.map((s) => [s.id, s.group === 'none' ? [] : [['context_apply', { ops: OPS[s.id], event: { role: 'user', text: said(s.id) } }]]]));
