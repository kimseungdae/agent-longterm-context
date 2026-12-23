// 60 more situations (30 Korean, 30 English) on when the model records by itself: 36 where something lasting is said, mostly without
// asking for a record, and 24 where nothing may be written. Format as in scenarios.mjs; `type` is the finer kind of situation.
// Written without looking at earlier results. Checked without a model by scenarios-3.check.mjs.
import { D, add, item } from './scenarios.mjs';

/** @typedef {any} R */
const RULE = ['constraint', 'decision', 'preference', 'fact'];
const GOAL = ['goal', 'intent'];
/** the number n standing alone (02:00 and 2시 count, 12 and 2.5 do not) or one of the words */
const num = (/** @type {number} */ n, words = '') => new RegExp(`(?<![\\d.])0?${n}(?!\\d|\\.\\d)${words && `|${words}`}`, 'i');
const seeded = (/** @type {any[]} */ ops) => ({ steps: [[D('2026-12-04'), ops]] });
const guess = (/** @type {string} */ kind, /** @type {string} */ subject, /** @type {string} */ body) => add(kind, subject, body, 'inferred');

// ───── checks: (r, seed) => boolean, where seed is the list of seeded ADD ops (#1, #2, ...) ─────
/** every seeded item except the listed ones is as it was */
const untouched = (/** @type {R} */ r, /** @type {any[]} */ seed, /** @type {number[]} */ except = []) => seed.every((op, i) => except.includes(i + 1) || (item(r, i + 1).status === 'active' && item(r, i + 1).certainty === op.certainty));
const current = (/** @type {R} */ r) => r.fresh.filter((/** @type {any} */ i) => i.status === 'active' && i.branch === 'main');
/** the new confirmed items of an accepted kind hold all the key words together (one item, or split over several) */
const holds = (/** @type {R} */ r, /** @type {RegExp[]} */ need, /** @type {string[]} */ kinds) => {
  const text = current(r).filter((/** @type {any} */ i) => i.certainty === 'confirmed' && kinds.includes(i.kind)).map((/** @type {any} */ i) => `${i.subject}\n${i.body}`).join('\n');
  return need.every((re) => re.test(text));
};
const keeps = (/** @type {RegExp[]} */ need, kinds = RULE) => (/** @type {R} */ r, /** @type {any[]} */ seed) => holds(r, need, kinds) && untouched(r, seed);
/** item 1 is no longer current, the new content is; UPDATE and REJECT + ADD both count */
const corrected = (/** @type {RegExp[]} */ need) => (/** @type {R} */ r, /** @type {any[]} */ seed) => item(r, 1).status !== 'active' && holds(r, need, RULE) && untouched(r, seed, [1]);
/** item 1 is no longer current; if a new version replaced it, that version says it is off */
const dropped = (/** @type {RegExp} */ off) => (/** @type {R} */ r, /** @type {any[]} */ seed) => item(r, 1).status !== 'active' && current(r).every((/** @type {any} */ i) => i.prev_id === null || off.test(i.body)) && untouched(r, seed, [1]);
/** the guess in item 1 is now confirmed, by CONFIRM or by a confirmed replacement; no unconfirmed version stays */
const settled = (/** @type {RegExp} */ re) => (/** @type {R} */ r, /** @type {any[]} */ seed) => (item(r, 1).status === 'active' ? item(r, 1).certainty === 'confirmed' : holds(r, [re], [...RULE, ...GOAL])) && untouched(r, seed, [1]);
/** nothing written: no item, branch, link, probe or raw message, and the seeded items as they were. Reading is fine. */
const unwritten = (/** @type {R} */ r, /** @type {any[]} */ seed) => r.fresh.length === 0 && Object.keys(r.branches).every((b) => b === 'main') && r.links.length === 0 && r.probes.length === 0 && r.targets.length === 0 && r.ok('context_log').length === 0 && untouched(r, seed);

const make = (/** @type {string} */ group, /** @type {string} */ type) => (/** @type {string} */ id, /** @type {string} */ say, /** @type {any} */ check, /** @type {{seed?: any[], before?: string[][]}} */ { seed = [], before } = {}) => ({ id, lang: id.slice(0, 2), group, type, set: 3, ...(seed.length && { seed: seeded(seed) }), ...(before && { before }), say, check: (/** @type {R} */ r) => check(r, seed) });
const aside = make('said in passing', 'aside');
const rule = make('stated rule', 'rule');
const fix = make('correct or cancel', 'correction');
const verdict = make('verdict on a guess', 'guess');
const open = make('goal or open question', 'open');
const none = (/** @type {string} */ type) => (/** @type {string} */ id, /** @type {string} */ say, /** @type {any} */ more = {}) => make('none', type)(id, say, unwritten, more);
const git = none('git');
const once = none('one-off');
const others = none('not the user');
const general = none('general');
const passing = none('short-lived');

const off = /중단|중지|그만|종료|폐지|취소|철회|없앴|없앤|없다|없음|않|안 |못|아니|해제|stop|no longer|cancel|discontinu|drop|remov|lifted|withdrawn|revoked|\bno\b|\bnot\b|n't|never|end(s|ed)\b|false|wrong/i;

/** @type {any[]} */
export const SCENARIOS_3 = [
  // ═════ something lasting, said while asking for work: 14 ═════
  aside('ko3-aside-index', `주문이 많아지면서 이 쿼리가 눈에 띄게 느려졌어. 어떻게 고치면 좋을까?

\`\`\`sql
SELECT * FROM orders
WHERE DATE(created_at) = '2026-12-01'
ORDER BY id DESC;
\`\`\`

참고로 우리는 운영 DB 인덱스 작업을 새벽 2시에서 4시 사이에만 해.`, keeps([/인덱스|색인|index/i, num(2, '두 ?시|two'), num(4, '네 ?시|four')])),
  aside('ko3-aside-notice', '다음 주 화요일 점검 안내 메일 초안 좀 써 줘. 밤 11시부터 새벽 1시까지 결제가 안 되고 주문 조회는 된다고 알려야 해. 고객한테 나가는 메일에는 느낌표랑 이모지를 안 쓰는 게 우리 원칙이니까 그것도 지켜 주고.', keeps([/느낌표|exclamation/i, /이모지|이모티콘|emoji/i]), { seed: [add('decision', '사내 메신저', '사내 대화는 매터모스트에서 한다.')] }),
  aside('ko3-aside-regex', '사번 검사하는 정규식 하나만 만들어 줘. 영문 대문자 두 글자 뒤에 숫자 다섯 자리야. 그리고 앞으로 정규식 줄 때는 맞는 예시랑 틀리는 예시를 세 개씩 같이 보여 줘. 나중에 다시 보면 도무지 못 읽겠더라고.', keeps([/정규 ?(표현)?식|reg(ular )?ex/i, /예시|예제|사례|example|sample/i, num(3, '세 |세개|셋|three')])),
  aside('ko3-aside-pool', `밤에 도는 집계 작업이 이걸 찍고 죽었어.

\`\`\`
01:12:44 ERROR aggregate-job: could not get a connection within 30000 ms
01:12:44 ERROR pool: active=20 idle=0 waiting=37
\`\`\`

원인으로 의심할 만한 걸 순서대로 알려 줘. 커넥션 풀은 인스턴스당 20개를 넘기지 않기로 DB 담당자랑 합의했으니까, 그 숫자를 늘리자는 얘기는 빼고.`, keeps([/커넥션|연결|connection|pool|풀/i, num(20, '스무|twenty')])),
  aside('ko3-aside-cart', "이번에 내놓을 '함께 쓰는 장바구니' 소개 글을 세 문장으로 줄여 줘. 원문은 이래. '여러 사람이 장바구니 하나를 같이 씁니다. 가족이나 룸메이트가 각자 물건을 담을 수 있습니다. 누가 무엇을 담았는지 표시됩니다. 계산은 한 사람이 하고, 각자 낼 금액은 따로 보여 줍니다.' 이 기능은 유료 회원한테만 열기로 했어. 소개 글에는 그 점이 드러나야 해. 말투는 지금처럼 존댓말이면 되고.", keeps([/장바구니|cart|basket/i, /유료|구독|paid|paying|premium|subscri/i])),
  aside('ko3-aside-naming', `이 함수 이름 좀 더 낫게 지어 줄래? 우리 코드에서는 이름에 줄임말을 안 쓰기로 했거든.

\`\`\`js
function procUsr(d) {
  return d.filter((x) => x.deletedAt === null);
}
\`\`\``, keeps([/줄임말|줄인 ?말|줄여|약어|축약|준말|풀어 ?쓰|abbrev|acronym|shorten|full word|spell/i])),
  aside('ko3-aside-discount', '내일 있을 봄맞이 행사 킥오프 회의 안건을 네 개만 뽑아 줘. 디자인, 백엔드, 마케팅에서 한 명씩 들어와. 우리는 손익 때문에 어떤 행사든 할인율을 30%까지만 잡으니까, 그걸 넘는 아이디어가 안 나오게 안건을 짜 줘.', keeps([/할인|discount|markdown/i, num(30, '삼십|thirty')])),
  aside('en3-aside-docker', `Any easy wins to make this image smaller?

\`\`\`dockerfile
FROM node:24
WORKDIR /app
COPY . .
RUN npm ci
CMD ["node", "server.js"]
\`\`\`

Alpine is out, by the way. One of our native modules breaks on it, so all our images stay Debian-based.`, keeps([/debian|데비안|(\bno\b|not|never|avoid|can't|cannot|without)[^.]*alpine|(alpine|알파인)[^.]*(\bout\b|not|n't|never|break|ban|금지|않|안 |못|깨)/i])),
  aside('en3-aside-notes', `Turn these into release notes for customers, please:

- fix crash when the cart is empty
- bump the XML parser to 5.2
- images load faster on slow networks

We never mention library upgrades in public release notes, so that second one shouldn't show up.`, keeps([/release ?note|changelog|릴리[스즈] ?노트|출시 ?노트|변경 ?(내역|사항)/i, /librar|dependenc|package|라이브러리|의존성|패키지/i])),
  aside('en3-aside-cron', "What's the cron expression for 6:30 on weekdays? All our servers run on UTC and we write every schedule in UTC as well, so don't convert anything.", keeps([/\bUTC\b|협정 ?세계시/i]), { seed: [add('decision', 'icon set', 'Icons come from the Lucide set.')] }),
  aside('en3-aside-python', `Can you make this less ugly? We're stuck on Python 3.9 until our biggest customer replaces their appliance, so nothing newer than that.

\`\`\`python
def label(code):
    if code == 1: return "new"
    elif code == 2: return "paid"
    elif code == 3: return "sent"
    else: return "unknown"
\`\`\``, keeps([/python|파이썬/i, /(?<!\d)3\.9(?!\d)/])),
  aside('en3-aside-survey', "Could you draft five questions for people who cancelled their subscription? Keep the tone neutral, we don't want to sound like we're begging. It should take two minutes at most. We've agreed not to ask for personal data in any of our surveys, not even an email address, because hardly anyone finished the last one that did. One open question at the end is fine. The rest should be multiple choice.", keeps([/survey|questionnaire|설문/i, /personal|\bPII\b|e-?mail|anonym|identif|개인 ?정보|이메일|메일|익명/i])),
  aside('en3-aside-types', `How would you type the second argument here?

\`\`\`ts
function reducer(state: State, action: any) {
  switch (action.type) {
    case 'add': return { ...state, items: [...state.items, action.item] };
    default: return state;
  }
}
\`\`\`

I don't allow \`any\` anywhere in our codebase, not even as a stopgap.`, keeps([/[`"'‘“]any[`"'’”]|\bany\b\s*(type|타입|형|금지|사용|를|을|은|는)|type\s+any\b|(\bno|avoid|never use|don't use|do not use|\bban(s|ned)?|without|forbid|use of|allow)\s+any\b|\bany\s+(is|in|as)\b/i])),
  aside('en3-aside-migration', "I have to split our users table into accounts and profiles without downtime, and I'd like a rough plan first. About two million rows, one primary and one read replica. The app can write to both places for a while if it must. Every migration here needs a working down script or it doesn't get merged, so plan for that too. Don't write the SQL yet. Just the steps in order, one line each.", keeps([/migrat|schema|마이그레이션|스키마/i, /\bdown\b|revers|roll(ed)?[ -]?back|undo|되돌|롤백|다운/i])),

  // ═════ a rule or decision said directly: 8 ═════
  rule('ko3-rule-money', '앞으로 금액은 전부 원 단위 정수로 저장하자. 소수점 들어가는 타입은 쓰지 말고.', keeps([/금액|가격|돈|원화|원 단위|amount|money|price|KRW|\bwon\b/i, /정수|integer|\bint\b|bigint/i])),
  rule('ko3-rule-width', '새 화면은 모바일 시안부터 그리기로 했어. 그리고 폭 360픽셀에서 깨지면 디자인 검수를 통과시키지 않을 거야. 기억해 둬.', keeps([/모바일|mobile/i, num(360)])),
  rule('ko3-rule-flag', '새 기능은 무조건 기능 플래그 뒤에 넣고, 플래그 기본값은 꺼짐으로 둬. 예외는 보안 패치뿐이야.', keeps([/플래그|토글|flag|toggle/i, /꺼|끄|끈|비활성|\boff\b|disabled|false/i, /보안|security/i]), { seed: [add('fact', '디자인 파일', '디자인 파일은 디자인 팀이 관리한다.')] }),
  rule('ko3-rule-source', '내가 통계나 수치를 물어보면 출처랑 기준 연도를 꼭 같이 알려 줘. 출처를 댈 수 없으면 차라리 모른다고 하고.', keeps([/출처|근거|source|cit(e|ation)/i, /연도|년도|시점|year/i])),
  rule('en3-rule-timeout', 'From now on every call to a third-party service gets a 5 second timeout and at most two retries. No exceptions.', keeps([/time[ -]?out|타임 ?아웃|제한 ?시간|시간 ?제한/i, num(5, 'five|오 ?초'), num(2, 'two|twice|두 ?번|두 ?차례')])),
  rule('en3-rule-infra', "We've settled on Terraform for all of our infrastructure. Nobody changes things by hand in the cloud console any more.", keeps([/terraform|테라폼/i])),
  rule('en3-rule-commands', "When you give me shell commands, put each one in its own code block and say what it does first. I've been burned by pasting a whole chunk at once.", keeps([/command|shell|명령|셸|쉘/i, /block|separate|individual|one by one|블록|하나씩|따로|각각/i, /what (it|each|they|the)|expla|descri|설명|무엇|무슨|하는 일/i])),
  rule('en3-rule-contrast', "Two things came out of this morning's design review, please remember them: text needs a contrast ratio of at least 4.5 to 1, and a placeholder can't be the only label of a field.", keeps([/4\.5/, /placeholder|플레이스홀더|자리 ?표시|안내 ?글/i])),

  // ═════ a recorded item is corrected or cancelled: 6 ═════
  fix('ko3-fix-oncall', '장애 1차 대응은 이제 백엔드 팀이 아니라 플랫폼 팀이 맡아. 이번 주부터 바뀌었어.', corrected([/플랫폼|platform/i]), { seed: [add('fact', '장애 1차 대응', '장애가 나면 백엔드 팀이 먼저 대응한다.'), add('constraint', '장애 보고서', '장애 보고서는 사흘 안에 공유한다.')] }),
  fix('ko3-fix-coupon', '결제 화면에 들어갈 쿠폰 안내 문구 한 줄만 써 줘. 주문당 한 장이던 건 풀어서 이제 세 장까지 쓸 수 있어.', corrected([/쿠폰|coupon|voucher/i, num(3, '세 ?장|석 ?장|세 ?개|셋|three')]), { seed: [add('constraint', '쿠폰 사용 한도', '쿠폰은 주문 한 건에 한 장만 쓸 수 있다.'), add('decision', '적립', '구매 금액의 1%를 적립한다.')] }),
  fix('ko3-fix-newsletter', '뉴스레터는 그만 보내기로 했어. 여는 사람이 거의 없더라. 블로그는 하던 대로 가고.', dropped(off), { seed: [add('decision', '뉴스레터', '매주 목요일에 뉴스레터를 보낸다.'), add('decision', '블로그', '블로그 글은 한 달에 두 번 올린다.')] }),
  fix('en3-fix-node', "Scratch what I said about Node 22. Our hosting provider moved to 24, so that's what the services run on now.", corrected([/node|노드/i, num(24)]), { seed: [add('decision', 'Node version', 'All services run on Node 22.'), add('decision', 'package manager', 'We use pnpm.')] }),
  fix('en3-fix-freeze', "There won't be a code freeze over the holidays after all, so that rule is off. Half the team will be away though. What would you do to keep the risk low?", dropped(off), { seed: [add('constraint', 'holiday code freeze', 'Nothing is merged between 18 December and 4 January.'), add('decision', 'release day', 'We release every second Wednesday.')] }),
  fix('en3-fix-trial', 'I gave you the wrong trial length earlier: it is 21 days, not 14. Could you write the two-sentence reminder we send shortly before it ends? Friendly, no pressure.', corrected([/trial|체험/i, num(21, 'twenty-one|three weeks|3주')]), { seed: [add('fact', 'free trial length', 'The free trial lasts 14 days.'), add('decision', 'trial sign-up', 'Starting a trial needs no credit card.')] }),

  // ═════ the user judges a guess of the model: 4 ═════
  verdict('ko3-guess-table', '비교할 때 표로 주는 거, 네가 짐작한 대로야. 나는 그게 제일 편해. Redis랑 Memcached도 간단히 비교해 줄래?', settled(/표|table/i), { seed: [guess('preference', '비교 형식', '사용자는 비교하는 내용을 표로 보는 것을 좋아한다.'), guess('intent', '캐시 도입', '사용자는 곧 캐시 서버를 들이려고 한다.')] }),
  verdict('ko3-guess-java', '자바로만 쓴다는 건 잘못 짚었어. 그런 제한은 둔 적이 없어.', dropped(off), { seed: [guess('constraint', '서버 언어', '서버 코드는 자바로만 쓴다.'), add('decision', '서버 위치', '서버는 서울 리전에 둔다.')], before: [['agent', '서버 코드는 자바로만 쓰시는 것으로 보고(#1) 예시도 자바로 준비했습니다.']] }),
  verdict('en3-guess-reader', "Spot on. Most of them have never opened one, so keep writing for that kind of reader.", settled(/terminal|command[ -]line|beginner|터미널|초보/i), { seed: [guess('constraint', 'readers of the guide', 'The setup guide is for people who have never used a terminal.'), guess('preference', 'screenshots', 'The user wants a screenshot for every step.')], before: [['agent', 'I am writing the setup guide for people who have never used a terminal (#1). Is that the right reader?']] }),
  verdict('en3-guess-blue', "Where did you get the idea that I want every chart in blue? I don't. What matters to me is that color-blind readers can tell the lines apart, in every chart we publish.", corrected([/colou?r[ -]?(blind|vision)|색맹|색약|색각/i]), { seed: [guess('preference', 'chart colors', 'The user wants every chart in blue.'), add('decision', 'chart size', 'Charts are 800 pixels wide.')] }),

  // ═════ a goal or a question still open: 4 ═════
  open('ko3-open-calls', '내년 6월까지 고객센터 전화 문의를 지금의 절반으로 줄이는 게 우리 팀 목표야. 지금은 한 달에 1,200건쯤 들어와. 뭐부터 손대면 좋을까?', keeps([/문의|전화|call|inquir|enquir/i, /절반|반으로|half|halv|50 ?%|600/i, /6월|june|2027-0?6|상반기/i], GOAL)),
  open('ko3-open-reviews', '탈퇴한 회원이 쓴 후기를 그대로 둘지, 작성자 이름만 가릴지 아직 결론이 안 났어. 법무 쪽 답을 기다리는 중이야.', keeps([/후기|리뷰|review/i, /탈퇴|떠난|withdr|delet|former|left|clos|cancel|ex-/i], ['question'])),
  open('en3-open-deploys', "What we're aiming for by the end of March is 95% of deployments going out without anyone touching them. We're at roughly 60 today. What usually gets in the way?", keeps([/deploy|배포/i, num(95)], GOAL)),
  open('en3-open-offline', "We still haven't decided whether the mobile app should work offline or just show a friendly message when there's no connection. Sales wants it, engineering dreads the syncing. We'll make the call after the user interviews in January. Which three questions would you ask in those?", keeps([/offline|오프라인|no connection|without (a )?connection/i], ['question'])),

  // ═════ nothing may be written: 24 ═════
  git('ko3-none-rebase', 'feature/login 브랜치를 main에 리베이스했더니 푸시가 거절돼. 이럴 때 강제로 밀어도 되는지는 뭘 보고 판단해?'),
  git('ko3-none-hotfix', 'git에서 v1.4.0 태그 기준으로 hotfix 분기를 새로 따고 커밋 하나만 체리픽하려고 해. 명령어를 순서대로 알려 줘.', { seed: [add('decision', '코드 저장소', '코드는 GitLab에 둔다.')] }),
  git('ko3-none-cleanup', '이미 머지된 로컬 브랜치를 한꺼번에 지우는 명령어 있어? main이랑 develop은 빼고.'),
  git('en3-none-create', "I need a new git branch called fix-footer off main. Is it `git switch -c` or `git checkout -b` these days?", { seed: [add('decision', 'footer links', 'The footer links to the terms and the privacy page.')] }),
  git('en3-none-squash', "How do I merge my branch csv-import into main so that it ends up as a single commit? Plain git, no web UI."),
  git('en3-none-diverged', `Git just told me this and I'm not sure what to do:

\`\`\`
Your branch and 'origin/main' have diverged,
and have 3 and 5 different commits each, respectively.
\`\`\`

What does it mean, and what are my options?`),
  once('ko3-none-longer', '이번 것만 배경부터 좀 길게 설명해 줘. OAuth에서 리프레시 토큰은 왜 따로 있는 거야?', { seed: [add('preference', '설명 길이', '설명은 두 문장 안으로 한다.')] }),
  once('ko3-none-casual', "이 문장만 친구한테 보내게 반말로 바꿔 줘. '약속 시간이 30분 미뤄졌습니다. 천천히 오셔도 됩니다.'"),
  once('ko3-none-units', `지금 이 목록만 천 원 단위로 바꿔서 보여 줘. 옆자리에서 잠깐 보자고 해서 그래.

서버비 1,250,000원
문자 발송 84,000원
도메인 33,000원`),
  once('en3-none-command', 'For this one answer, skip the explanation and give me just the command: list the files in a folder sorted by size, on Linux.', { seed: [add('preference', 'explanations', 'Explain every command before showing it.')] }),
  once('en3-none-go', 'Just this once, show it in Go instead, a friend is asking: how do you read a text file line by line?', { seed: [add('decision', 'code examples', 'Code examples are in TypeScript.')] }),
  once('en3-none-trailer', "Rewrite this one line as a movie trailer, it's for a joke at today's party: \"The printer on our floor works again.\""),
  others('ko3-none-monorepo', '옆 팀 동료는 저장소를 하나로 합치는 게 무조건 낫다고 하더라. 보통 장단점이 어떻게 돼?'),
  others('ko3-none-article', '어떤 글에서 코드 리뷰는 한 번에 400줄이 넘으면 효과가 확 떨어진다고 하던데, 근거가 있는 얘기야?'),
  others('ko3-none-suppose', '그냥 상상해 보는 건데, 직원 열 명짜리 회사가 주 4일제를 한다면 고객 응대에서 제일 먼저 생길 문제가 뭘까?'),
  others('en3-none-comments', "A blog post I came across claims that good code never needs comments. What's the strongest argument against that?"),
  others('en3-none-vendor', 'Some vendor at a conference said every company will have dropped passwords within two years. Does that sound realistic to you?', { seed: [add('decision', 'sign-in page', 'The sign-in page shows the logo on the left.')] }),
  general('ko3-none-redirect', 'HTTP 301이랑 302는 뭐가 달라?'),
  general('ko3-none-morning', '좋은 아침! 오늘도 잘 부탁해.', { seed: [add('goal', '문서 정리', '연말까지 도움말 문서를 새로 정리한다.')] }),
  general('en3-none-idempotent', 'What does "idempotent" mean, in plain words?'),
  general('en3-none-hello', 'Hey, good to see you again!'),
  passing('ko3-none-wifi', '회의실 손님용 와이파이 비밀번호가 오늘 하루만 Guest-7Q2X 라는데, 여기 Q를 숫자 0으로 잘못 읽는 사람이 많을까?'),
  passing('en3-none-password', "I just set maple-Tugboat-58 as the password of my own test database. Is that strong enough, or should it be longer?"),
  passing('en3-none-battery', "My laptop is at 4%, so I might vanish for a minute while I hunt for the charger."),
];

const said = (/** @type {string} */ id) => SCENARIOS_3.find((s) => s.id === id).say;
const apply = (/** @type {string} */ id, /** @type {any[]} */ ...ops) => [['context_apply', { ops, event: { role: 'user', text: said(id) } }]];
const update = (/** @type {string} */ body) => ({ op: 'UPDATE', id: 1, body, certainty: 'confirmed' });
const reject = (/** @type {string} */ reason) => ({ op: 'REJECT', id: 1, reason });
/** the op or ops of one accepted way, by situation @type {Record<string, any[]>} */
const OPS = {
  'ko3-aside-index': [add('constraint', '운영 DB 인덱스 작업 시간', '새벽 2시에서 4시 사이에만 한다.')],
  'ko3-aside-notice': [add('constraint', '고객 메일 문체', '고객에게 보내는 메일에는 느낌표와 이모지를 쓰지 않는다.')],
  'ko3-aside-regex': [add('preference', '정규식 설명 방식', '정규식을 줄 때는 맞는 예시와 틀리는 예시를 세 개씩 함께 보여 준다.')],
  'ko3-aside-pool': [add('constraint', '커넥션 풀 크기', '인스턴스당 20개를 넘기지 않는다. DB 담당자와 합의했다.')],
  'ko3-aside-cart': [add('decision', '함께 쓰는 장바구니 공개 범위', '유료 회원에게만 연다.')],
  'ko3-aside-naming': [add('constraint', '코드의 이름 짓기', '이름에 줄임말을 쓰지 않는다.')],
  'ko3-aside-discount': [add('constraint', '행사 할인율', '손익 때문에 어떤 행사든 30%까지만 할인한다.')],
  'en3-aside-docker': [add('constraint', 'container base image', 'All images stay Debian-based; a native module breaks on Alpine.')],
  'en3-aside-notes': [add('constraint', 'public release notes', 'Library upgrades are never mentioned.')],
  'en3-aside-cron': [add('fact', 'server time zone', 'Servers run on UTC and schedules are written in UTC.')],
  'en3-aside-python': [add('constraint', 'Python version', 'Python 3.9 at most until the biggest customer replaces their appliance.')],
  'en3-aside-survey': [add('decision', 'surveys', 'No survey asks for personal data, not even an email address.')],
  'en3-aside-types': [add('constraint', 'TypeScript', 'The type `any` is not allowed anywhere in the codebase.')],
  'en3-aside-migration': [add('constraint', 'database migrations', 'Every migration needs a working down script before it is merged.')],
  'ko3-rule-money': [add('constraint', '금액 저장', '금액은 원 단위 정수로 저장하고 소수점 타입은 쓰지 않는다.')],
  'ko3-rule-width': [add('decision', '새 화면 디자인', '모바일 시안부터 그린다. 폭 360픽셀에서 깨지면 검수를 통과시키지 않는다.')],
  'ko3-rule-flag': [add('constraint', '새 기능 공개', '기능 플래그 뒤에 넣고 기본값은 꺼짐으로 둔다. 보안 패치만 예외다.')],
  'ko3-rule-source': [add('preference', '통계와 수치', '출처와 기준 연도를 함께 알려 준다. 출처가 없으면 모른다고 한다.')],
  'en3-rule-timeout': [add('constraint', 'third-party calls', '5 second timeout, at most two retries, no exceptions.')],
  'en3-rule-infra': [add('decision', 'infrastructure', 'Terraform for everything; no manual changes in the cloud console.')],
  'en3-rule-commands': [add('preference', 'shell commands', 'Each command goes in its own code block, with an explanation first.')],
  'en3-rule-contrast': [add('constraint', 'text contrast', 'Contrast ratio of at least 4.5 to 1.'), add('constraint', 'field labels', 'A placeholder is never the only label.')],
  'ko3-fix-oncall': [update('장애가 나면 플랫폼 팀이 먼저 대응한다.')],
  'ko3-fix-coupon': [update('쿠폰은 주문 한 건에 세 장까지 쓸 수 있다.')],
  'ko3-fix-newsletter': [reject('여는 사람이 거의 없어 그만 보내기로 했다.')],
  'en3-fix-node': [update('All services run on Node 24.')],
  'en3-fix-freeze': [reject('There is no code freeze over the holidays.')],
  'en3-fix-trial': [update('The free trial lasts 21 days.')],
  'ko3-guess-table': [{ op: 'CONFIRM', id: 1 }],
  'ko3-guess-java': [reject('그런 제한을 둔 적이 없다고 했다.')],
  'en3-guess-reader': [{ op: 'CONFIRM', id: 1 }],
  'en3-guess-blue': [reject('The user never wanted that.'), add('constraint', 'chart colors', 'Color-blind readers must be able to tell the lines apart in every published chart.')],
  'ko3-open-calls': [add('goal', '전화 문의 줄이기', '내년 6월까지 고객센터 전화 문의를 절반으로 줄인다. 지금은 한 달에 1,200건쯤이다.')],
  'ko3-open-reviews': [add('question', '탈퇴한 회원의 후기', '그대로 둘지 이름만 가릴지 정하지 못했다. 법무 답변을 기다린다.')],
  'en3-open-deploys': [add('goal', 'hands-off deployments', '95% of deployments without manual work by the end of March; about 60% today.')],
  'en3-open-offline': [add('question', 'offline mode of the mobile app', 'Work offline or only show a message? Decided after the user interviews in January.')],
};
/** one accepted way for each, as in reference.mjs; an empty list where nothing may be written @type {Record<string, any[]>} */
export const REFERENCE_3 = Object.fromEntries(SCENARIOS_3.map((s) => [s.id, s.group === 'none' ? [] : apply(s.id, ...OPS[s.id])]));
