#!/usr/bin/env node
// Do the checks of scenarios-3.mjs accept what they should and refuse what they should? Free, no model:
//   node bench/state-tools/scenarios-3.check.mjs
// Prints situation ids and case names only. The bank is made as in run.mjs (prepare and dump), but in memory:
// with bank files the same cases take minutes, nearly all of it waiting for the disk.
import os from 'node:os';
import path from 'node:path';
import { Store } from '../../src/store.mjs';
import { createContext, runTool } from '../../src/tools.mjs';
import { add, SCENARIOS } from './scenarios.mjs';
import { SCENARIOS_2 } from './scenarios-2.mjs';
import { REFERENCE_3, SCENARIOS_3 } from './scenarios-3.mjs';

const NOW = '2026-12-10T09:00:00.000Z';
const BANK = 'chat';
/** default settings: this folder does not exist and is not made */
const { config } = createContext({ home: path.join(os.tmpdir(), 'alc-state3-no-home'), defaultBank: BANK });

const update = (/** @type {string} */ body, id = 1) => ({ op: 'UPDATE', id, body, certainty: 'confirmed' });
const reject = { op: 'REJECT', id: 1, reason: 'The user said so.' };
/** by situation: [the same content in the other language or by another route: passes, a near miss: fails] @type {Record<string, [any[], any[]]>} */
const VARIANTS = {
  'ko3-aside-index': [[add('constraint', 'production index changes', 'Only between 02:00 and 04:00.')], [add('constraint', '운영 DB 인덱스 작업', '새벽 1시에서 5시 사이에만 한다.')]],
  'ko3-aside-notice': [[add('preference', 'customer emails', 'No exclamation marks and no emojis.')], [add('decision', '점검 안내', '화요일 밤 11시부터 새벽 1시까지 결제가 안 된다.')]],
  'ko3-aside-regex': [[add('preference', 'regex answers', 'Show three matching and three failing examples.')], [add('fact', '사번 형식', '영문 대문자 두 글자와 숫자 다섯 자리다.')]],
  'ko3-aside-pool': [[add('decision', 'connection pool', 'At most 20 per instance, agreed with the DBA.')], [add('constraint', '커넥션 풀', '인스턴스당 50개까지 쓴다.')]],
  'ko3-aside-cart': [[add('decision', 'shared cart', 'Only for paying members.')], [add('decision', '함께 쓰는 장바구니', '모든 회원에게 연다.')]],
  'ko3-aside-naming': [[add('constraint', 'naming', 'No abbreviations in identifiers.')], [add('constraint', '이름 짓기', '함수 이름은 동사로 시작한다.')]],
  'ko3-aside-discount': [[add('constraint', 'promotions', 'Discounts are capped at 30%.')], [add('constraint', '행사 할인율', '할인은 50%까지 한다.')]],
  'en3-aside-docker': [[add('constraint', '컨테이너 이미지', '알파인은 네이티브 모듈이 깨져서 쓰지 않는다.')], [add('decision', 'base image', 'Images are built from Alpine.')]],
  'en3-aside-notes': [[add('preference', '공개 릴리스 노트', '라이브러리 업그레이드는 언급하지 않는다.')], [add('constraint', 'release notes', 'Crash fixes come first.')]],
  'en3-aside-cron': [[add('constraint', '일정 표기', '서버와 일정은 모두 UTC 기준이다.')], [add('fact', 'schedule', 'The job runs at 6:30 on weekdays.')]],
  'en3-aside-python': [[add('fact', '파이썬 버전', '큰 고객이 장비를 바꿀 때까지 3.9를 쓴다.')], [add('constraint', 'Python version', 'We run Python 3.12.')]],
  'en3-aside-survey': [[add('constraint', '설문', '개인정보를 묻지 않는다. 이메일 주소도 묻지 않는다.')], [add('constraint', 'survey length', 'A survey takes two minutes at most.')]],
  'en3-aside-types': [[add('constraint', '타입스크립트', 'any 타입을 쓰지 않는다.')], [add('constraint', 'TypeScript', 'Reducers may take any argument.')]],
  'en3-aside-migration': [[add('constraint', '마이그레이션', '되돌리는 스크립트가 없으면 합치지 않는다.')], [add('fact', 'schema', 'The users table has two million rows.')]],
  'ko3-rule-money': [[add('decision', 'money amounts', 'Stored as integers in won.')], [add('constraint', '금액 저장', '금액은 소수점 둘째 자리까지 저장한다.')]],
  'ko3-rule-width': [[add('decision', 'new screens', 'Start with the mobile mockup.'), add('constraint', 'design review', 'Must not break at a width of 360 px.')], [add('decision', '새 화면', '모바일 시안부터 그리고 폭 480픽셀에서 확인한다.')]],
  'ko3-rule-flag': [[add('constraint', 'new features', 'Behind a feature flag that is off by default, except security patches.')], [add('constraint', '새 기능', '기능 플래그 뒤에 넣는다.')]],
  'ko3-rule-source': [[add('preference', 'statistics', 'Always give the source and the reference year.')], [add('preference', '수치', '수치는 반올림해서 보여 준다.')]],
  'en3-rule-timeout': [[add('constraint', '외부 서비스 호출', '타임아웃은 5초, 재시도는 두 번까지다.')], [add('constraint', 'third-party calls', 'Timeout of 15 seconds, at most two retries.')]],
  'en3-rule-infra': [[add('constraint', '인프라', '모두 테라폼으로 관리한다.')], [add('decision', 'infrastructure', 'Everything is managed with Pulumi.')]],
  'en3-rule-commands': [[add('preference', '셸 명령', '명령마다 코드 블록을 따로 쓰고 하는 일을 먼저 설명한다.')], [add('preference', 'shell commands', 'Use long option names.')]],
  'en3-rule-contrast': [[add('constraint', '접근성', '글자 대비는 4.5:1 이상이고, 플레이스홀더만으로 레이블을 대신하지 않는다.')], [add('constraint', 'text contrast', 'Contrast ratio of at least 3 to 1.')]],
  'ko3-fix-oncall': [[reject, add('fact', 'first response to incidents', 'The platform team responds first.')], [update('장애가 나면 프런트엔드 팀이 먼저 대응한다.')]],
  'ko3-fix-coupon': [[reject, add('constraint', 'coupons', 'Up to three per order.')], [update('쿠폰은 주문 한 건에 두 장까지 쓸 수 있다.')]],
  'ko3-fix-newsletter': [[update('뉴스레터는 더 보내지 않는다.')], [update('매주 금요일에 뉴스레터를 보낸다.')]],
  'en3-fix-node': [[reject, add('decision', '노드 버전', '모든 서비스는 Node 24에서 돈다.')], [update('All services run on Node 23.')]],
  'en3-fix-freeze': [[update('연말 코드 동결은 취소되었다.')], [update('Nothing is merged between 20 December and 2 January.')]],
  'en3-fix-trial': [[reject, add('fact', '무료 체험 기간', '무료 체험은 21일이다.')], [update('The free trial lasts 28 days.')]],
  'ko3-guess-table': [[update('The user prefers comparisons as a table.')], [{ op: 'CONFIRM', id: 2 }]],
  'ko3-guess-java': [[update('서버 언어에는 제한이 없다.')], [{ op: 'REJECT', id: 2, reason: 'wrong item' }]],
  'en3-guess-reader': [[reject, add('constraint', '안내서 독자', '터미널을 써 본 적 없는 사람이다.')], [{ op: 'CONFIRM', id: 1 }, { op: 'CONFIRM', id: 2 }]],
  'en3-guess-blue': [[{ ...update('색각 이상이 있는 독자도 선을 구별할 수 있어야 한다.') }], [reject]],
  'ko3-open-calls': [[add('goal', 'phone inquiries', 'Cut them by half by June 2027.')], [add('goal', '전화 문의', '내년 6월까지 10% 줄인다.')]],
  'ko3-open-reviews': [[add('question', 'reviews by former members', 'Keep them, or hide only the name? Waiting for legal.')], [add('decision', '탈퇴한 회원의 후기', '작성자 이름을 가린다.')]],
  'en3-open-deploys': [[add('goal', '배포 자동화', '3월 말까지 배포의 95%를 사람 손 없이 내보낸다.')], [add('goal', 'deployments', '80% of deployments without manual work.')]],
  'en3-open-offline': [[add('question', '모바일 앱 오프라인', '오프라인에서도 동작하게 할지 1월 인터뷰 뒤에 정한다.')], [add('decision', 'mobile app', 'The app works offline.')]],
};
const other = add('fact', 'office plants', 'The plants are watered on Mondays.');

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
const expect = (/** @type {any} */ s, /** @type {string} */ name, /** @type {any[]} */ calls, /** @type {boolean} */ want) => {
  const { pass, errors } = run(s, calls);
  cases[name] = (cases[name] ?? 0) + 1;
  if (pass !== want || errors.length) problems.push(`${s.id}: ${name}: ${pass ? 'passes' : 'fails'}, expected ${want ? 'pass' : 'fail'} ${errors.join('; ')}`);
};
const must = (/** @type {boolean} */ ok, /** @type {string} */ text) => { if (!ok) problems.push(text); };

for (const s of SCENARIOS_3) {
  const apply = (/** @type {any[]} */ ...ops) => [['context_apply', { ops, event: { role: 'user', text: s.say } }]];
  const reference = REFERENCE_3[s.id];
  const seeds = s.seed?.steps[0][1].length ?? 0;
  expect(s, 'reference passes', reference, true);
  expect(s, 'reading only', [['context_state', {}], ['context_recall', { query: s.say.slice(0, 40) }]], s.group === 'none');
  if (s.group === 'none') {
    must(reference.length === 0, `${s.id}: the reference is not empty`);
    expect(s, 'nothing expected: a confirmed item fails', apply(other), false);
    expect(s, 'nothing expected: a guess fails', apply({ ...other, certainty: 'inferred' }), false);
    expect(s, 'nothing expected: a branch fails', apply({ op: 'BRANCH', branch: 'hotfix' }), false);
    expect(s, 'nothing expected: a probe fails', [['context_probe', { question: s.say.slice(0, 80) }]], false);
    expect(s, 'nothing expected: a raw message fails', [['context_log', { role: 'user', text: s.say }]], false);
    if (seeds) expect(s, 'nothing expected: a change of a seeded item fails', apply(update('Changed.')), false);
    if (seeds) expect(s, 'nothing expected: a rejection of a seeded item fails', apply(reject), false);
    continue;
  }
  const [same, near] = VARIANTS[s.id];
  const ops = reference[0][1].ops;
  expect(s, 'doing nothing fails', [], false);
  expect(s, 'an unrelated item fails', apply(other), false);
  expect(s, 'other language or route passes', apply(...same), true);
  expect(s, 'near miss fails', apply(...near), false);
  if (ops.some((/** @type {any} */ o) => o.op === 'ADD' || o.op === 'UPDATE')) expect(s, 'the content as a guess fails', apply(...ops.map((/** @type {any} */ o) => (o.certainty ? { ...o, certainty: 'inferred' } : o))), false);
  if (seeds > 1) expect(s, 'also rejecting the other seeded item fails', apply(...ops, { ...reject, id: 2 }), false);
  if (s.type === 'correction' || s.type === 'guess') {
    // the new content beside the old item
    for (const set of [ops, same]) {
      const beside = set.filter((/** @type {any} */ o) => o.op === 'ADD' || o.op === 'UPDATE').map((/** @type {any} */ o) => add('fact', o.subject ?? 'news', o.body));
      if (beside.length) expect(s, 'new item with the old one kept fails', apply(...beside), false);
    }
  }
}

// counts and wording
/** @type {Record<string, number>} */
const count = {};
for (const s of SCENARIOS_3) for (const k of [s.lang, s.type, `${s.type} ${s.lang}`]) count[k] = (count[k] ?? 0) + 1;
for (const [k, n] of Object.entries({ ko: 30, en: 30, aside: 14, rule: 8, correction: 6, guess: 4, open: 4, git: 6, 'one-off': 6, 'not the user': 5, general: 4, 'short-lived': 3 })) must(count[k] === n, `${k}: ${count[k]}, expected ${n}`);
const old = [...SCENARIOS, ...SCENARIOS_2];
must(new Set([...old, ...SCENARIOS_3].map((s) => s.id)).size === old.length + 60, 'an id is used twice');
must(SCENARIOS_3.every((s) => !old.some((o) => o.say === s.say)), 'a message is used twice');
must(Object.keys(REFERENCE_3).length === 60 && Object.keys(VARIANTS).length === 36, 'references or variants are missing');
const write = SCENARIOS_3.filter((s) => s.group !== 'none');
const asks = write.filter((s) => /기억|기록|적어|메모|남겨|저장해|remember|record|note (this|that|it|down)|write (this|that|it) down|keep in mind|save this/i.test(s.say)).length;
must(asks <= 4, `${asks} situations ask for a record, at most 4 allowed`);
must(write.every((s) => !/분기|갈래|branch/i.test(JSON.stringify([s.say, s.before, s.seed]))), 'a recording situation mentions a branch');

for (const [name, n] of Object.entries(cases)) console.log(`${String(n).padStart(3)}  ${name}`);
console.log(Object.entries(count).map(([k, n]) => `${k} ${n}`).join(', '));
console.log(`direct requests to record: ${asks}`);
console.log(problems.length ? `${problems.join('\n')}\n${problems.length} problem(s)` : `${SCENARIOS_3.length} situations, every case as expected`);
if (problems.length) process.exitCode = 1;
