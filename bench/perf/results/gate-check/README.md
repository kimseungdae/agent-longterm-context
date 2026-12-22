# Precision gate on vs off on the hook path (2026-12-22)

**Outcome: the gate removed evidence on 1 of 470 answerable LongMemEval-S questions and 4 of 1,532 LoCoMo questions
(every evidence turn printed with the gate off, not with it on). Every pre-registered threshold was met, and the paid
stage was not triggered (1 < 5), so no accuracy run was made.** Criteria: [criteria.md](criteria.md), committed before
the measurement (b542617).

Code: `origin/main` 49ad5e6 (PRs #47, #48), `src/` unchanged. Node 24.24.0, Windows 11. No LLM.
`bench/perf/gate-check.mjs` runs the shipped hook command (`auto-recall --budget 8000`, built-in defaults: focus
ledger, 9,500-character cap, first prompt of a session) twice per question on the same bank: default (gate on) and
`ALC_RECALL_GATE=off`. Removed units are the hook's telemetry `gate_removed`.

```sh
node bench/perf/gate-check.mjs lme --data longmemeval_s_cleaned.json --out lme-s500.jsonl --jobs 4
node bench/perf/gate-check.mjs locomo --data locomo10.json --out locomo.jsonl --jobs 4
node bench/perf/gate-check.mjs summary --lme lme-s500.jsonl --locomo locomo.jsonl
```

Sanity check: with the gate off the numbers match the v0.9.9 hook exactly (LongMemEval-S 380 / 470 every evidence
printed; LoCoMo 1-4 72.8%, as `hook-parts-v0.9.9/locomo-all.json`).

## Against the criteria

| measure | threshold | result | |
|---|---|---|---|
| LongMemEval-S, questions lost by the gate (net) | ≥ 5 is a problem | 1 (gross 1, gained 0) | pass |
| same, multi-session / temporal-reasoning | ≥ 3 in either | 0 / 0 | pass |
| LongMemEval-S, gold answer no longer shown | ≥ 5 | 0 | pass |
| LoCoMo 1-4, questions lost by the gate (net) | ≥ 16 | 4 | pass |
| paid stage trigger: LongMemEval-S lost (gross) | ≥ 5 | 1 | not triggered |

## LongMemEval-S (470 answerable, 30 `_abs`)

| type | n | every evidence turn printed, off → on | lost | gained | any evidence printed, off → on | gold shown, off → on | removed units: mean / questions with ≥ 1 |
|---|---:|---:|---:|---:|---:|---:|---:|
| knowledge-update | 72 | 67 → 66 | 1 | 0 | 72 → 72 | 33 → 33 | 0.29 / 10 |
| multi-session | 121 | 74 → 74 | 0 | 0 | 116 → 116 | 5 → 5 | 0.02 / 2 |
| single-session-assistant | 56 | 56 → 56 | 0 | 0 | 56 → 56 | 31 → 31 | 0.02 / 1 |
| single-session-preference | 30 | 21 → 21 | 0 | 0 | 21 → 21 | 0 → 0 | 0.13 / 3 |
| single-session-user | 64 | 62 → 62 | 0 | 0 | 62 → 62 | 43 → 43 | 0.16 / 7 |
| temporal-reasoning | 127 | 100 → 100 | 0 | 0 | 117 → 117 | 21 → 21 | 0.09 / 7 |
| **all** | 470 | **380 → 379** | 1 | 0 | 444 → 444 | 133 → 133 | 0.10 / 30 |

On LongMemEval the gate rarely acts: 440 of 470 outputs are byte-for-byte the same length, no output is pointer-only,
median length 8,842 → 8,829 characters. "Gold shown" counts only gold answers found verbatim in the evidence turn.

`_abs` (30 questions without an answer): mean 8,875 → 8,725 characters, sessions shown 5.7 → 5.4, 4 questions with a
removed unit (0.30 units per question), no pointer-only output. The gate does not make the hook say less on these
questions in any noticeable way.

## LoCoMo (1,532 questions in categories 1-4, 446 in category 5)

| category | n | every evidence turn present, off → on | lost | gained | mean fraction present, off → on | questions with ≥ 1 removed unit | pointer-only (on) |
|---|---:|---:|---:|---:|---:|---:|---:|
| 1 multi-hop | 282 | 73 → 73 | 0 | 0 | 48.2% → 47.9% | 109 | 14 |
| 2 temporal | 320 | 252 → 252 | 0 | 0 | 81.1% → 80.9% | 138 | 6 |
| 3 open-domain | 89 | 36 → 35 | 1 | 0 | 49.4% → 47.9% | 42 | 3 |
| 4 single-hop | 841 | 754 → 751 | 3 | 0 | 90.1% → 89.7% | 291 | 8 |
| **all** | 1,532 | **1,115 (72.8%) → 1,111 (72.5%)** | 4 | 0 | 78.1% → 77.7% | 580 | 31 |

On LoCoMo the gate acts much more: 580 of 1,532 questions lose at least one unit (1.09 on average), sessions shown
5.94 → 4.81, mean length 8,673 → 8,084 characters, and still almost no evidence is lost. Category 5 (adversarial, no
answer): the same shrinkage (8,687 → 8,158 characters, 6.05 → 4.92 sessions, 5 pointer-only).

## Unfavourable results

- **The one LongMemEval loss drops the current value and keeps the stale one.** `89941a93` (knowledge-update, "How many
  bikes do I currently own?", gold 4): evidence ev#80 (2023-02-22, three bikes) stays, ev#308 (2023-10-10, "I'll have
  four bikes with me") is removed as weak. Both v0.9.9 same-day runs (2026-12-21) answered this question correctly
  ("4 bikes", citing the 2023-10-10 chat). With the gate on, the model now sees only the older count, so this is a
  likely right → wrong flip (0.2 points), not measured with an LLM.
- **LoCoMo: 9 questions print fewer evidence turns with the gate on** (4 lose their only complete set, 5 lose part of
  it; 2 / 2 / 2 / 3 in categories 1-4). Three are counting questions about the same person (`conv-44`, "How many pets
  will Andrew have ...", "How many dogs does Andrew have?"), the kind where every mention matters. 5 of the 31
  pointer-only outputs had evidence printed with the gate off.
- **The gate frees space but never uses it** (gained = 0 everywhere): removed units are not replaced by lower-ranked
  sessions that would fit under the 9,500-character cap. LoCoMo outputs are about 590 characters shorter on average.
- **Not covered**: later prompts of a session (the gate also prunes `laterBudget` output), Korean prompts, and answer
  accuracy. LoCoMo presence is the 40-character-probe check of `bench/locomo/evidence_recall.mjs`.

## Files

- `lme-s500.jsonl`: one line per LongMemEval-S question; `on` / `off`: characters, pointer-only, removed units,
  sessions shown, printed evidence ids, gold shown.
- `locomo.jsonl`: one line per LoCoMo question (categories 1-5); `on` / `off`: characters, pointer-only, removed units,
  sessions shown, evidence turns present.
