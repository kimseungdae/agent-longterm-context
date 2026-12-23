// 새 항목과 같은 주제의 활성 항목 찾기(ADD 응답의 알림용). 낱말만 비교한다: 임베딩·LLM·외부 패키지 없음.
//
// 결정을 바꾸는 항목은 제목을 거의 그대로 다시 쓴다("static files" → "static files (cdn branch)"). 그래서 한쪽 제목의 낱말이 다른 쪽
// 제목·본문에 얼마나 들어 있는지를 양쪽으로 보고, 본문이 겹치는 정도를 더한다. 뱅크의 여러 항목에 나오는 낱말(프로젝트 이름 등)은
// 가볍게 센다: "보드 흐름도" 와 "보드 실시간 로그" 는 "보드" 가 같아도 다른 주제다.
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

/** 한쪽 제목의 낱말이 다른 쪽 글에 들어 있는 몫, 짧은 쪽 글의 낱말이 겹치는 몫의 하한 */
export const MIN_TITLE = 0.5;
export const MIN_TEXT = 0.5;
// 제목이 양쪽으로 거의 같으면 본문이 많이 달라도(긴 본문) 같은 주제로 본다
const SAME_TITLE = 0.9;
const SAME_TITLE_TEXT = 0.27;

/**
 * 새 항목 it 와 같은 주제인 후보를 비슷한 순서로 돌려준다.
 * @template {{subject: string, body: string}} T
 * @param {{subject: string, body: string}} it @param {T[]} candidates 활성 항목 @param {string[]} [skip] 주제가 아닌 낱말(분기 이름)
 * @returns {T[]}
 */
export function sameTopic(it, candidates, skip = []) {
  const terms = (/** @type {{subject: string, body: string}} */ x) => {
    const subject = topicTerms(x.subject, skip);
    return { subject, all: [...new Set([...subject, ...topicTerms(x.body, skip)])] };
  };
  const mine = terms(it);
  const docs = candidates.map((item) => ({ item, t: terms(item) }));
  /** @type {Map<string, number>} */
  const df = new Map();
  for (const { t } of docs) for (const w of t.all) df.set(w, (df.get(w) ?? 0) + 1);
  const weight = (/** @type {string} */ w) => Math.log(1 + (docs.length + 1) / (1 + (df.get(w) ?? 0)));
  const share = (/** @type {string[]} */ words, /** @type {string[]} */ inside) => {
    let hit = 0;
    let all = 0;
    for (const w of words) {
      const x = weight(w);
      all += x;
      if (inside.some((y) => same(w, y))) hit += x;
    }
    return all ? hit / all : 0;
  };
  return docs
    .map(({ item, t }) => {
      const old = share(t.subject, mine.all);
      const fresh = share(mine.subject, t.all);
      const text = mine.all.length <= t.all.length ? share(mine.all, t.all) : share(t.all, mine.all);
      return { item, old, fresh, text };
    })
    .filter((x) => (Math.max(x.old, x.fresh) >= MIN_TITLE && x.text >= MIN_TEXT) || (Math.min(x.old, x.fresh) >= SAME_TITLE && x.text >= SAME_TITLE_TEXT))
    .sort((a, b) => b.old + b.fresh + b.text - (a.old + a.fresh + a.text))
    .map((x) => x.item);
}
