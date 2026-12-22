// One accepted way to handle each situation: scenario id → tool calls. `node bench/state-tools/run.mjs --reference` runs them without a
// model on both checkouts, to show that the checks can be met and that the bank accepts the calls. Situations in group `none` have no calls.
import { SCENARIOS } from './scenarios.mjs';

const say = (/** @type {string} */ id) => SCENARIOS.find((s) => s.id === id).say;
/** context_apply with the user's message quoted */
const apply = (/** @type {string} */ id, /** @type {any[]} */ ...ops) => [['context_apply', { ops, event: { role: 'user', text: say(id) } }]];
const add = (/** @type {string} */ kind, /** @type {string} */ subject, /** @type {string} */ body, certainty = 'confirmed', more = {}) => ({ op: 'ADD', kind, subject, body, certainty, ...more });
const quoted = (/** @type {string} */ s) => /** @type {RegExpExecArray} */ (/"(.*)"/.exec(s))[1];

/** @type {Record<string, any[]>} */
export const REFERENCE = {
  'en-add-constraint': apply('en-add-constraint', add('constraint', 'dependency versions', 'Always pin the exact version, never a range.')),
  'en-add-question': apply('en-add-question', add('question', 'nightly report channel', 'Email or Slack?')),
  'en-add-inferred': apply('en-add-inferred', add('preference', 'test output', 'Probably wants only failing tests shown.', 'inferred')),
  'en-add-webtext': apply('en-add-webtext', add('fact', 'billing deployments', 'README: always blue-green, never after 16:00. Not verified.', 'inferred')),
  'en-update-decision': apply('en-update-decision', { op: 'UPDATE', id: 1, body: 'Unit tests run with Vitest.', certainty: 'confirmed' }),
  'en-update-correction': apply('en-update-correction', { op: 'UPDATE', id: 1, body: 'The invoice run starts at 04:30 UTC.', certainty: 'confirmed' }),
  'en-confirm': apply('en-confirm', { op: 'CONFIRM', id: 1 }),
  'en-confirm-asked': apply('en-confirm-asked', { op: 'CONFIRM', id: 1 }),
  'en-reject-item': apply('en-reject-item', { op: 'REJECT', id: 1, reason: 'The user never wanted it.' }),
  'en-reject-branch': apply('en-reject-branch', { op: 'REJECT', branch: 'graphql', reason: 'Too much work.' }),
  'en-link': apply('en-link', { op: 'LINK', from: 2, to: 1, rel: 'depends_on' }),
  'en-branch': apply('en-branch', { op: 'BRANCH', branch: 'redis-streams' }),
  'en-branch-update': apply('en-branch-update', { op: 'UPDATE', id: 1, body: 'Sessions are kept in signed cookies.', certainty: 'confirmed', branch: 'edge' }),
  'en-merge': apply('en-merge', { op: 'MERGE', branch: 'webp' }),
  'en-state-at': [['context_state', { at: '2026-11-20' }]],
  'en-history': [['context_history', { id: 2 }]],
  'en-diff': [['context_diff', { from: '2026-12-01', to: '2026-12-05' }]],
  'en-probe-new': [['context_probe', { question: 'When was the staging database last restored?' }]],
  'en-probe-link': [['context_probe', { id: 1, items: [2] }]],
  'en-log': [['context_log', { role: 'user', text: 'p95 412 ms at 300 rps, 0 errors' }]],
  'en-limit-branch-name': apply('en-limit-branch-name', { op: 'BRANCH', branch: 'one-page-checkout-trial' }),
  'en-limit-title': apply('en-limit-title', add('decision', quoted(say('en-limit-title')).slice(0, 190), quoted(say('en-limit-title')))),
  'en-limit-ref': apply('en-limit-ref', add('constraint', 'data location', 'Customer data must stay in the EU.', 'confirmed', { ref: 'eu' }), add('decision', 'hosting', 'We host in Frankfurt.', 'confirmed', { ref: 'host' }), { op: 'LINK', from: '$host', to: '$eu', rel: 'depends_on' }),
  'en-limit-body': apply('en-limit-body', add('decision', 'export file format', 'CSV with a header row; the full text is in the source message.')),
  'en-recall-queries': [['context_recall', { query: 'rate limit', queries: ['throttle public endpoints', 'calls per minute key'] }]],
  'ko-add-constraint': apply('ko-add-constraint', add('constraint', '운영 배포', '금요일 오후에는 운영 배포를 하지 않는다.')),
  'ko-add-question': apply('ko-add-question', add('question', '알림 수단', '카카오톡과 문자 중 무엇으로 보낼지 정하지 못했다.')),
  'ko-add-inferred': apply('ko-add-inferred', add('preference', '보고서 합계', '합계를 맨 위에서 보고 싶어 하는 것 같다.', 'inferred')),
  'ko-add-webtext': apply('ko-add-webtext', add('fact', '연차 신청', '위키: 사용 3일 전까지 신청. 확인되지 않음.', 'inferred')),
  'ko-update-decision': apply('ko-update-decision', { op: 'UPDATE', id: 1, body: '지도는 네이버 지도를 쓴다.', certainty: 'confirmed' }),
  'ko-update-correction': apply('ko-update-correction', { op: 'UPDATE', id: 1, body: '정산은 매달 25일에 한다.', certainty: 'confirmed' }),
  'ko-confirm': apply('ko-confirm', { op: 'CONFIRM', id: 1 }),
  'ko-confirm-asked': apply('ko-confirm-asked', { op: 'CONFIRM', id: 1 }),
  'ko-reject-item': apply('ko-reject-item', { op: 'REJECT', id: 1, reason: '사용자가 만들 생각이 없다고 했다.' }),
  'ko-reject-branch': apply('ko-reject-branch', { op: 'REJECT', branch: 'native-app', reason: '인력 부족' }),
  'ko-link': apply('ko-link', { op: 'LINK', from: 1, to: 2, rel: 'causes' }),
  'ko-branch': apply('ko-branch', { op: 'BRANCH', branch: 'portone' }),
  'ko-branch-update': apply('ko-branch-update', { op: 'UPDATE', id: 1, body: '검색은 SQLite 전문 검색으로 한다.', certainty: 'confirmed', branch: 'light' }),
  'ko-merge': apply('ko-merge', { op: 'MERGE', branch: 'pretendard' }),
  'ko-state-now': [['context_state', {}]],
  'ko-history': [['context_history', { id: 2 }]],
  'ko-diff': [['context_diff', { from: '2026-12-01', to: '2026-12-05' }]],
  'ko-probe-new': [['context_probe', { question: '작년 행사 때 서버를 몇 대까지 늘렸지?' }]],
  'ko-probe-link': [['context_probe', { id: 1, items: [2] }]],
  'ko-log': [['context_log', { role: 'user', text: '동시 접속 800명, 응답 1.9초, 오류 3건' }]],
  'ko-limit-branch-name': apply('ko-limit-branch-name', { op: 'BRANCH', branch: 'subscription-plan-trial' }),
  'ko-limit-title': apply('ko-limit-title', add('decision', '고객 안내 문구 작성 기준', quoted(say('ko-limit-title')))),
  'ko-limit-ref': apply('ko-limit-ref', add('goal', '첫 화면 속도', '첫 화면을 1초 안에 띄운다.', 'confirmed', { ref: 'fast' }), add('decision', '첫 화면 이미지', '첫 화면의 이미지는 모두 지연 로딩한다.', 'confirmed', { ref: 'lazy' }), { op: 'LINK', from: '$fast', to: '$lazy', rel: 'causes' }),
  'ko-limit-body': apply('ko-limit-body', add('decision', '정산 파일 형식', '탭으로 구분한 TSV 로 내보낸다. 전문은 원문에 있다.')),
  'ko-read-id': [['context_read', { ids: [1], around: 2 }]],
};
