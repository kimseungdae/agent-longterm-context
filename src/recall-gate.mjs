// 자동 회상 정밀도 게이트 (auto-recall 전용. context_recall 결과는 바꾸지 않는다).
//
// 자동 회상은 질의의 낱말 하나만 맞아도 항목·세션을 붙였다. 흔한 낱말("개선", "workflow")이나 한국어 활용형("않나", "진행해서")
// 하나로 걸린 기억은 대개 관련이 없었다(2026-12-21 실측: 붙인 단위의 19%만 관련). 이 게이트는 이미 조립한 회상 글에서
// 약한 단위만 빼고 남은 글은 그대로 둔다. 강한 단위는 오늘과 같은 모양·순서·길이로 붙는다.
//
// 단위: 상태 항목 한 줄(과 그 출처 원문 줄), 원문 세션 묶음 하나, 세션 작업 흔적 한 줄.
// 지지도(support): 단위 글에 들어 있는 "내용 낱말"의 희귀도 가중치 합. 내용 낱말 = 질의 낱말 중 가중치가 minTermWeight 이상이고
//   한국어 활용형(어미로 끝나는 말)이 아닌 것. 가중치는 원문 검색과 같은 ln(1 + 패시지 수 / df) 이다.
// 지지도가 minSupport 미만인 단위는 빼고, 그 제목만 한 줄 안내(Possible matches)로 남긴다. 다 빠지면 안내 한 줄만 붙는다.
// 지지도 기준의 예외 세 가지(최신 값은 빠지고 옛 값만 남던 문제. bench/perf/results/gate-keep-latest/README.md):
//   1. 시점을 묻는 말(currently, 현재)은 주제를 가리키지 않는다. 주제 낱말이 함께 있는 단위에서만 지지도에 넣는다.
//   2. 뱅크에 있는 주제 낱말의 가중치를 다 더해도 minSupport 에 못 미치는 질문("How many bikes ...")은 그 합을 기준으로 쓴다.
//   3. 남는 단위와 내용 낱말을 공유하면서 그 낱말을 담은 남는 단위들보다 더 최근인 단위는, 가장 최근 것 하나를(항목·세션 각각) 남긴다.
// 원문 세션은 기준을 넘는 세션이 하나라도 있으면 가장 강한 세션과 견주어 다시 거른다(relativeSessions. 측정: bench/perf/results/gate-precision/README.md):
//   세션 점수 = 한 발화(패시지)에 함께 맞은 주제 낱말 가중치의 최댓값 × (1 + 0.3 ln(맞은 발화 수)). 세션 여기저기 흩어진 낱말은 더하지 않는다.
//   가장 강한 발화 점수의 0.6배(개수·목록을 묻는 질문은 0.3배)에 못 미치는 세션을 뺀다. 요구하는 점수는 minSupport 의 2배를 넘지 않는다.
//   주제 낱말이 있는 검색 1~3위 발화의 세션은 남긴다. 뱅크에 있는 내용 낱말이 하나뿐인 질문은 낱말로 견줄 근거가 적어 검색 1·2위를 그대로 믿는다.
//   위 3번(최신)도 그대로 따른다.
// 기본 기준은 뱅크 크기에 맞춘다: 최대 가중치 ln(1 + 패시지 수) 의 0.24배(낱말), 0.48배(지지도). 3만 패시지에서 약 2.5와 5.0.

import { hasHangul, passageTerms } from './search.mjs';

/** 한국어 활용형·연결형 어미. 이런 어미로 끝나는 질의 낱말은 희귀해도 주제를 가리키지 않는다("진행해서", "않나", "작성해줘"). */
const KO_FUNCTION_FORM = /(?:해서|어서|아서|해줘|어줘|아줘|해봐|하고|하게|하면|으면|는데|은데|지마|지만|니까|는지|은지|을까|할까|해야|어야|아야|했어|했다|한다|된다|해요|어요|아요|니다|나요|까요|세요|하지|되나|않나|있나|없나|하나|되는|하는|있는|없는|하던|되던|이고|였다|면서|려고|도록|겠다|겠어|하자|할게|하니|으로|에서|해해)$/;

/** 시점을 묻는 말. 드물어도 주제를 가리키지 않는다: "currently" 하나만 맞은 세션은 강하지 않다. */
const TIME_WORDS = new Set('currently current nowadays today recent lately latest newest still already yet 현재 요즘 요새 최근 최신 오늘 아직 여전히'.split(' '));

// ── Porter 어간: SQLite FTS5 'porter unicode61 remove_diacritics 2' 와 같은 결과 ──
// 원문 검색(pass_words)은 이 토크나이저로 낱말을 맞춘다("falcons" = "falcon", "cafés" = "cafe"). 게이트도 같은 어간으로 세야
// 검색이 찾은 단위를 약하다고 빼지 않는다. SQLite fts5_tokenize.c 의 porter 를 바이트 단위로 옮겼다(영어가 아닌 글자의 바이트는 자음으로 친다).
const vowelByte = (/** @type {number} */ c, /** @type {boolean} */ yVowel) => c === 97 || c === 101 || c === 105 || c === 111 || c === 117 || (yVowel && c === 121);
/** VC 하나를 건너뛴 위치(없으면 0) @param {Uint8Array} z @param {number} start @param {number} n @param {boolean} prevCons */
const gobbleVC = (z, start, n, prevCons) => {
  let cons = prevCons;
  let i = 0;
  for (; i < n; i++) if (!(cons = !vowelByte(z[start + i], cons))) break;
  for (i++; i < n; i++) if ((cons = !vowelByte(z[start + i], cons))) return i + 1;
  return 0;
};
const mGt0 = (/** @type {Uint8Array} */ z, /** @type {number} */ n) => gobbleVC(z, 0, n, false) !== 0;
const mGt1 = (/** @type {Uint8Array} */ z, /** @type {number} */ n) => {
  const k = gobbleVC(z, 0, n, false);
  return k !== 0 && gobbleVC(z, k, n - k, true) !== 0;
};
const mEq1 = (/** @type {Uint8Array} */ z, /** @type {number} */ n) => {
  const k = gobbleVC(z, 0, n, false);
  return k !== 0 && gobbleVC(z, k, n - k, true) === 0;
};
const hasVowelAt = (/** @type {Uint8Array} */ z, /** @type {number} */ n) => {
  for (let i = 0; i < n; i++) if (vowelByte(z[i], i > 0)) return true;
  return false;
};
const oStar = (/** @type {Uint8Array} */ z, /** @type {number} */ n) => {
  const last = z[n - 1];
  if (last === 119 || last === 120 || last === 121) return false;
  let mask = 0;
  let cons = false;
  for (let i = 0; i < n; i++) {
    cons = !vowelByte(z[i], cons);
    mask = ((mask << 1) + (cons ? 1 : 0)) & 0xffff;
  }
  return (mask & 7) === 5;
};
const ends = (/** @type {Uint8Array} */ z, /** @type {number} */ n, /** @type {string} */ suf) => {
  if (n <= suf.length) return false;
  for (let i = 0; i < suf.length; i++) if (z[n - suf.length + i] !== suf.charCodeAt(i)) return false;
  return true;
};
/** 접미사 규칙 묶음(끝에서 두 번째 글자별). 첫 일치에서 멈춘다(조건이 안 맞아도) */
const STEP2 = [['ational', 'ate'], ['tional', 'tion'], ['enci', 'ence'], ['anci', 'ance'], ['izer', 'ize'], ['logi', 'log'], ['bli', 'ble'], ['alli', 'al'], ['entli', 'ent'], ['eli', 'e'], ['ousli', 'ous'], ['ization', 'ize'], ['ation', 'ate'], ['ator', 'ate'], ['alism', 'al'], ['iveness', 'ive'], ['fulness', 'ful'], ['ousness', 'ous'], ['aliti', 'al'], ['iviti', 'ive'], ['biliti', 'ble']];
const STEP3 = [['ical', 'ic'], ['ness', ''], ['icate', 'ic'], ['iciti', 'ic'], ['ful', ''], ['ative', ''], ['alize', 'al']];
const STEP4 = ['al', 'ance', 'ence', 'er', 'ic', 'able', 'ible', 'ant', 'ement', 'ment', 'ent', 'ion', 'ou', 'ism', 'ate', 'iti', 'ous', 'ive', 'ize'];
/** @param {Uint8Array} z @param {number} n @param {string[][]} rules @param {(z: Uint8Array, n: number) => boolean} cond */
const replaceRule = (z, n, rules, cond) => {
  const key = z[n - 2];
  for (const [suf, rep] of rules) {
    if (suf.charCodeAt(suf.length - 2) !== key || !ends(z, n, suf)) continue;
    const stem = n - suf.length;
    if (!cond(z, stem)) return n;
    for (let i = 0; i < rep.length; i++) z[stem + i] = rep.charCodeAt(i);
    return stem + rep.length;
  }
  return n;
};

/** 한 낱말을 FTS5 처럼 소문자로 바꾸고 악센트를 뗀다(ß·합자는 그대로) @param {string} word */
export function foldToken(word) {
  return word.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC');
}

/** 낱말의 FTS5 porter 어간(악센트를 뗀 뒤) @param {string} word */
export function porterStem(word) {
  const src = new TextEncoder().encode(foldToken(word));
  if (src.length < 3 || src.length > 64) return foldToken(word);
  const z = new Uint8Array(src.length + 4);
  z.set(src);
  let n = src.length;
  // 1a
  if (z[n - 1] === 115) {
    if (z[n - 2] === 101) n = (n > 4 && z[n - 4] === 115 && z[n - 3] === 115) || (n > 3 && z[n - 3] === 105) ? n - 2 : n - 1;
    else if (z[n - 2] !== 115) n -= 1;
  }
  // 1b
  let step1b = false;
  if (z[n - 2] === 101) {
    if (ends(z, n, 'eed')) {
      if (mGt0(z, n - 3)) n -= 1;
    } else if (ends(z, n, 'ed') && hasVowelAt(z, n - 2)) {
      n -= 2;
      step1b = true;
    }
  } else if (z[n - 2] === 110 && ends(z, n, 'ing') && hasVowelAt(z, n - 3)) {
    n -= 3;
    step1b = true;
  }
  if (step1b) {
    const add = ends(z, n, 'at') || ends(z, n, 'bl') || ends(z, n, 'iz');
    if (add) z[n++] = 101;
    else {
      const c = z[n - 1];
      if (!vowelByte(c, false) && c !== 108 && c !== 115 && c !== 122 && c === z[n - 2]) n -= 1;
      else if (mEq1(z, n) && oStar(z, n)) z[n++] = 101;
    }
  }
  // 1c
  if (z[n - 1] === 121 && hasVowelAt(z, n - 1)) z[n - 1] = 105;
  // 2, 3, 4
  n = replaceRule(z, n, STEP2, mGt0);
  n = replaceRule(z, n, STEP3, mGt0);
  n = replaceRule(z, n, STEP4.map((s) => [s, '']), (zz, stem) => mGt1(zz, stem) && (!ends(zz, stem + 3, 'ion') || zz[stem - 1] === 115 || zz[stem - 1] === 116));
  // 5a, 5b
  if (z[n - 1] === 101 && (mGt1(z, n - 1) || (mEq1(z, n - 1) && !oStar(z, n - 1)))) n -= 1;
  if (n > 1 && z[n - 1] === 108 && z[n - 2] === 108 && mGt1(z, n - 1)) n -= 1;
  return new TextDecoder().decode(z.subarray(0, n));
}

/** 기본 비율(최대 가중치 대비) */
export const GATE_TERM_RATIO = 0.24;
export const GATE_SUPPORT_RATIO = 0.48;

/**
 * 뱅크 크기에 맞춘 기준값. 설정의 절대값이 있으면 그것을 쓴다.
 * @param {number} passages @param {{minSupport?: number, minTermWeight?: number}} [over]
 */
export function gateThresholds(passages, over = {}) {
  const maxWeight = Math.log(1 + Math.max(1, passages));
  return {
    maxWeight,
    minTermWeight: over.minTermWeight ?? Math.round(GATE_TERM_RATIO * maxWeight * 100) / 100,
    minSupport: over.minSupport ?? Math.round(GATE_SUPPORT_RATIO * maxWeight * 100) / 100,
    // 설정으로 고정한 기준은 질문에 맞춰 낮추지 않는다
    ...(over.minSupport === undefined ? {} : { fixedSupport: true }),
  };
}

/** 가장 강한 발화 대비 남기는 비율 */
export const GATE_RELATIVE = 0.6;
/** 개수·목록·비교를 묻는 질문의 비율: 여러 세션이 함께 근거일 수 있다 */
export const GATE_RELATIVE_LIST = 0.3;
/** 상대 기준의 상한(minSupport 의 배수) */
const GATE_RELATIVE_CAP = 2;
/** 맞은 발화 수의 반영 정도 */
const GATE_DENSITY = 0.3;

const LIST_EN = /\b(how many|how much|how often|all|list|every|each|total|both|times|order|compare|common|(which|what)( \w+)? \w+[^s\W]s (has|have|had|do|does|did|are|were|is))\b/i;
const LIST_KO = /몇|얼마나|모두|모든|전부|전체|각각|목록|리스트|총 |합계|개수|횟수|순서|비교|차이|공통|종류|[가-힣]들(은|이|을|의|에|도|과|만)?(?![가-힣])/;
/** 개수·목록·비교를 묻는 질문인가 @param {string} query */
export function isListQuestion(query) {
  return LIST_EN.test(query) || LIST_KO.test(query);
}

/** 한국어 활용형인가 @param {string} term */
export function isFunctionForm(term) {
  return hasHangul(term) && KO_FUNCTION_FORM.test(term);
}

/**
 * 질의의 내용 낱말과 가중치(무거운 것부터).
 * 검색이 살펴봤지만 원문 어디에도 없던 낱말(queryTerms 중 termWeights 에 없음)은 가장 드문 낱말로 본다(maxWeight). 상태 항목에만 있는 이름이 그렇다.
 * 검색이 살펴보지 않은 낱말(검색어 상한 뒤, 통째로 다룬 값의 조각)은 queryTerms 에 넣지 않는다.
 * 별칭(aliasCap 에 있는 낱말: 사용자가 쓰지 않고 별칭 사전이 더한 말)은 원문에 없어도 maxWeight 를 받지 않고,
 * 가중치가 그 별칭을 부른 원래 낱말의 가중치를 넘지 않는다(흔한 "env" 가 드문 "환경변수" 로 무거워지지 않게).
 * @param {Map<string, number>} termWeights @param {number} minTermWeight @param {string[]} [queryTerms] @param {number} [maxWeight]
 * @param {Map<string, number>} [aliasCap] 별칭 낱말 → 상한 가중치
 * @returns {[string, number][]}
 */
export function contentTerms(termWeights, minTermWeight, queryTerms = [], maxWeight = 0, aliasCap = new Map()) {
  const all = new Map(termWeights);
  for (const t of queryTerms) if (!all.has(t) && !aliasCap.has(t)) all.set(t, maxWeight);
  for (const [t, cap] of aliasCap) if (all.has(t)) all.set(t, Math.min(/** @type {number} */ (all.get(t)), cap));
  return [...all].filter(([t, w]) => w >= minTermWeight && !isFunctionForm(t)).sort((a, b) => b[1] - a[1]);
}

/**
 * 글에 들어 있는 내용 낱말과 그 가중치 합.
 * 영어·숫자 낱말은 낱말 단위로(원문 검색처럼 Porter 어간으로: "falcons" = "falcon"), 한국어와 기호가 든 낱말(a20-1664, cskwork/skills 조각)은 부분 문자열로 맞춘다.
 * @param {string} text @param {[string, number][]} terms
 */
export function support(text, terms) {
  if (!terms.length || !text) return { weight: 0, matched: [] };
  const tokens = new Set(passageTerms(text).map(porterStem));
  const low = text.toLowerCase();
  const matched = terms.filter(([t]) => tokens.has(porterStem(t)) || ((hasHangul(t) || /[-_./]/.test(t)) && low.includes(t)));
  return { weight: matched.reduce((s, [, w]) => s + w, 0), matched: matched.map(([t]) => t) };
}

/**
 * 가장 강한 세션과 견주어 남길 세션. 기준을 넘는 세션이 있을 때만 부른다(모두 약하면 하나도 남기지 않는다).
 * @param {any[]} sessions @param {[string, number][]} topicTerms 주제 낱말과 가중치 @param {number} minSupport @param {{list: boolean, single: boolean}} q list: 개수·목록을 묻는 질문인가. single: 원문에 있는 내용 낱말이 하나 이하인가
 * @returns {Set<any>}
 */
function relativeSessions(sessions, topicTerms, minSupport, { list, single }) {
  const scored = sessions.map((g) => {
    const weights = g.hits.map((/** @type {any} */ h) => support(h.text, topicTerms).weight);
    const best = Math.max(0, ...weights);
    const hits = weights.filter((/** @type {number} */ w) => w > 0).length;
    // 검색 순위(0 부터). 순위가 없는 결과에는 순위 예외를 쓰지 않는다
    const rank = Math.min(...g.hits.map((/** @type {any} */ h) => h.rank ?? Infinity));
    return { g, best, score: best * (1 + GATE_DENSITY * Math.log(Math.max(1, hits))), rank };
  });
  const top = Math.max(0, ...scored.map((s) => s.best));
  const need = Math.min((list ? GATE_RELATIVE_LIST : GATE_RELATIVE) * top, GATE_RELATIVE_CAP * minSupport);
  return new Set(scored.filter((s) => (s.best > 0 && s.score >= need - 1e-9) || (s.rank < 3 && s.best > 0) || (single && s.rank < 2)).map((s) => s.g));
}

/**
 * 회상 결과의 단위마다 강약을 매긴다.
 * @param {{items: any[], sessions: any[], events: any[], artifacts?: any[], termWeights?: Map<string, number>, query?: string}} r
 * @param {{minSupport: number, minTermWeight: number, maxWeight?: number, fixedSupport?: boolean}} th
 * @param {string[]} [queryTerms] 검색이 실제로 살펴본 질의 낱말(recall 의 searchTerms). 그중 원문에 없던 낱말(df 0)만 가장 드문 낱말로 친다
 * @param {{aliasCap?: Map<string, number>, keepItems?: Set<number>}} [opts] aliasCap: 별칭 낱말의 가중치 상한. keepItems: 강약과 관계없이 남길 항목(확정 제약·결정)
 */
export function classifyUnits(r, th, queryTerms = [], opts = {}) {
  const terms = contentTerms(r.termWeights instanceof Map ? r.termWeights : new Map(), th.minTermWeight, queryTerms, th.maxWeight ?? 0, opts.aliasCap);
  const keep = opts.keepItems ?? new Set();
  const itemSup = r.items.map((it) => support(`${it.subject}\n${it.body}`, terms));
  const sessionSup = r.sessions.map((g) => support(g.hits.map((/** @type {any} */ e) => e.text).join('\n'), terms));
  // 뱅크에 실제로 있는 낱말(원문에서 찾았거나 항목에 있는 것). 어디에도 없는 낱말의 가중치는 어떤 단위도 얻을 수 없다
  const inBank = new Set([...(r.termWeights?.keys() ?? []), ...itemSup.flatMap((s) => s.matched)]);
  const topicTerms = terms.filter(([t]) => !TIME_WORDS.has(t));
  // 주제 낱말이 뱅크에 하나도 없으면 시점 말도 그대로 센다
  const topic = new Set((topicTerms.some(([t]) => inBank.has(t)) ? topicTerms : terms).map(([t]) => t));
  // 별칭은 원래 낱말과 같은 뜻이라 더하지 않는다
  const attainable = terms.reduce((n, [t, w]) => (topic.has(t) && inBank.has(t) && !opts.aliasCap?.has(t) ? n + w : n), 0);
  const minSupport = attainable > 0 && !th.fixedSupport ? Math.min(th.minSupport, attainable) : th.minSupport;
  const isStrong = (/** @type {{weight: number, matched: string[]}} */ s) => s.weight >= minSupport - 1e-9 && (s.matched.length === 0 || s.matched.some((t) => topic.has(t)));
  const weakItems = new Set(r.items.filter((it, i) => !keep.has(it.id) && !isStrong(itemSup[i])).map((it) => it.id));
  const passing = r.sessions.filter((g, i) => isStrong(sessionSup[i]));
  const strongSession = passing.length ? relativeSessions(r.sessions, terms.filter(([t]) => topic.has(t)), th.minSupport, { list: isListQuestion(r.query ?? ''), single: terms.filter(([t]) => r.termWeights?.has(t)).length <= 1 }) : new Set();
  // 설정으로 고정한 minSupport 에 못 미치는 세션은 상대 기준으로도 남기지 않는다
  if (th.fixedSupport) for (const g of strongSession) if (!passing.includes(g)) strongSession.delete(g);
  // 같은 주제의 최신 단위: 옛 값만 남고 바뀐 값이 빠지지 않게 한다
  const units = [
    ...r.items.map((it, i) => ({ kind: 'item', ref: /** @type {any} */ (it), ts: it.created_at, topics: itemSup[i].matched.filter((t) => topic.has(t)), kept: !weakItems.has(it.id) })),
    ...r.sessions.map((g, i) => ({ kind: 'session', ref: /** @type {any} */ (g), ts: g.ts, topics: sessionSup[i].matched.filter((t) => topic.has(t)), kept: strongSession.has(g) })),
  ].filter((u) => u.ts && u.topics.length > 0);
  /** @type {Map<string, string>} 낱말 → 그 낱말을 담은 남는 단위 중 가장 최근 시각 */
  const newestKept = new Map();
  for (const u of units) if (u.kept) for (const t of u.topics) if (u.ts > (newestKept.get(t) ?? '')) newestKept.set(t, u.ts);
  for (const kind of ['item', 'session']) {
    const newer = units.filter((u) => u.kind === kind && !u.kept && u.topics.some((t) => newestKept.has(t) && u.ts > /** @type {string} */ (newestKept.get(t))));
    if (!newer.length) continue;
    const latest = newer.reduce((a, b) => (b.ts > a.ts ? b : a));
    if (kind === 'item') weakItems.delete(latest.ref.id);
    else strongSession.add(latest.ref);
  }
  // 남는 항목의 출처 원문. 이 원문을 실은 세션 묶음·출처 줄은 빼지 않는다(빼면 강한 항목이 근거 없이 남는다)
  const strongSources = new Set(r.items.filter((it) => !weakItems.has(it.id)).flatMap((it) => it.sources ?? []));
  // 빼는 항목만의 출처 원문. 출처 줄은 글자 예산에 잘려 `(#<id> 의 출처)` 꼬리가 없을 수 있어 ev 번호로 찾는다
  /** @type {Map<number, number>} 빼는 항목만의 출처 원문 ev → 그 항목 id(먼저 나온 항목) */
  const weakSources = new Map();
  for (const it of r.items) if (weakItems.has(it.id)) for (const ev of it.sources ?? []) if (!strongSources.has(ev) && !weakSources.has(ev)) weakSources.set(ev, it.id);
  /** 세션 묶음 키: 세션 이름, 세션이 없으면 ev:<첫 적중 id> */
  const weakSessions = new Set();
  const weakSessionEvents = [];
  for (const g of r.sessions) {
    if (g.hits.some((e) => strongSources.has(e.id))) continue;
    if (strongSession.has(g)) continue;
    weakSessions.add(g.session ?? `ev:${g.hits[0]?.id}`);
    if (g.hits[0]) weakSessionEvents.push(g.hits[0]);
  }
  const weakArtifacts = new Set((r.artifacts ?? []).filter((a) => !isStrong(support([...(a.files ?? []), ...(a.commands ?? []), ...(a.errors ?? [])].join(' '), terms))).map((a) => a.session));
  return { terms, weakItems, weakSessions, weakSessionEvents, weakArtifacts, strongSources, weakSources };
}

/**
 * 조립한 회상 글(renderRecall 의 'raw' 출력)에서 약한 단위를 뺀다. 나머지 줄은 그대로 둔다.
 * 빼는 것: 상태 항목 줄 `- #<id> [`, 그 항목의 변경 이력 줄 `- #<id> 계보:`, 출처 원문 줄 `(#<id> 의 출처)`, 작업 흔적 줄 `- 세션 <이름> (`,
 * 원문 세션 묶음(`### ` 머리부터 빈 줄까지), 세션 없는 원문 줄(`▶ ev#<id>`, 키 ev:<id>).
 * 섹션에 남는 줄이 없으면 섹션 제목도 뺀다.
 * 남는 항목의 출처(strongSources)인 원문 줄은 그 줄이 약한 항목의 이름으로 나왔어도 남긴다.
 * 섹션 제목은 이 함수가 그 섹션에서 줄을 뺐고 남은 내용 줄이 없을 때만 뺀다(예산 때문에 처음부터 비어 있던 섹션은 그대로 둔다).
 * @param {string} text @param {{weakItems: Set<number>, weakSessions: Set<string>, weakArtifacts: Set<string>, strongSources?: Set<number>, weakSources?: Map<number, number>}} weak
 * removed.items 에는 상태 줄이 예산에 잘려 변경 이력·출처 줄만 보인 항목도 넣는다. touched 는 줄을 뺀 섹션 수(0 이면 받은 글 그대로).
 * @returns {{text: string, removed: {items: number[], sessions: string[], artifacts: string[]}, kept: {items: number, sessions: number, artifacts: number}, touched: number}}
 */
export function pruneRendered(text, { weakItems, weakSessions, weakArtifacts, strongSources = new Set(), weakSources = new Map() }) {
  const removed = { items: /** @type {number[]} */ ([]), sessions: /** @type {string[]} */ ([]), artifacts: /** @type {string[]} */ ([]) };
  const kept = { items: 0, sessions: 0, artifacts: 0 };
  const lines = text.split('\n');
  const out = [];
  /** 이 함수가 줄을 뺀 섹션 제목 */
  const touched = new Set();
  const dropItem = (/** @type {number} */ id) => {
    if (!removed.items.includes(id)) removed.items.push(id);
    touched.add(section);
  };
  let section = '';
  /** @type {string[]|null} */
  let block = null;
  let dropBlock = false;
  const flushBlock = () => {
    if (block && !dropBlock) {
      out.push(...block);
      kept.sessions++;
    }
    block = null;
    dropBlock = false;
  };
  for (const line of lines) {
    if (line.startsWith('## ')) {
      flushBlock();
      section = line;
      out.push(line);
      continue;
    }
    if (section.startsWith('## 원문') && line.startsWith('### ')) {
      flushBlock();
      const name = /· 세션 (\S+) ·/.exec(line)?.[1];
      block = [line];
      const key = name ?? null;
      dropBlock = key !== null && weakSessions.has(key);
      if (dropBlock) {
        removed.sessions.push(/** @type {string} */ (key));
        touched.add(section);
      }
      continue;
    }
    if (block) {
      block.push(line);
      if (line === '') flushBlock();
      continue;
    }
    if (section.startsWith('## 원문')) {
      // 세션이 없는 원문은 `### ` 머리 없이 `▶ ev#<id> …` 한 줄(긴 원문은 같은 id 의 여러 줄)로 붙는다. 묶음 키는 ev:<id>
      const ev = /^[▶-] ev#(\d+) /.exec(line)?.[1];
      if (ev !== undefined) {
        const key = `ev:${ev}`;
        if (weakSessions.has(key) && !strongSources.has(Number(ev))) {
          if (!removed.sessions.includes(key)) removed.sessions.push(key);
          touched.add(section);
          continue;
        }
      }
    }
    if (section.startsWith('## 상태 항목')) {
      const id = /^- #(\d+) \[/.exec(line)?.[1];
      if (id !== undefined) {
        if (weakItems.has(Number(id))) {
          dropItem(Number(id));
          continue;
        }
        kept.items++;
      }
    } else if (section.startsWith('## 변경 이력')) {
      const owner = /^- #(\d+) 계보:/.exec(line)?.[1];
      if (owner !== undefined && weakItems.has(Number(owner))) {
        dropItem(Number(owner));
        continue;
      }
    } else if (section.startsWith('## 항목의 출처 원문')) {
      const owner = /\(#(\d+) 의 출처\)$/.exec(line)?.[1];
      const ev = /^- ev#(\d+) /.exec(line)?.[1];
      const evId = ev === undefined ? undefined : Number(ev);
      const ownerWeak = owner !== undefined && weakItems.has(Number(owner));
      const drop = evId !== undefined ? !strongSources.has(evId) && (weakSources.has(evId) || ownerWeak) : ownerWeak;
      if (drop) {
        dropItem(ownerWeak ? Number(owner) : /** @type {number} */ (weakSources.get(/** @type {number} */ (evId))));
        continue;
      }
    } else if (section.startsWith('## 세션 작업 흔적')) {
      const name = /^- 세션 (\S+) \(/.exec(line)?.[1];
      if (name !== undefined) {
        if (weakArtifacts.has(name)) {
          removed.artifacts.push(name);
          touched.add(section);
          continue;
        }
        kept.artifacts++;
      }
    }
    out.push(line);
  }
  flushBlock();
  // 뺀 줄이 없으면 받은 글 그대로(게이트를 끈 것과 같은 바이트)
  if (!touched.size) return { text, removed, kept, touched: 0 };
  // 뺀 줄 사이에 남은 빈 줄이 겹치지 않게 하나로 줄인다
  const left = dropEmptySections(out, touched).filter((l, i, a) => !(l === '' && a[i - 1] === ''));
  // 원문이 빈 줄로 끝나지 않았으면, 마지막 단위나 섹션을 뺀 뒤 끝에 남은 빈 줄도 뺀다
  if (!text.endsWith('\n')) while (left.length && left[left.length - 1] === '') left.pop();
  const pruned = left.join('\n');
  return { text: pruned, removed, kept, touched: touched.size };
}

/** 줄을 뺀 섹션(touched) 중 내용 줄(`- `, `▶`, `### `)이 하나도 남지 않은 섹션의 제목과 빈 줄을 뺀다. @param {string[]} lines @param {Set<string>} touched */
function dropEmptySections(lines, touched) {
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith('## ') && touched.has(line)) {
      let j = i + 1;
      let content = false;
      while (j < lines.length && !lines[j].startsWith('## ')) {
        if (/^(- |▶ |### )/.test(lines[j])) content = true;
        j++;
      }
      if (!content) {
        // 제목부터 다음 섹션 앞까지(끝의 빈 줄 포함) 뺀다. 앞의 빈 줄은 다음 섹션과의 사이 줄로 남긴다.
        // 예산 때문에 생략한 항목 수 안내("(예산 … 생략: …)")는 그 섹션 것이 아니므로 남긴다
        // 뒤에 빈 줄을 붙여 다음 섹션 제목과 붙지 않게 한다(겹친 빈 줄은 호출한 쪽이 줄인다)
        for (let k = i + 1; k < j; k++) if (lines[k].startsWith('(예산 ')) out.push('', lines[k], '');
        i = j - 1;
        continue;
      }
    }
    out.push(line);
  }
  return out;
}

/**
 * 게이트가 뺀 단위의 안내 제목(최대 max). 항목·원문 제목 뒤에 뺀 작업 흔적의 세션 이름을 붙인다.
 * 작업 흔적만 빠져도 안내가 비지 않게 한다(비면 강한 것이 없을 때 아무것도 붙지 않는다).
 * @param {string[]} pointers 뺀 항목·원문의 제목(store.pointers) @param {string[]} artifacts 뺀 작업 흔적의 세션 이름 @param {number} [max]
 */
export function removedHints(pointers, artifacts, max = 5) {
  return [...pointers, ...artifacts.map((name) => `work trace ${name}`)].slice(0, max);
}
