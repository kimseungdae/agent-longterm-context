# Precision gate on vs off: criteria (registered 2026-12-22, before any measurement)

The precision gate (`src/recall-gate.mjs`, PR #47) is on by default in `alc auto-recall`. The hook-path numbers in the
README and CHANGELOG (v0.9.9 same day: 81.4 / 83.4%; every evidence message printed for 380 / 470) were measured
before the gate existed. PR #47 measured relevance on 53 real sessions, not LongMemEval or LoCoMo accuracy. This
check asks whether the gate drops evidence that the hook used to print, and whether that lowers accuracy.

Code: `origin/main` 49ad5e6 (PRs #47 and #48 merged). `src/` is not changed during the measurement. The only new code is
`bench/perf/gate-check.mjs`, committed with this file.

## Stage 1: no LLM

`node bench/perf/gate-check.mjs lme|locomo` runs the shipped hook command (`auto-recall --budget 8000`, no config, so
the defaults: focus ledger, 9,500-character cap) twice per question on the same bank: default (gate on) and
`ALC_RECALL_GATE=off`. LongMemEval-S: all 500 questions (470 answerable, 30 `_abs`). LoCoMo: categories 1-4 with
evidence (1,532 questions), plus category 5 for the no-answer view.

Reported: gate-removed units (telemetry `gate_removed`), questions with every evidence turn printed (off → on),
questions **lost by the gate** (every evidence turn printed with the gate off, not with it on), gained questions,
gold-answer-shown (off → on), per question type (LongMemEval) and category (LoCoMo), and for `_abs` / category 5 the
output length, sessions shown, pointer-only outputs.

Sanity check: gate off must reproduce the v0.9.9 hook number (380 / 470 every evidence printed) within ±2; otherwise
something else changed and the comparison is reported as such.

Thresholds (fixed now):

| measure | counted as a problem when |
|---|---|
| LongMemEval-S, questions lost by the gate (net of gained) | ≥ 5 (1.1% of 470) |
| same, multi-session or temporal-reasoning alone | ≥ 3 in either type |
| LongMemEval-S, gold answer no longer shown | ≥ 5 |
| LoCoMo 1-4, questions lost by the gate (net) | ≥ 16 (1% of 1,532) |
| `_abs` / category 5 | not a pass/fail; reported (less text on no-answer questions is the intended effect) |

**Paid stage trigger (from the task): LongMemEval-S questions lost by the gate (gross, not net) ≥ 5.** Below 5, no
paid run; the report stands on stage 1.

## Stage 2: paid, only if triggered

Same command as the v0.9.9 same-day comparison (bench/longmemeval/README.md, 2026-12-21):

```sh
node bench/longmemeval/run.mjs --data longmemeval_s_cleaned.json --mode auto --hook --auto-budget 8000 --guide --n 500 \
  --model claude-haiku-5-5 --judge-model claude-sonnet-5-5 --concurrency 2 --out <dir>
```

Four runs on the same day, started together: gate on r1, r2 (default environment) and gate off r1, r2
(`ALC_RECALL_GATE=off` in the environment of run.mjs, which passes it to the hook). `claude -p` with the subscription
login only; stop if `ANTHROPIC_API_KEY` or another billed key is set. Pairs: on r_i vs off r_i,
`bench/longmemeval/same-day-report.mjs` (exact McNemar).

| result | reading |
|---|---|
| gate-on mean of two runs ≥ 2.0 points below gate-off mean, **or** a pair with gate on worse at p < 0.05 | problem: the gate costs accuracy |
| difference within ±2.0 points and no pair p < 0.05 | no measurable effect (same-config run-to-run noise was 2.0 points and 24-35 changed verdicts) |
| gate-on mean ≥ 2.0 points above, or a pair with gate on better at p < 0.05 | the gate helps |
| multi-session or temporal-reasoning: gate-on mean ≥ 5 points below | noted per type (not decisive alone: 121 / 127 questions) |
| abstention (30 questions) | reported only |

README and CHANGELOG are not edited; the owner decides from the result.
