// 긴 질문에서 검색어로 쓸 낱말 고르기 (개발 중: 방법 비교용)
import { hasHangul, passageTerms, rankTerms } from './search.mjs';
import { passageLiterals } from './passages.mjs';

const termsOf = (t) => (t.trim() === '' ? [] : [...new Set([...rankTerms(t), ...passageTerms(t)])]);
const PLAIN = /^[\p{Ps}\p{Pi}"'*_#-]*\p{L}[\p{L}\p{M}'’]*[\p{Pe}\p{Pf}"'.,!?:…*]*$/u;
const NUMBER = /^\p{Sc}?\d+(?:[.,:/-]\d+)?[%\p{L}]*[.,!?]*$/u;
const KEY_VALUE = /^\s*(?:- )?["']?[A-Za-z_][\w.-]*["']?\s*[:=]\s*(\S*)(?:\s+\S+){0,2}\s*$/;
const ERROR = /error|exception|fail|fatal|panic|traceback|denied|refused|오류|에러|실패|예외/i;

// 묻거나 부탁하는 문장: 영어는 문장의 첫 낱말, 한국어는 문장의 끝
const ASK = /^\s*(?:who|whom|whose|what|when|where|which|why|how|do|does|did|is|are|was|were|has|have|can|could|would|should|will|please|tell|show|find|explain|check|fix|remind)\b|(?:줘|줘요|주세요|줄래|줄래요|까|까요|나요|가요|지|지요|죠|냐|니|는지|은지|인지|해봐|봐봐|하자|해라|부탁해|부탁해요|부탁드립니다|바랍니다)[\s.!~…)]*$/i;

function machineLine(line) {
  const toks = line.trim().split(/\s+/);
  if (/^(?: {2,}|\t)(?![-*•\d])/.test(line)) return true;
  if (KEY_VALUE.test(line) && !/\?\s*$/.test(line)) return true;
  const counted = toks.filter((t) => !NUMBER.test(t));
  if (counted.length === 0) return true;
  const odd = counted.filter((t) => !PLAIN.test(t)).length;
  if (/[?？]["'”’)]*\s*$/.test(line) && odd * 2 <= counted.length) return false;
  const chars = line.replace(/\s/g, '');
  if (chars.length >= 20 && (line.match(/[\d\p{S}/\\()[\]{}:;@#&*_%]/gu) ?? []).length > 0.25 * chars.length) return true;
  return odd * 2 > counted.length;
}

export function split(query) {
  const lines = query.split(/\r?\n/);
  let fence = false;
  const kind = lines.map((l) => {
    if (/^\s*(```|~~~)/.test(l)) { fence = !fence; return 'm'; }
    if (l.trim() === '') return '';
    if (fence || /^\s*[>|]/.test(l)) return 'm';
    return machineLine(l) ? 'm' : 'p';
  });
  // 기계가 만든 줄에 붙어 있는 줄은 같은 덩어리로 본다. 질문과 글의 첫 줄·끝 줄은 사용자가 쓴 것일 수 있어 그대로 둔다
  const filled = lines.map((_, i) => i).filter((i) => kind[i] !== '' && !/^\s*(```|~~~)/.test(lines[i]));
  const smooth = [...kind];
  for (const step of [1, -1]) for (let i = step > 0 ? 0 : kind.length - 1; i >= 0 && i < kind.length; i += step) {
    if (smooth[i] === 'p' && smooth[i - step] === 'm' && i !== filled[0] && i !== filled.at(-1) && !/[?？]["'”’)]*\s*$/.test(lines[i])) smooth[i] = 'm';
  }
  const own = [];
  const pasted = [];
  lines.forEach((l, i) => {
    if (smooth[i] === 'p') own.push(...l.split(/(?<=[.!?。？！…])\s+/).filter((x) => x.trim()).map((text) => ({ text, line: i })));
    else if (smooth[i] === 'm') pasted.push(l);
  });
  return { own, pasted };
}

const IDENT = /[A-Za-z_][\w.-]*[A-Za-z0-9]/g;
const isIdent = (w) => /[a-z][A-Z]|[A-Za-z]_[A-Za-z]|[A-Za-z][.-][A-Za-z]|[A-Za-z]-?\d/.test(w) || (/^[A-Z]{3,}$/.test(w) && w.length >= 4);

export function focusQuery(query, { max = 32, known = () => true, df = () => 1 } = {}) {
  const all = termsOf(query);
  if (rankTerms(query).length <= max && passageTerms(query).length <= max) return { main: query, rest: '' };
  const cfg = { method: 'own', min: 3, fill: 8, ask: 1, mine: 800, noq: 1, ...JSON.parse(process.env.ALC_LP ?? '{}') };
  const seen = new Set();
  const out = [];
  const add = (tok, cap = max) => {
    const fresh = termsOf(tok).filter((t) => !seen.has(t));
    if (!fresh.length) return true;
    if (seen.size + fresh.length > cap) return false;
    for (const t of fresh) seen.add(t);
    out.push(tok);
    return true;
  };
  const words = query.split(/\s+/).filter(Boolean);
  if (cfg.method === 'half') {
    for (const w of words) if (!add(w, max / 2)) break;
    const back = [...words].reverse();
    for (const w of back) if (!add(w)) break;
    return { main: out.join(' '), rest: '' };
  }
  if (cfg.method === 'rare') {
    for (const [w] of all.map((w) => [w, df(w)]).filter(([, n]) => n > 0).sort((a, b) => a[1] - b[1])) if (!add(w)) break;
    return { main: out.length ? out.join(' ') : words.slice(0, max).join(' '), rest: '' };
  }
  const { own, pasted } = split(query);
  const n = own.length;
  const units = own.map((u, i) => ({ ...u, d: Math.min(i, n - 1 - i) })).map((u) => ({ ...u, q: u.d < 3 && (/[?？]["'”’)]*\s*$/.test(u.text) || (cfg.ask && ASK.test(u.text))) }));
  const qs = units.filter((u) => u.q);
  const ends = units.filter((u) => u.d === 0);
  const seeds = qs.length ? (cfg.ends ? [...qs, ...ends.filter((u) => !u.q)] : qs) : ends;
  const lines = new Set(seeds.map((u) => u.line));
  const size = own.reduce((k, u) => k + u.text.length, 0);
  const near = (a, b) => a.d - b.d || a.line - b.line;
  const others = units.filter((u) => !seeds.includes(u));
  const core = [...seeds, ...others.filter((u) => lines.has(u.line)).sort(near), ...((size <= cfg.mine || (!qs.length && cfg.noq)) ? others.filter((u) => !lines.has(u.line)).sort(near) : [])];
  for (const u of core) for (const w of u.text.split(/\s+/)) add(w);
  let checked = 0;
  for (const l of [...pasted, ...units.filter((u) => !core.includes(u)).map((u) => u.text)].sort((a, b) => Number(ERROR.test(b)) - Number(ERROR.test(a)))) {
    for (const w of [...passageLiterals(l).filter((x) => !/^\d{4}-/.test(x)), ...(l.match(IDENT) ?? []).filter(isIdent)]) {
      if (seen.size >= max || checked >= 200) break;
      if (seen.has(w.toLowerCase())) continue;
      checked++;
      if (known(w)) add(w);
    }
  }
  if (seen.size < cfg.min || (cfg.errmin && seen.size < cfg.errmin)) {
    const errOnly = seen.size >= cfg.min;
    const left = [...units.filter((x) => !core.includes(x)).sort(near).map((u) => u.text), ...pasted].sort((a, b) => Number(ERROR.test(b)) - Number(ERROR.test(a)));
    let looked = 0;
    for (const l of left) if (!errOnly || ERROR.test(l)) for (const w of l.match(/[\p{L}\p{N}]{2,}/gu) ?? []) if (seen.size < cfg.fill && !seen.has(w.toLowerCase()) && looked++ < 200 && known(w)) add(w);
  }
  if (seen.size === 0) for (const w of words) add(w);
  return { main: out.join(' '), rest: '' };
}
