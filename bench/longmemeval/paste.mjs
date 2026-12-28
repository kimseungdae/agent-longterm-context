// 긴 질문 묶음에 쓰는 붙여 넣는 글. 질문의 뱅크와 관계없는 내용을 씨앗 값으로 만든다(같은 씨앗이면 같은 글).
// set 'dev' 와 'confirm' 은 형식과 낱말이 서로 다르다. 방법을 고를 때 본 글로 확인하지 않기 위해서다.

export const KINDS = ['log', 'stack', 'config', 'doc', 'code'];

/** 씨앗 값 → 0 이상 1 미만의 수를 내는 함수(mulberry32) @param {string} seed */
export function random(seed) {
  let a = 2166136261;
  for (const ch of seed) a = Math.imul(a ^ /** @type {number} */ (ch.codePointAt(0)), 16777619);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const WORDS = {
  dev: {
    noun: 'gateway scheduler indexer mailer billing catalog session metrics uploader resizer notifier archiver connection worker payload snapshot handle cursor segment checkpoint listener buffer socket partition'.split(' '),
    verb: 'started retrying finished dropped accepted queued rejected flushed rotated closed opened expired'.split(' '),
    error: ['TimeoutError', 'ConnectionResetError', 'ValidationError', 'QuotaExceededError', 'StaleHandleError'],
    subject: ['The warehouse team', 'Each forklift operator', 'The night shift', 'A certified inspector', 'The loading dock', 'Every pallet', 'The inventory clerk', 'The safety officer', 'Our carrier', 'The packing line'],
    action: ['records the seal number', 'checks the tire pressure', 'updates the stock ledger', 'closes the bay doors', 'reports damaged cartons', 'signs the handover sheet', 'measures the aisle width', 'replaces worn labels', 'counts returned crates', 'weighs mixed shipments'],
    when: ['before the first truck arrives', 'at the end of every quarter', 'when the scanner battery is low', 'after the fire drill', 'during the annual audit', 'if the conveyor stops', 'once the supervisor agrees', 'while the ramp is raised'],
    ask: ['Who signs the form when the supervisor is away?', 'What happens if a pallet has no label?'],
  },
  confirm: {
    noun: 'ledger broker replica shard throttle webhook tenant router crawler renderer sampler dispatcher lease quorum manifest envelope batch token stream bucket digest topology beacon fragment'.split(' '),
    verb: 'elected resumed skipped merged acknowledged throttled evicted promoted replayed detached compacted paused'.split(' '),
    error: ['LeaseExpiredException', 'ChecksumMismatchException', 'IllegalStateException', 'BrokenPipeException', 'NoQuorumException'],
    subject: ['The lighthouse keeper', 'The harbor pilot', 'Every buoy', 'The tide gauge', 'A visiting surveyor', 'The dredging crew', 'The signal station', 'Each mooring line', 'The coastal radio desk', 'The breakwater'],
    action: ['logs the fog horn hours', 'inspects the anchor chain', 'transmits the swell height', 'repaints the channel marks', 'verifies the chart datum', 'lowers the storm cone', 'calibrates the lamp lens', 'reviews the silt depth', 'files the berth plan', 'tests the backup generator'],
    when: ['at slack water', 'whenever visibility drops', 'before the spring tide', 'after the ferry season', 'under the harbor bylaws', 'if the barometer falls', 'as soon as the vessel departs', 'unless the pilot boat is away'],
    ask: ['Which channel is used when the main radio fails?', 'How often must the lamp be cleaned?'],
  },
};

/** @param {string} kind @param {'dev'|'confirm'} set @param {() => number} rnd @param {number} style */
function lineMaker(kind, set, rnd, style) {
  const w = WORDS[set];
  const pick = (/** @type {any[]} */ a) => a[Math.floor(rnd() * a.length)];
  const int = (/** @type {number} */ n) => Math.floor(rnd() * n);
  const two = (/** @type {number} */ n) => String(n).padStart(2, '0');
  const cap = (/** @type {string} */ s) => s[0].toUpperCase() + s.slice(1);
  const hex = (/** @type {number} */ n) => Array.from({ length: n }, () => int(16).toString(16)).join('');
  const clock = (/** @type {number} */ i) => `${two(3 + Math.floor(i / 3600))}:${two(Math.floor(i / 60) % 60)}:${two(i % 60)}`;
  const name = () => `${pick(w.noun)}${cap(pick(w.noun))}`;
  const makers = {
    log: set === 'dev'
      ? [
        (i) => `2026-11-20T${clock(i * 7)}Z ${pick(w.noun)} ${pick(w.verb)} ${pick(w.noun)} code${100 + i}`,
        (i) => `2026-11-20 ${clock(i * 7)},${100 + int(899)} ${pick(['INFO', 'WARN', 'ERROR'])} [${pick(w.noun)}-${int(9)}] ${pick(w.noun)} ${pick(w.verb)} after ${int(900)} ms${int(6) ? '' : `: ${pick(w.error)}`}`,
        (i) => `Nov 20 ${clock(i * 7)} host-${int(40)} ${pick(w.noun)}[${1000 + int(9000)}]: ${pick(w.noun)} ${pick(w.verb)}, ${pick(w.noun)} ${pick(w.verb)}`,
      ]
      : [
        (i) => `{"time":"2026-12-02T${clock(i * 11)}.${100 + int(899)}Z","level":"${pick(['info', 'warn', 'error'])}","component":"${pick(w.noun)}","msg":"${pick(w.noun)} ${pick(w.verb)}","trace":"${hex(16)}"}`,
        (i) => `10.0.${int(255)}.${int(255)} - - [02/Dec/2026:${clock(i * 11)} +0000] "${pick(['GET', 'POST', 'PUT'])} /${pick(w.noun)}/${int(99999)} HTTP/1.1" ${pick([200, 201, 304, 404, 500])} ${int(90000)}`,
        (i) => `[${clock(i * 11)}] ${pick(w.noun)}: ${pick(w.noun)} ${pick(w.verb)} for ${pick(w.noun)} ${hex(8)}${int(6) ? '' : ` (${pick(w.error)})`}`,
      ],
    stack: set === 'dev'
      ? [
        (i) => (i % 25 === 0 ? `${pick(w.error)}: ${pick(w.noun)} ${pick(w.verb)} while the ${pick(w.noun)} was ${pick(w.verb)}` : `    at ${name()} (/srv/app/src/${pick(w.noun)}/${name()}.js:${1 + int(900)}:${1 + int(60)})`),
        (i) => (i % 24 === 0 ? 'Traceback (most recent call last):' : i % 24 === 23 ? `${pick(w.error)}: ${pick(w.noun)} ${pick(w.verb)}` : i % 2 ? `  File "/srv/app/${pick(w.noun)}/${pick(w.noun)}_${pick(w.noun)}.py", line ${1 + int(900)}, in ${pick(w.noun)}_${pick(w.noun)}` : `    ${pick(w.noun)} = self.${pick(w.noun)}_${pick(w.noun)}(${pick(w.noun)})`),
      ]
      : [
        (i) => (i % 25 === 0 ? `${i ? 'Caused by: ' : ''}org.sample.${pick(w.noun)}.${pick(w.error)}: ${pick(w.noun)} was ${pick(w.verb)}` : `\tat org.sample.${pick(w.noun)}.${cap(name())}.${name()}(${cap(name())}.java:${1 + int(900)})`),
        (i) => (i % 30 === 0 ? `goroutine ${1 + int(400)} [running]:` : i % 2 ? `main.(*${cap(name())}).${cap(pick(w.verb))}(0x${hex(10)}, 0x${hex(4)})` : `\t/build/internal/${pick(w.noun)}/${pick(w.noun)}.go:${1 + int(900)} +0x${hex(3)}`),
      ],
    config: set === 'dev'
      ? [
        (i) => `  "${pick(w.noun)}-${i}-${pick(['enabled', 'limit', 'path'])}": ${pick(['true', 'false', int(500), `"${pick(w.noun)}"`])},`,
        (i) => `${pick(w.noun).toUpperCase()}_${pick(w.noun).toUpperCase()}_${i}=${pick(['on', 'off', int(500), pick(w.noun)])}`,
      ]
      : [
        (i) => (i % 6 === 0 ? `${pick(w.noun)}_${i}:` : `  ${pick(w.noun)}_${pick(['timeout', 'replicas', 'mode', 'endpoint'])}: ${pick([int(500), 'strict', `${pick(w.noun)}.internal:${1000 + int(9000)}`])}`),
        (i) => (i % 8 === 0 ? `\n[${pick(w.noun)}.${pick(w.noun)}${i}]` : `${pick(w.noun)}-${pick(w.noun)} = ${pick([int(500), 'true', `"${pick(w.noun)}/${pick(w.noun)}"`])}`),
      ],
    doc: [
      (i) => `${pick(w.subject)} ${pick(w.action)} ${pick(w.when)}.${int(3) ? '' : ` ${pick(w.subject)} ${pick(w.action)} ${pick(w.when)}.`}${i % 9 === 8 ? ` ${pick(w.ask)}` : ''}${i % 4 === 3 ? '\n' : ''}`,
      (i) => (i % 7 === 0 ? `${i ? '\n' : ''}## ${cap(pick(w.action))}` : i % 7 < 4 ? `${pick(w.subject)} ${pick(w.action)} ${pick(w.when)}.` : `- ${cap(pick(w.action))} ${pick(w.when)}`),
    ],
    code: set === 'dev'
      ? [
        (i) => [`export function ${name()}${i}(${pick(w.noun)}, ${pick(w.noun)}) {`, `  const ${pick(w.noun)} = ${name()}(${pick(w.noun)}.${pick(w.noun)}, ${int(90)});`, `  if (!${pick(w.noun)}) throw new Error('${pick(w.noun)} ${pick(w.verb)}');`, `  return ${pick(w.noun)}.map((x) => x.${pick(w.noun)});`, '}\n'][i % 5],
        (i) => [`def ${pick(w.noun)}_${pick(w.noun)}_${i}(${pick(w.noun)}, ${pick(w.noun)}=None):`, `    # ${pick(w.noun)} ${pick(w.verb)} before the ${pick(w.noun)}`, `    if not ${pick(w.noun)}:`, `        raise ValueError("${pick(w.noun)} ${pick(w.verb)}")`, `    return self.${pick(w.noun)}[${int(90)}]\n`][i % 5],
      ]
      : [
        (i) => [`func (s *${cap(name())}) ${cap(pick(w.verb))}${i}(ctx context.Context, id string) error {`, `\t${pick(w.noun)}, err := s.${pick(w.noun)}.${cap(pick(w.verb))}(ctx, id)`, '\tif err != nil {', `\t\treturn fmt.Errorf("${pick(w.noun)} ${pick(w.verb)}: %w", err)`, '\t}\n\treturn nil\n}\n'][i % 5],
        (i) => [`SELECT ${pick(w.noun)}_id, count(*) AS total_${i}`, `FROM ${pick(w.noun)}_${pick(w.noun)} t`, `JOIN ${pick(w.noun)} b ON b.id = t.${pick(w.noun)}_id`, `WHERE t.state = '${pick(w.verb)}' AND t.size > ${int(900)}`, `GROUP BY ${pick(w.noun)}_id;\n`][i % 5],
      ],
  };
  const list = /** @type {Record<string, ((i: number) => string)[]>} */ (makers)[kind];
  return list[style % list.length];
}

/** 약 chars 자의 붙여 넣는 글 @param {{kind: string, set: 'dev'|'confirm', chars: number, seed: string}} o */
export function makePaste({ kind, set, chars, seed }) {
  const rnd = random(`${set}|${kind}|${seed}`);
  const line = lineMaker(kind, set, rnd, Math.floor(rnd() * 6));
  const out = [];
  let n = 0;
  for (let i = 0; n < chars; i++) {
    const l = line(i);
    out.push(l);
    n += l.length + 1;
  }
  return out.join('\n').trimEnd();
}

/**
 * 질문과 붙여 넣은 글을 잇는다. 셋 중 하나는 빈 줄 없이 바로 잇고, 코드·설정·추적의 셋 중 하나는 ``` 로 감싼다.
 * @param {{question: string, kind: string, where: 'front'|'back', set: 'dev'|'confirm', chars: number, seed: string}} o
 */
export function longPrompt({ question, kind, where, set, chars, seed }) {
  const rnd = random(`join|${set}|${kind}|${where}|${seed}`);
  let paste = makePaste({ kind, set, chars, seed });
  if (kind !== 'doc' && kind !== 'log' && rnd() < 1 / 3) paste = `\`\`\`\n${paste}\n\`\`\``;
  const sep = rnd() < 1 / 3 ? '\n' : '\n\n';
  return where === 'front' ? `${question}${sep}${paste}` : `${paste}${sep}${question}`;
}
