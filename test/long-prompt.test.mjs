// 긴 글을 붙여 넣은 질문: 질문의 낱말로 기억을 찾고, 제목 줄이 자리를 차지하지 않고, 훅이 오류로 끝나지 않는다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bankFile } from '../src/paths.mjs';
import { focusQuery } from '../src/focus.mjs';
import { Store } from '../src/store.mjs';
import { renderRecall, runTool } from '../src/tools.mjs';
import { alcCli, memStore, tmpHome, toolCtx } from './helpers.mjs';

const NAMES = ['gateway', 'scheduler', 'indexer', 'mailer', 'billing', 'catalog', 'session', 'metrics', 'uploader', 'resizer', 'notifier', 'archiver'];
const VERBS = ['started', 'retrying', 'finished', 'dropped', 'accepted', 'queued', 'rejected', 'flushed', 'rotated', 'closed', 'opened', 'expired'];
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('\n');
const PASTE = {
  // 원인 1: 서로 다른 낱말이 앞의 32개를 채운다
  stack: times(80, (i) => `    at ${NAMES[i % 12]}Handle${i} (/srv/app/src/${NAMES[(i * 5) % 12]}/${VERBS[i % 12]}${i}.js:${10 + i}:${3 + i})`),
  // 원인 2: 서로 다른 시각이 원문 검색의 32자리를 채운다
  log: times(80, (i) => `2026-12-20T03:${String(i % 60).padStart(2, '0')}:${String(10 + (i % 50))}Z ${NAMES[i % 12]} ${VERBS[(i * 5) % 12]} code${100 + i}`),
  // 원인 3: 하이픈이 든 이름이 다른 낱말보다 앞에 온다
  config: times(80, (i) => `  "feature-${i}-${NAMES[i % 12]}-enabled": true,`),
};
const LANG = {
  ko: { question: '우리 배포는 무슨 요일에 하기로 했지?', memory: '배포는 매주 화요일 오전에 하기로 정했다.', noise: (i) => `${i}번째 회의록은 공유 폴더에 올려 두었다.` },
  en: { question: 'Which weekday did we pick for deployments?', memory: 'We picked Tuesday mornings as the weekday for deployments.', noise: (i) => `Meeting notes number ${i} are in the shared folder.` },
};

function seed(home, lang, ops = []) {
  const s = new Store({ file: bankFile(home, 'b'), bank: 'b' });
  s.importEvents([
    { ts: '2026-11-01T00:00:00Z', role: 'user', session: 'old', text: LANG[lang].memory },
    ...Array.from({ length: 30 }, (_, i) => ({ ts: `2026-11-02T00:${String(i).padStart(2, '0')}:00Z`, role: 'user', session: `n${i}`, text: LANG[lang].noise(i) })),
  ]);
  if (ops.length) s.apply({ ops });
  s.close();
}
const hook = (home, prompt, extra = [], session = 'now') => alcCli(home, ['auto-recall', '--bank', 'b', ...extra], JSON.stringify({ prompt, session_id: session }));
/** 제목 줄은 질문을 되풀이하므로 빼고 본다 */
const body = (out) => out.split('\n').filter((l) => !l.startsWith('# 회상:')).join('\n');
const RECORD_NOTE = /context_apply/;

for (const lang of /** @type {const} */ (['ko', 'en'])) {
  for (const kind of Object.keys(PASTE)) for (const where of ['앞', '뒤']) {
    test(`훅: ${kind} 를 붙여 넣은 질문(${lang}, 질문이 ${where})에 필요한 기억이 붙는다`, () => {
      const home = tmpHome();
      seed(home, lang);
      const { question, memory } = LANG[lang];
      const r = hook(home, where === '앞' ? `${question}\n\n${PASTE[kind]}` : `${PASTE[kind]}\n\n${question}`);
      assert.equal(r.code, 0, r.err);
      assert.ok(body(r.out).includes(memory), r.out.slice(0, 600));
      assert.match(r.out, RECORD_NOTE);
      assert.ok(r.out.length <= 9500);
    });
  }

  test(`훅: 상태 항목이 걸린 아주 긴 질문(${lang})도 오류 없이 기억과 기록 안내를 붙인다 (첫 질문, 이후 질문)`, () => {
    const home = tmpHome();
    const { question, memory } = LANG[lang];
    const item = { op: 'ADD', kind: 'decision', subject: lang === 'ko' ? '배포 요일' : 'weekday for deployments', body: memory, certainty: 'confirmed' };
    seed(home, lang, [item]);
    const prompt = `${question}\n\n${PASTE.stack}\n${PASTE.log}\n${PASTE.config}`;
    assert.ok(prompt.length > 10000, String(prompt.length));
    const first = hook(home, prompt);
    assert.equal(first.code, 0, first.err);
    assert.equal(first.err, '');
    assert.ok(body(first.out).includes(memory));
    assert.match(first.out, RECORD_NOTE);
    // 다른 이야기로 시작한 세션의 다음 질문
    assert.equal(hook(home, lang === 'ko' ? '회의록 공유 폴더' : 'meeting notes folder', [], 'two').code, 0);
    const later = hook(home, prompt, ['--later-min-weight', '1'], 'two');
    assert.equal(later.code, 0, later.err);
    assert.ok(body(later.out).includes(memory), later.out.slice(0, 600));
  });

  test(`context_recall: 붙여 넣은 글이 든 query 와 queries(${lang})에서도 질문의 낱말로 찾는다`, (t) => {
    const ctx = toolCtx(t);
    ctx.store().importEvents([{ ts: '2026-11-01T00:00:00Z', role: 'user', session: 'old', text: LANG[lang].memory }]);
    // 도구의 query 는 500자까지다. 이 안에서도 검색어가 32개를 넘을 수 있다
    const long = `${times(36, (i) => `use-${i}=1`)}\n\n${LANG[lang].question}`;
    assert.ok(long.length <= 500, String(long.length));
    assert.ok(body(runTool('context_recall', { query: long }, ctx).text).includes(LANG[lang].memory));
    assert.ok(body(runTool('context_recall', { query: LANG[lang].question }, ctx).text).includes(LANG[lang].memory));
    assert.equal(ctx.store().recall({ query: 'zebra', queries: [long], passages: true }).events[0]?.session, 'old');
  });
}

test('붙여 넣은 글의 오류 이름이 뱅크에 있으면 그 기억도 찾는다. 뱅크에 없는 이름은 검색어로 쓰지 않는다', (t) => {
  const s = memStore(t);
  s.importEvents([
    { ts: '2026-11-01T00:00:00Z', role: 'user', session: 'a', text: 'PaymentLeaseError 는 재시도 간격을 늘려서 해결했다' },
    { ts: '2026-11-02T00:00:00Z', role: 'user', session: 'b', text: '회의록은 공유 폴더에 둔다' },
  ]);
  const r = s.recall({ query: `${PASTE.stack}\nPaymentLeaseError: lease expired\n${PASTE.log}\n\n이거 전에 어떻게 고쳤지?`, passages: true });
  assert.equal(r.events[0]?.session, 'a');
  assert.ok(r.searchTerms.includes('paymentleaseerror'));
  assert.ok(!r.searchTerms.some((x) => /handle\d/.test(x)), r.searchTerms.join(' '));
});

test('질문의 낱말이 거의 없으면 붙여 넣은 글의 낱말로 찾는다', (t) => {
  const s = memStore(t);
  s.importEvents([{ ts: '2026-11-01T00:00:00Z', role: 'user', session: 'a', text: 'the ledger replica was detached because the disk was full' }]);
  const r = s.recall({ query: `이거 왜 이래?\n\n${times(60, (i) => `2026-12-20T03:00:${10 + (i % 50)}Z ledger replica detached code${i}`)}`, passages: true });
  assert.equal(r.events[0]?.session, 'a');
});

test('물음표가 없는 부탁도 글의 앞과 뒤에서 찾는다', (t) => {
  const s = memStore(t);
  s.importEvents([{ ts: '2026-11-01T00:00:00Z', role: 'user', session: 'a', text: LANG.ko.memory }]);
  for (const q of [`배포 요일을 다시 알려줘\n${PASTE.log}`, `${PASTE.log}\n배포 요일을 다시 알려줘`, `배포 요일을 다시 알려줘\n\`\`\`\n${PASTE.config}\n\`\`\``]) {
    assert.equal(s.recall({ query: q, passages: true }).events[0]?.session, 'a', q.slice(0, 40));
  }
});

test('제목 줄: 360자·검색어 24개까지는 그대로, 넘으면 앞부분과 개수만 적고 글자를 반으로 나누지 않는다', (t) => {
  const ctx = toolCtx(t);
  ctx.store().importEvents([{ ts: '2026-11-01T00:00:00Z', role: 'user', session: 'a', text: '사과 배 포도 복숭아' }]);
  const title = (query) => renderRecall(ctx.store().recall({ query }), 'raw', 8000, ctx.store()).split('\n')[0];
  assert.equal(title('사과 포도'), '# 회상: "사과 포도" (bank=b, 검색어 사과 포도)');
  const at = `사과 ${'힣'.repeat(357)}`;
  assert.equal(at.length, 360);
  assert.equal(title(at), `# 회상: ${JSON.stringify(at)} (bank=b, 검색어 사과 ${'힣'.repeat(357)})`);
  const many = Array.from({ length: 24 }, (_, i) => `사과${String.fromCharCode(0xac00 + i)}`).join(' ');
  assert.ok(title(many).startsWith(`# 회상: ${JSON.stringify(many)} (bank=b`));
  assert.match(title(`${many} 포도주`), /^# 회상: "사과.* 포도주" \(bank=b, 검색어 .* 외 17개\)$/);
  assert.match(title(`${many} ${'포도주 '.repeat(80)}`), /^# 회상: "사과.*…" \(전체 \d+자\) \(bank=b, 검색어 .* 외 17개\)$/);
  for (const pad of ['', ' ']) {
    const cut = title(`${pad}사과 ${'😀'.repeat(500)}`);
    assert.ok(cut.length < 400, String(cut.length));
    assert.ok(cut.isWellFormed());
    assert.match(cut, /전체 100[34]자/);
  }
});

test('예산이 아주 작아도 훅은 오류 없이 기록 안내를 붙이고, 도구에 넣은 작은 예산의 오류는 그대로다', (t) => {
  const home = tmpHome();
  seed(home, 'ko', [{ op: 'ADD', kind: 'fact', subject: '배포 요일', body: LANG.ko.memory, certainty: 'inferred' }]);
  const question = `우리 배포는 무슨 요일에 하기로 했지? ${'그 까닭도 함께 적어 두었는지 궁금하다. '.repeat(6)}`;
  assert.ok(question.length < 360);
  for (const [prompt, k] of [[question, 's'], [`${question}\n${PASTE.log}`, 'l']]) for (const budget of ['100', '130', '200', '400']) {
    const r = hook(home, prompt, ['--budget', budget], `${k}${budget}`);
    assert.equal(r.code, 0, `${budget}: ${r.err}`);
    assert.match(r.out, RECORD_NOTE);
  }
  const ctx = toolCtx(t);
  ctx.store().apply({ ops: [{ op: 'ADD', kind: 'fact', subject: '배포 요일', body: LANG.ko.memory, certainty: 'inferred' }] });
  assert.throws(() => runTool('context_recall', { query: question, budget: 100 }, ctx), /머리말조차 담지 못함/);
});

test('긴 질문의 이어 읽기(resume)도 같은 검색으로 원장을 다시 만든다', () => {
  const home = tmpHome();
  const s = new Store({ file: bankFile(home, 'b'), bank: 'b' });
  s.importEvents(Array.from({ length: 60 }, (_, i) => ({ ts: `2026-11-01T00:${String(i).padStart(2, '0')}:00Z`, role: 'user', session: `s${i}`, text: `배포 요일 기록 ${i}. ${`${i}번 배포를 언제 했는지 자세히 적은 글이다. `.repeat(12)}` })));
  s.close();
  const r = hook(home, `${PASTE.log}\n\n배포 요일 기록을 알려줄래?`, ['--no-gate']);
  const key = /resume="([0-9a-f]+)"/.exec(r.out)?.[1];
  assert.ok(key, r.out.slice(-600));
  const page = alcCli(home, ['recall', '--bank', 'b', '--resume', key]);
  assert.equal(page.code, 0, page.err);
  assert.match(page.out, /배포 요일 기록 \d+/);
  const ids = (/** @type {string} */ t) => new Set([...t.matchAll(/^[▶-] ev#(\d+) /gm)].map((m) => m[1]));
  const first = ids(r.out);
  assert.ok([...ids(page.out)].every((id) => !first.has(id)), '이미 보인 원문은 다시 싣지 않는다');
});

test('띄어쓰기가 없거나 빈칸만 긴 20,000자 줄에서도 검색어를 짧은 시간에 고른다', () => {
  const words = Array.from({ length: 60 }, (_, i) => `word${String.fromCharCode(97 + (i % 26))}${String.fromCharCode(97 + Math.floor(i / 26))}x`).join(' ');
  const lines = {
    '한글 한 덩어리': `${'가나다라마바사'.repeat(2858)}~`,
    '키 뒤에 긴 빈칸': `a:${' '.repeat(20000)}x y z w`,
    '작은따옴표만 이어진 글': `a${"'".repeat(20000)}~`,
    '대소문자가 번갈아 나오는 이름': `${'aB'.repeat(10000)}~`,
    '밑줄만 이어진 줄': '_'.repeat(20000),
  };
  for (const [name, line] of Object.entries(lines)) {
    const t0 = performance.now();
    const out = focusQuery(`${words}\n${line}\n우리 배포는 무슨 요일에 하기로 했지?`, { max: 32, known: () => true, rare: () => true });
    const ms = performance.now() - t0;
    assert.match(out, /요일/, name);
    assert.ok(ms < 1000, `${name}: ${Math.round(ms)}ms`);
  }
});
