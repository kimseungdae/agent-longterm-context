// context_apply 입력 바로잡기: 뜻이 분명한데 놓은 자리나 빈 값만 어긋난 입력을 검증 전에 맞는 모양으로 바꾼다.
// MCP·CLI·Hermes 가 모두 runTool 을 거치므로 여기 한곳에서만 한다. 아래에 적은 실수만 받고, 나머지는 손대지 않아 검증이 거절한다.
// 뱅크의 상태를 봐야 아는 것(이미 확정된 항목, 인용이 사용자 말인지)은 store.apply 가 처리한다.

/** 빈 문자열을 없는 것으로 보는 선택 필드. 여기 없는 것은 빈 값의 뜻이 따로 있을 수 있어 지금처럼 거절한다:
 *  UPDATE 의 subject·body·project(내용이나 프로젝트를 비우려는 뜻), REJECT 의 id(빼면 분기 전체를 버리는 연산이 된다),
 *  bank(비어 있는 변수를 넘긴 것이면 다른 뱅크에 쓰게 된다). @type {Record<string, string[]>} */
const BLANK_OK = {
  ADD: ['holds_for', 'project', 'branch', 'ref', 'reason', 'events'],
  UPDATE: ['holds_for', 'kind', 'branch', 'ref', 'reason', 'events'],
  CONFIRM: ['reason', 'events'],
  REJECT: ['branch', 'events'],
  LINK: ['note', 'reason', 'events'],
  BRANCH: ['reason', 'events'],
  MERGE: ['reason', 'events'],
};
/** 맨 위에 잘못 적은 필드 → 넣어 줄 연산. REJECT 와 MERGE 에는 넣지 않는다: REJECT 의 branch 는 분기 전체를 버린다는 뜻이다. @type {Record<string, string[]>} */
const MISPLACED = {
  holds_for: ['ADD', 'UPDATE'],
  branch: ['ADD', 'UPDATE'],
  project: ['ADD', 'UPDATE'],
  reason: ['ADD', 'UPDATE', 'CONFIRM', 'LINK', 'BRANCH'],
  events: ['ADD', 'UPDATE', 'CONFIRM', 'LINK', 'BRANCH'],
};
/** 이것만 있는 UPDATE(certainty: confirmed)는 CONFIRM 과 같은 뜻이다 */
const CONFIRM_ONLY = new Set(['op', 'id', 'certainty', 'reason', 'events', 'event']);

const isObject = (/** @type {unknown} */ v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isEmptyList = (/** @type {unknown} */ v) => Array.isArray(v) && v.length === 0;
const eventKey = (/** @type {any} */ e) => JSON.stringify(Object.entries(e).sort(([a], [b]) => (a < b ? -1 : 1)));

/** session 이 빈 문자열이면 뺀 event @param {any} e */
function cleanEvent(e) {
  if (!isObject(e) || e.session !== '') return e;
  const { session: _blank, ...rest } = e;
  return rest;
}

/** ADD·UPDATE 의 holds_for 값: 다른 요청에서도 유효함, 이번 요청에만 해당함. 없으면 저장한다(예전 클라이언트) */
export const HOLDS_FOR = ['other_requests', 'this_request_only'];

/**
 * 모델이 이번 요청에만 해당한다고 고른 ADD·UPDATE 와, 그 항목을 "$ref" 로 가리키는 뒤 연산을 뺀다. 저장소는 holds_for 를 모른다.
 * @param {any[]} ops @param {number[]|null} quotedBy
 * @returns {{ops: any[], at: number[], left: {index: number, op: string}[], quotedBy: number[]|null}} at: 남은 연산의 원래 번호
 */
export function leaveOutThisRequest(ops, quotedBy) {
  const gone = new Set();
  /** @type {{index: number, op: string}[]} */
  const left = [];
  /** @type {any[]} */
  const kept = [];
  /** @type {number[]} */
  const at = [];
  ops.forEach((op, index) => {
    const { holds_for: holds, ...rest } = op;
    if (holds === HOLDS_FOR[1] || [op.id, op.from, op.to].some((v) => gone.has(v))) {
      if (op.ref !== undefined) gone.add(`$${op.ref}`);
      left.push({ index, op: op.op });
      return;
    }
    if (op.ref !== undefined) gone.delete(`$${op.ref}`);
    kept.push(rest);
    at.push(index);
  });
  return { ops: kept, at, left, quotedBy: quotedBy && quotedBy.flatMap((i) => (at.includes(i) ? [at.indexOf(i)] : [])) };
}

/**
 * @param {any} args
 * @returns {{input: any, hints: {quotedBy: number[]|null, notes: string[]}}}
 *   quotedBy: event 를 연산 안에 적은 연산의 번호(그 연산만 출처로 쓴다). null 이면 평소처럼 events 가 없는 연산이 쓴다.
 *   notes: 무엇을 어떻게 받았는지(결과 글에 붙인다)
 */
export function prepareApplyInput(args) {
  /** @type {string[]} */
  const notes = [];
  const asIs = { input: args, hints: { quotedBy: null, notes } };
  if (!isObject(args) || !Array.isArray(args.ops) || !args.ops.every(isObject)) return asIs;
  const top = { ...args };
  const ops = args.ops.map((/** @type {any} */ op) => ({ ...op }));

  // 빈 값
  if (top.event !== undefined) {
    top.event = cleanEvent(top.event);
    if (top.event !== args.event) notes.push('빈 event.session 은 없는 것으로 봄');
  }
  for (const f of Object.keys(MISPLACED)) if (top[f] === '' || (f === 'events' && isEmptyList(top[f]))) { delete top[f]; notes.push(`맨 위의 빈 ${f} 는 없는 것으로 봄`); }
  ops.forEach((op, i) => {
    if (isObject(op.event)) op.event = cleanEvent(op.event);
    for (const f of Object.hasOwn(BLANK_OK, op.op) ? BLANK_OK[op.op] : []) {
      if (op[f] !== '' && !(f === 'events' && isEmptyList(op[f]))) continue;
      const list = op[f] !== '';
      delete op[f];
      // 빈 목록은 쓸 event 가 있을 때만 결과가 달라진다
      if (!list || args.event !== undefined || op.event !== undefined || top.events !== undefined) notes.push(`ops[${i}] 의 빈 ${f} 는 없는 것으로 봄`);
    }
    if (op.op === 'UPDATE' && op.certainty === 'confirmed' && op.holds_for !== HOLDS_FOR[1] && Object.keys(op).every((k) => k === 'holds_for' || CONFIRM_ONLY.has(k))) {
      op.op = 'CONFIRM';
      delete op.holds_for;
      delete op.certainty;
      notes.push(`ops[${i}] 은 바꿀 내용이 없는 UPDATE 라 CONFIRM 으로 처리함`);
    }
  });

  // 맨 위에 적은 연산 필드. 넣을 연산이 없으면 그대로 두어 검증이 거절하게 한다(값을 말없이 버리지 않는다).
  // 받을 수 있는 연산이 모두 같은 값을 이미 가지면 되풀이해 적은 것이므로 뺀다.
  for (const [f, allowed] of Object.entries(MISPLACED)) {
    if (top[f] === undefined) continue;
    // 분기 안의 일로 적은 호출에서 REJECT 는 main 의 항목을 기각할 수 있다: 섞여 있으면 branch 를 받지 않는다
    if (f === 'branch' && ops.some((op) => op.op === 'REJECT' || op.op === 'MERGE')) continue;
    const to = ops.flatMap((op, i) => (allowed.includes(op.op) && op[f] === undefined ? [i] : []));
    if (!to.length) {
      const own = ops.filter((op) => allowed.includes(op.op)).map((op) => JSON.stringify(op[f]));
      if (own.length && own.every((v) => v === JSON.stringify(top[f]))) {
        delete top[f];
        notes.push(`맨 위의 ${f} 는 연산에 이미 있는 값이라 뺌`);
      }
      continue;
    }
    for (const i of to) ops[i][f] = top[f];
    delete top[f];
    notes.push(`맨 위의 ${f} 를 ${to.map((i) => `ops[${i}]`).join(', ')} 에 적용함`);
  }

  // 연산 안에 적은 event: 맨 위에 event 가 없고 인용이 한 종류일 때만 받는다
  const quotedBy = ops.flatMap((op, i) => (isObject(op.event) ? [i] : []));
  const lift = quotedBy.length > 0 && args.event === undefined && ops.every((op) => op.event === undefined || isObject(op.event)) && new Set(quotedBy.map((i) => eventKey(ops[i].event))).size === 1;
  if (lift) {
    top.event = ops[quotedBy[0]].event;
    for (const i of quotedBy) delete ops[i].event;
    notes.push(`${quotedBy.map((i) => `ops[${i}]`).join(', ')} 안의 event 를 그 연산의 출처로 씀`);
  }
  return { input: { ...top, ops }, hints: { quotedBy: lift ? quotedBy : null, notes } };
}
