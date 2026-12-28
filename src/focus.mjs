// 긴 글을 붙여 넣은 질문에서 검색에 쓸 글을 고른다.
//
// 검색은 낱말 32개까지만 쓴다(store.mjs MAX_SEARCH_TERMS). 앞에서부터 32개를 쓰면 질문이 로그 뒤에 있을 때 질문의 낱말이
// 모두 빠지고, 질문이 앞에 있어도 로그의 낱말이 섞여 순위가 흐려진다. 그래서 낱말이 상한을 넘을 때만 다음 순서로 고른다.
//   1. 사용자가 직접 쓴 것으로 보이는 글. 붙여 넣은 글은 질문의 앞이나 뒤에 덩어리로 오므로 질문은 글의 양 끝에 있다.
//   2. 붙여 넣은 글의 이름(오류·함수·설정 이름, 커밋 번호) 중 뱅크에 드물게 있는 것. 과거의 같은 일을 찾는 단서가 된다.
//      뱅크에 없는 이름은 아무것도 찾지 못하고, 곳곳에 있는 이름은 아무 기록이나 찾으므로 넣지 않는다.
//      질문의 낱말보다 많아지지 않게 한다(질문이 아주 짧으면 FILL_TERMS 개까지).
//   3. 1과 2가 MIN_TERMS 개보다 적을 때만("이 에러 왜 나?") 붙여 넣은 글의 보통 낱말 몇 개.
// 붙여 넣은 글의 보통 낱말을 남는 자리에 다 채우지 않는 이유: 어느 기록에나 있는 말이라 질문과 관계없는 기록의 순위를 올린다
// (bench/perf/results/long-prompt/README.md).
// 낱말이 상한 이하인 질문은 받은 글을 그대로 돌려준다.

import { passageLiterals } from './passages.mjs';
import { passageTerms, rankTerms } from './search.mjs';

/** 이보다 적게 골랐으면 붙여 넣은 글의 보통 낱말로 채운다 */
const MIN_TERMS = 3;
/** 붙여 넣은 글에서 언제나 넣을 수 있는 낱말 수 */
const FILL_TERMS = 8;
/** 직접 쓴 것으로 보이는 글이 이 글자 수 이하면 모두 쓴다. 넘으면 문서를 붙여 넣은 것일 수 있어 질문이 있는 줄(없으면 첫 줄과 끝 줄)만 쓴다 */
const OWN_CHARS = 800;
/** 글의 양 끝에서 몇 문장까지 질문을 찾는가. 가운데의 물음표는 붙여 넣은 문서의 것일 때가 많다 */
const EDGE_SENTENCES = 3;
/** 뱅크에 있는지 찾아보는 낱말 수의 상한(훅의 시간을 묶는다) */
const MAX_LOOKUPS = 200;

const QUESTION = /[?？]["'”’)]*\s*$/;
const FENCE = /^\s*(?:```|~~~)/;
const ERROR = /error|exception|fail|fatal|panic|denied|refused|오류|에러|실패|예외/i;
// 아래의 판단은 모두 글의 길이에 비례하는 시간에 끝나야 한다. 붙여 넣은 글에는 띄어쓰기 없는 수만 자의 줄도 있으므로,
// 되돌아가며 나누는 자리를 바꿔 보는 정규식(이웃한 두 반복이 같은 글자를 받는 것)을 쓰지 않는다.
const OPEN = /^[\p{Ps}\p{Pi}"'*_#-]*/u;
const CLOSE = /^[\p{Pe}\p{Pf}"'.,!?:…*]*$/u;
const LETTERS = /^\p{L}[\p{L}\p{M}'’]*/u;
/** 글자와 숫자. 한글에는 글자가 아닌 기호(㈜)도 있어 하나까지 받는다 */
const LETTERS_DIGITS = /^[\p{L}\p{N}]*(?:(?![\p{L}\p{N}])\p{Script=Hangul})?[\p{L}\p{N}]*/u;
/** 글자로만 된 낱말(앞뒤 문장부호 허용). 한글이 든 낱말은 숫자나 영어가 섞여도("3번", "S3버킷") 사람이 쓴 말이다 @param {string} word */
function plain(word) {
  const body = word.slice(/** @type {RegExpExecArray} */ (OPEN.exec(word))[0].length);
  const letters = LETTERS.exec(body)?.[0];
  if (letters && CLOSE.test(body.slice(letters.length))) return true;
  const mixed = /** @type {RegExpExecArray} */ (LETTERS_DIGITS.exec(body))[0];
  return /\p{Script=Hangul}/u.test(mixed) && CLOSE.test(body.slice(mixed.length));
}
/** 수. 글에도 기계의 출력에도 나오므로 어느 쪽으로도 세지 않는다 */
const NUMBER = /^\p{Sc}?\d+(?:[.,:/-]\d+)?[%\p{L}]*[.,!?]*$/u;
const KEY = /^\s*(?:- )?["']?[A-Za-z_][\w.-]*["']?\s*[:=]/;
/** 이름과 값(낱말 3개까지)만 있는 짧은 줄(설정) @param {string} line */
function keyValue(line) {
  const key = KEY.exec(line)?.[0];
  return key !== undefined && line.slice(key.length).trim().split(/\s+/).length <= 3;
}
/** 대소문자가 섞인 이름 바로 뒤에 쌍점이 오는 줄(프로그램이 낸 오류 문구: "TimeoutError: ...") @param {string} line */
function nameColon(line) {
  const name = /^\s*([\w.$]*):\s/.exec(line)?.[1];
  return name !== undefined && /[a-z][A-Z]/.test(/** @type {string} */ (name.split(/[.$]/).at(-1)));
}

/** 사람이 쓴 문장이 아니라 프로그램이 만들었거나 프로그램에 넣는 줄로 보이는가. 특정 로그 형식이 아니라 글자의 구성만 본다 @param {string} line */
function machineLine(line) {
  // 직접 치는 글은 목록이 아니면 들여 쓰지 않는다
  if (/^(?: {2,}|\t)(?![-*•\d])/.test(line)) return true;
  const words = line.trim().split(/\s+/).filter((w) => !NUMBER.test(w));
  if (words.length === 0) return true;
  const odd = words.filter((w) => !plain(w)).length;
  if (QUESTION.test(line) && odd * 2 <= words.length) return false;
  if (keyValue(line) || nameColon(line)) return true;
  const chars = line.replace(/\s/g, '').length;
  const marks = words.filter((w) => !/\p{Script=Hangul}/u.test(w)).join('').match(/[\d\p{S}/\\()[\]{}:;@#&*_%]/gu) ?? [];
  if (chars >= 20 && marks.length > chars / 4) return true;
  return odd * 2 > words.length;
}

/** 글을 직접 쓴 문장과 붙여 넣은 줄로 나눈다 @param {string} text */
export function splitPaste(text) {
  const lines = text.split(/\r?\n/);
  let fenced = false;
  /** 줄마다 '' 빈 줄, 'own' 직접 쓴 글, 'paste' 붙여 넣은 글 */
  const kind = lines.map((l) => {
    if (FENCE.test(l)) {
      fenced = !fenced;
      return 'paste';
    }
    // 글자도 숫자도 없는 줄(빈 줄, ---, <<<)은 덩어리를 나누는 줄이다
    if (!/[\p{L}\p{N}]/u.test(l)) return '';
    return fenced || /^\s*[>|]/.test(l) || machineLine(l) ? 'paste' : 'own';
  });
  // 위아래 줄이 모두 붙여 넣은 글이면 그 사이의 줄도 같은 덩어리다(코드 주석, 로그 사이의 문구)
  const part = kind.map((k, i) => (k === 'own' && kind[i - 1] === 'paste' && kind[i + 1] === 'paste' && !QUESTION.test(lines[i]) ? 'paste' : k));
  return {
    own: lines.flatMap((l, line) => (part[line] === 'own' ? l.split(/(?<=[.!?。？！…])\s+/).filter((s) => s.trim() !== '').map((s) => ({ text: s, line })) : [])),
    paste: lines.filter((_, i) => part[i] === 'paste'),
  };
}

/** 이름으로 보이는 낱말: 대소문자가 섞였거나, 이음 기호·숫자가 들었거나, 대문자로만 된 것 @param {string} line */
function names(line) {
  // 이어진 덩어리마다 첫 글자(또는 밑줄)부터 마지막 글자나 숫자까지
  const ids = (line.match(/[\w.-]+/g) ?? []).map((run) => {
    let end = run.length;
    while (end > 0 && /[_.-]/.test(run[end - 1])) end--;
    const from = run.search(/[A-Za-z_]/);
    return from < 0 ? '' : run.slice(from, end);
  }).filter((w) => w.length > 1).filter((w) => /[a-z][A-Z]|[A-Za-z][_.-][A-Za-z]|[A-Za-z]-?\d/.test(w) || /^[A-Z]{4,}$/.test(w));
  // 시각은 정확히 같은 값이 과거의 기억에 있을 일이 드물어 뺀다
  return [...passageLiterals(line).filter((v) => !/^\d{4}-/.test(v)), ...ids];
}

/**
 * 검색에 쓸 글. 낱말이 max 개 이하면 query 그대로다.
 * @param {string} query @param {{max: number, known: (word: string) => boolean, rare: (word: string) => boolean}} o known: 그 낱말이 뱅크에 있는가. rare: 있되 드문가
 * @returns {string}
 */
export function focusQuery(query, { max, known, rare }) {
  if (query.trim() === '' || (rankTerms(query).length <= max && passageTerms(query).length <= max)) return query;
  const seen = new Set();
  /** @type {string[]} */
  const out = [];
  const add = (/** @type {string} */ word, limit = max) => {
    const fresh = [...new Set([...rankTerms(word), ...passageTerms(word)])].filter((t) => !seen.has(t));
    if (fresh.length === 0 || seen.size + fresh.length > limit) return;
    for (const t of fresh) seen.add(t);
    out.push(word);
  };
  const addText = (/** @type {string} */ text) => {
    for (const w of text.split(/\s+/)) if (w !== '' && seen.size < max) add(w);
  };
  let lookups = 0;
  const addIf = (/** @type {(word: string) => boolean} */ test, /** @type {string} */ word, /** @type {number} */ limit) => {
    if (seen.size >= limit || lookups >= MAX_LOOKUPS || seen.has(word.toLowerCase())) return;
    lookups++;
    if (test(word)) add(word, limit);
  };

  const { own, paste } = splitPaste(query);
  const units = own.map((u, i) => ({ ...u, edge: Math.min(i, own.length - 1 - i) }));
  const questions = units.filter((u) => u.edge < EDGE_SENTENCES && QUESTION.test(u.text));
  const seeds = questions.length ? questions : units.filter((u) => u.edge === 0);
  const seedLines = new Set(seeds.map((u) => u.line));
  const seedSet = new Set(seeds);
  const others = units.filter((u) => !seedSet.has(u)).sort((a, b) => a.edge - b.edge || a.line - b.line);
  const short = own.reduce((n, u) => n + u.text.length, 0) <= OWN_CHARS;
  const mine = [...seeds, ...others.filter((u) => seedLines.has(u.line)), ...(short ? others.filter((u) => !seedLines.has(u.line)) : [])];
  for (const u of mine) addText(u.text);

  // 오류를 말하는 줄을 먼저 본다: 붙여 넣은 글에서 무슨 일인지 가리키는 이름은 대개 그 줄에 있다
  const errorFirst = (/** @type {string[]} */ v) => [...v.filter((l) => ERROR.test(l)), ...v.filter((l) => !ERROR.test(l))];
  const used = new Set(mine);
  const rest = errorFirst([...others.filter((u) => !used.has(u)).map((u) => u.text), ...paste]);
  const nameLimit = Math.min(max, seen.size + Math.max(seen.size, FILL_TERMS));
  for (const l of rest) for (const w of names(l)) addIf(rare, w, nameLimit);
  if (seen.size < MIN_TERMS) {
    lookups = 0;
    for (const l of rest) for (const w of l.match(/[\p{L}\p{N}]{2,}/gu) ?? []) addIf(known, w, FILL_TERMS);
  }
  // 뱅크에 있는 말이 하나도 없으면 앞의 낱말을 그대로 쓴다(검색 결과가 없다고 알려 주는 것은 검색이 한다)
  if (seen.size === 0) addText(query);
  return out.length ? out.join(' ') : query;
}
