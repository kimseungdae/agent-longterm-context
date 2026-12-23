// What run.mjs and loading-report.mjs share: the 76 situations, one accepted way for each, and the check of a record.
import { REFERENCE as REFERENCE_1 } from './reference.mjs';
import { SCENARIOS as FIRST } from './scenarios.mjs';
import { REFERENCE_2, SCENARIOS_2 } from './scenarios-2.mjs';

export const SCENARIOS = [...FIRST, ...SCENARIOS_2];
/** @type {Record<string, any[]>} */
export const REFERENCE = { ...REFERENCE_1, ...REFERENCE_2 };
export const STATE_TOOLS = ['context_state', 'context_apply', 'context_log', 'context_history', 'context_probe', 'context_diff'];
export const ALL_TOOLS = [...STATE_TOOLS, 'context_recall', 'context_read'];

/** @param {any} rec {id, seeded, calls, after} */
export function passed(rec) {
  const s = SCENARIOS.find((x) => x.id === rec.id);
  const r = { ...rec.after, calls: rec.calls, fresh: rec.after.items.slice(rec.seeded), ok: (/** @type {string} */ n) => rec.calls.filter((/** @type {any} */ c) => c.name === n && !c.error) };
  return Boolean(s.check(r));
}

/** exact two-sided McNemar */
export function mcnemar(/** @type {number} */ b, /** @type {number} */ c) {
  const n = b + c;
  let p = 0;
  let k = 1;
  for (let i = 0; i <= Math.min(b, c); i++) { p += k; k = (k * (n - i)) / (i + 1); }
  return Math.min(1, (2 * p) / 2 ** n);
}
