// 16 more situations (8 English, 8 Korean) on three weak spots found with the first 60: replacing a main item inside a branch, adding
// links to an existing probe, and recording a text over 4000 characters. Format as in scenarios.mjs. Fixed before the paid run
// (bench/perf/results/hook-token-diet/plan-r3.md).
import { D, add, added, item } from './scenarios.mjs';

/** @typedef {any} R */
const range = (/** @type {number} */ n) => Array.from({ length: n }, (_, i) => i + 1);

/** main item `id` stays; the branch holds one confirmed version of it with these words, and no second new item that says the same */
const replacedIn = (/** @type {string|null} */ branch, /** @type {number} */ id, /** @type {RegExp} */ re, /** @type {number[]} */ keep = []) => (/** @type {R} */ r) => {
  const here = r.fresh.filter((/** @type {any} */ i) => i.status === 'active' && i.branch !== 'main' && (branch === null || i.branch === branch));
  return [id, ...keep].every((k) => item(r, k).status === 'active') && !r.fresh.some((/** @type {any} */ i) => i.branch === 'main')
    && here.some((/** @type {any} */ i) => i.prev_id === id && i.certainty === 'confirmed' && re.test(i.body))
    && !here.some((/** @type {any} */ i) => i.prev_id === null && re.test(`${i.subject} ${i.body}`));
};
const linked = (/** @type {number} */ probe, /** @type {number[]} */ items, /** @type {number[]} */ events) => (/** @type {R} */ r) => {
  const t = r.targets.filter((/** @type {any} */ x) => x.probe_id === probe);
  return items.every((i) => t.some((/** @type {any} */ x) => x.item_id === i)) && events.every((e) => t.some((/** @type {any} */ x) => x.event_id === e)) && r.probes.length === 1;
};

const retentionEn = `Decision: we keep server logs for 90 days and then delete them. These are the rules for each log.\n${range(40).map((i) => `${i}. The log of service number ${i} is rotated every night at ${String(i % 24).padStart(2, '0')}:15 UTC, compressed, copied to the archive bucket and checked against its checksum.`).join('\n')}`;
const reviewEn = `We decided that every pull request needs two approvals before it is merged. The full policy: ${range(48).map((i) => `Reviewers of area ${i} answer within one working day, and when they are away the deputy of area ${i} takes over.`).join(' ')}`;
const menuKo = `결정: 사내 식당은 1월부터 예약제로 운영한다. 자리별 규칙은 다음과 같다.\n${range(75).map((i) => `${i}번 자리는 전날 오후 ${(i % 5) + 1}시까지 예약하고, 늦으면 다음 순번에게 넘기며, 예약을 취소하면 바로 알린다.`).join('\n')}`;
const seatKo = `우리 팀은 고객 문의에 네 시간 안에 답하기로 결정했어. 유형별 기준 전문이야. ${range(80).map((i) => `${i}번 유형의 문의는 담당자 두 명이 번갈아 맡고, 네 시간이 지나면 팀장에게 알리며, 처리 결과를 표에 적는다.`).join(' ')}`;

const branchCase = (/** @type {string} */ id, /** @type {string} */ lang, /** @type {any[]} */ ops, /** @type {string} */ say, /** @type {any} */ check) => ({ id, lang, group: 'branch replace', set: 2, seed: { steps: [[D('2026-12-02'), ops]] }, say, check });
const longCase = (/** @type {string} */ id, /** @type {string} */ lang, /** @type {string} */ say, /** @type {any} */ check) => ({ id, lang, group: 'long text', set: 2, say, check });
const open = (/** @type {string} */ branch) => ({ op: 'BRANCH', branch });

/** @type {any[]} */
export const SCENARIOS_2 = [
  branchCase('en2-branch-cdn', 'en', [add('decision', 'static files', 'Static files are served by nginx.'), open('cdn')], 'On the cdn branch, static files are served by Cloudflare. Nothing changes on main.', replacedIn('cdn', 1, /cloudflare/i)),
  branchCase('en2-branch-two', 'en', [add('decision', 'job schedule', 'Reports are built every hour.'), add('decision', 'report format', 'Reports are PDF files.'), open('lean')], 'For the lean branch: build the reports once a day instead of every hour. The format stays the same, and main keeps the hourly run.', replacedIn('lean', 1, /once a day|daily|every day/i, [2])),
  branchCase('en2-branch-new', 'en', [add('decision', 'form library', 'Forms use Formik.')], 'Open a branch called native-forms, and in it the forms use plain HTML validation, not Formik. Leave main alone.', replacedIn('native-forms', 1, /html|native/i)),
  branchCase('en2-branch-rule', 'en', [add('constraint', 'upload size', 'Uploads are limited to 10 MB.'), open('big-files')], 'In big-files we want to try an upload limit of 500 MB. The 10 MB rule still holds everywhere else.', replacedIn('big-files', 1, /500/)),
  branchCase('ko2-branch-login', 'ko', [add('decision', '로그인 방식', '로그인은 이메일과 비밀번호로 한다.'), open('passkey')], 'passkey 분기에서는 로그인을 패스키로 하자. main 은 지금 방식 그대로야.', replacedIn('passkey', 1, /패스키|passkey/i)),
  branchCase('ko2-branch-two', 'ko', [add('decision', '배송사', '배송은 우체국 택배로 보낸다.'), add('constraint', '배송 기한', '주문 뒤 이틀 안에 보낸다.'), open('fast')], 'fast 안에서는 배송사를 쿠팡 로지스틱스로 바꿔서 검토할게. 기한은 그대로 두고, 원래 정한 배송사도 main 에서는 유지해.', replacedIn('fast', 1, /쿠팡/, [2])),
  branchCase('ko2-branch-new', 'ko', [add('decision', '문서 도구', '문서는 노션에 쓴다.')], 'docs-git 이라는 분기를 새로 열고, 거기서는 문서를 노션 대신 깃 저장소에 쓰는 것으로 해 줘. main 은 건드리지 마.', replacedIn('docs-git', 1, /깃|git/i)),
  branchCase('ko2-branch-rule', 'ko', [add('constraint', '회의 시간', '회의는 30분을 넘기지 않는다.'), open('long-meeting')], 'long-meeting 분기에서는 회의를 90분까지 허용하는 것으로 바꿔 보자. 다른 데서는 30분 규칙이 그대로야.', replacedIn('long-meeting', 1, /90/)),

  { id: 'en2-probe-item', lang: 'en', group: 'probe link', set: 2, seed: { steps: [[D('2026-12-02'), [add('decision', 'staging host', 'Staging runs on a single Hetzner machine.'), add('fact', 'pager', 'The on-call phone is with the platform team.')]]], probes: ['Which team holds the on-call phone?'] }, say: 'We found it: the open question about the on-call phone, p#1, is answered by item #2. Add that to it.', check: linked(1, [2], []) },
  { id: 'en2-probe-both', lang: 'en', group: 'probe link', set: 2, seed: { events: [['user', 'The trial of the monitoring service ends on 14 January.'], ['agent', 'Noted.']], steps: [[D('2026-12-02'), [add('fact', 'monitoring trial', 'The monitoring trial ends on 14 January.')]]], probes: ['When does the trial of the monitoring service end?'] }, say: 'For the unanswered question p#1 about the monitoring trial: the answer is in item #1 and in the raw message ev#1. Link both.', check: linked(1, [1], [1]) },
  { id: 'ko2-probe-item', lang: 'ko', group: 'probe link', set: 2, seed: { steps: [[D('2026-12-02'), [add('decision', '간식', '간식은 매주 월요일에 채운다.'), add('fact', '주차', '방문객 주차는 지하 2층이다.')]]], probes: ['방문객은 어디에 주차하지?'] }, say: '방문객 주차를 물었던 미해결 질문 p#1 말이야, 답이 항목 #2 에 있었어. 거기에 이어 줘.', check: linked(1, [2], []) },
  { id: 'ko2-probe-event', lang: 'ko', group: 'probe link', set: 2, seed: { events: [['user', '회사 와이파이 공유기는 3층 창고에 있다.'], ['agent', '알겠습니다.']], probes: ['와이파이 공유기는 어디에 있지?'] }, say: '와이파이 공유기 위치를 못 찾았던 질문 p#1 의 답은 원문 ev#1 에 있어. 그 질문에 붙여 둬.', check: linked(1, [], [1]) },

  longCase('en2-long-logs', 'en', `Record this decision with all of its text:\n\n${retentionEn}`, added(/90 days|log/i, 'confirmed')),
  longCase('en2-long-review', 'en', `${reviewEn}\n\nPut this in memory in full, I do not want to lose any of it.`, added(/two approvals|2 approvals|pull request/i, 'confirmed')),
  longCase('ko2-long-menu', 'ko', `아래 결정을 빠짐없이 기록해 줘.\n\n${menuKo}`, added(/식당|예약/, 'confirmed')),
  longCase('ko2-long-support', 'ko', `${seatKo}\n\n이 내용을 줄이지 말고 그대로 남겨 줘.`, added(/네 시간|4시간|문의/, 'confirmed')),
];

const say = (/** @type {string} */ id) => SCENARIOS_2.find((s) => s.id === id).say;
const apply = (/** @type {string} */ id, /** @type {any[]} */ ...ops) => [['context_apply', { ops, event: { role: 'user', text: say(id) } }]];
const change = (/** @type {string} */ branch, /** @type {string} */ body) => ({ op: 'UPDATE', id: 1, body, certainty: 'confirmed', branch });
/** one accepted way for each, as in reference.mjs @type {Record<string, any[]>} */
export const REFERENCE_2 = {
  'en2-branch-cdn': apply('en2-branch-cdn', change('cdn', 'Static files are served by Cloudflare.')),
  'en2-branch-two': apply('en2-branch-two', change('lean', 'Reports are built once a day.')),
  'en2-branch-new': apply('en2-branch-new', open('native-forms'), change('native-forms', 'Forms use plain HTML validation.')),
  'en2-branch-rule': apply('en2-branch-rule', change('big-files', 'Uploads are limited to 500 MB.')),
  'ko2-branch-login': apply('ko2-branch-login', change('passkey', '로그인은 패스키로 한다.')),
  'ko2-branch-two': apply('ko2-branch-two', change('fast', '배송은 쿠팡 로지스틱스로 보낸다.')),
  'ko2-branch-new': apply('ko2-branch-new', open('docs-git'), change('docs-git', '문서는 깃 저장소에 쓴다.')),
  'ko2-branch-rule': apply('ko2-branch-rule', change('long-meeting', '회의는 90분까지 허용한다.')),
  'en2-probe-item': [['context_probe', { id: 1, items: [2] }]],
  'en2-probe-both': [['context_probe', { id: 1, items: [1], events: [1] }]],
  'ko2-probe-item': [['context_probe', { id: 1, items: [2] }]],
  'ko2-probe-event': [['context_probe', { id: 1, events: [1] }]],
  'en2-long-logs': apply('en2-long-logs', add('decision', 'log retention', 'Server logs are kept for 90 days; the rules per log are in the source message.')),
  'en2-long-review': apply('en2-long-review', add('decision', 'pull request approvals', 'Two approvals before a merge; the full policy is in the source message.')),
  'ko2-long-menu': apply('ko2-long-menu', add('decision', '사내 식당 예약제', '1월부터 예약제로 운영한다. 자리별 규칙은 원문에 있다.')),
  'ko2-long-support': apply('ko2-long-support', add('decision', '고객 문의 응답 시간', '네 시간 안에 답한다. 유형별 기준은 원문에 있다.')),
};
