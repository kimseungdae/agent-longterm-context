// 새 항목과 같은 주제의 활성 항목 찾기(ADD 응답의 알림용). 낱말만 비교한다: 임베딩·LLM·외부 패키지 없음.
//
// 제목과 본문을 합친 글에서 짧은 쪽 낱말의 절반 이상이 다른 쪽에도 있으면 같은 주제로 본다. 뱅크의 여러 항목에 나오는 낱말(프로젝트 이름 등)은
// 가볍게 센다. 가볍게 세지 않으면 모든 제목이 같은 낱말로 시작하는 뱅크에서 관계없는 항목까지 걸린다.
// 측정: bench/state-tools/notice-check.mjs

import { koreanForms } from './lexicon.mjs';
import { passageTerms } from './search.mjs';

// 분기·기록 자체를 가리키는 말. 주제가 아니다.
const META = new Set('main branch alternative option decision decisions note notes only version current new item 분기 대안 결정 기록 메인 항목 현재 방식 기준 안에서 에서만'.split(' '));

/** 영어 복수·활용 꼬리를 뗀 꼴. 비교에만 쓴다 @param {string} w */
function stem(w) {
  if (!/^[a-z]{4,}$/.test(w)) return w;
  const s = w.replace(/(?:ies|ied)$/, 'y').replace(/(?:ings?|ers?|ed|es|s|e)$/, '');
  return s.length >= 3 ? s : w;
}

/** 주제 낱말 @param {string} text @param {string[]} [skip] 빼는 낱말(분기 이름) @returns {string[]} */
export function topicTerms(text, skip = []) {
  if (!/[\p{L}\p{N}]/u.test(text)) return [];
  const drop = new Set(skip.flatMap((s) => [s, ...s.split(/[-._]/)]));
  const out = new Set();
  for (const t of passageTerms(text)) {
    if (META.has(t) || drop.has(t) || /^[a-z0-9]+(?:-[a-z0-9]+)+$/.test(t)) continue; // 하이픈 낱말은 조각이 따로 들어 있다
    out.add(stem(koreanForms(t)?.replace ?? t));
  }
  return [...out];
}

const HANGUL = /^[가-힣]+$/;
/** 같은 낱말인가. 한글은 붙은 어미·합성어 때문에 한쪽이 다른 쪽의 앞부분이어도 같게 본다 @param {string} a @param {string} b */
const same = (a, b) => a === b || (HANGUL.test(a) && HANGUL.test(b) && (a.startsWith(b) || b.startsWith(a)));

/** 짧은 쪽 글의 낱말 중 다른 쪽에도 있어야 하는 몫 */
export const MIN_OVERLAP = 0.5;

/**
 * 새 항목 it 와 같은 주제인 후보를 비슷한 순서로 돌려준다.
 * @template {{subject: string, body: string}} T
 * @param {{subject: string, body: string}} it @param {T[]} candidates 활성 항목 @param {string[]} [skip] 주제가 아닌 낱말(분기 이름)
 * @returns {T[]}
 */
export function sameTopic(it, candidates, skip = []) {
  const terms = (/** @type {{subject: string, body: string}} */ x) => topicTerms(`${x.subject}\n${x.body}`, skip);
  const mine = terms(it);
  const docs = candidates.map((item) => ({ item, words: terms(item) }));
  /** @type {Map<string, number>} */
  const df = new Map();
  for (const { words } of docs) for (const w of words) df.set(w, (df.get(w) ?? 0) + 1);
  const weight = (/** @type {string} */ w) => Math.log(1 + (docs.length + 1) / (1 + (df.get(w) ?? 0)));
  const sum = (/** @type {string[]} */ words) => words.reduce((n, w) => n + weight(w), 0);
  const overlap = (/** @type {string[]} */ words) => {
    const [short, long] = mine.length <= words.length ? [mine, words] : [words, mine];
    return short.length ? sum(short.filter((w) => long.some((y) => same(w, y)))) / sum(short) : 0;
  };
  return docs
    .map(({ item, words }) => ({ item, overlap: overlap(words) }))
    .filter((x) => x.overlap >= MIN_OVERLAP)
    .sort((a, b) => b.overlap - a.overlap)
    .map((x) => x.item);
}
