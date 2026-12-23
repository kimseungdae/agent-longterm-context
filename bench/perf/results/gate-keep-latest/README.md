# Keeping the latest value past the precision gate (2026-12-22)

**Outcome: 4 of 6 pre-registered criteria met, 2 missed narrowly.** The lost LongMemEval-S question is back (380 → 381 of
470, equal to gate off) and LoCoMo losses fall from 5 to 2 (the limit was 1). The changed gate keeps 92.6% of the removed
units but 79.8% of the saved characters (the limit was 80%). No question lost evidence compared with the current gate.
Evidence changed on 8 questions (< 10), so no paid run was made and answer accuracy is not measured.
Criteria: [criteria.md](criteria.md).

Code: this branch against `origin/main` 9d807cc. Node 24.24.0, Windows 11, no LLM.

```sh
node bench/perf/gate-check.mjs lme --data longmemeval_s_cleaned.json --out lme-s500.jsonl --baseline <origin/main checkout>
node bench/perf/gate-check.mjs locomo --data locomo10.json --out locomo.jsonl --baseline <origin/main checkout>
node bench/perf/gate-check.mjs compare --lme lme-s500.jsonl --locomo locomo.jsonl
```

## Causes

On v0.9.10 the current gate prints fewer evidence turns than gate off on 12 questions (1 + 11; the
[earlier check](../gate-check/README.md), before v0.9.10, listed 1 + 9; new are "Gina's store" and "Deborah").

| cause | questions | after the change |
|---|---|---|
| The question has one topic word in the bank, so no unit can reach the threshold; everything is removed (pointer only) | 6: store, dance, dogs, painted, pets (two questions; their month and year are nowhere in the bank) | all 6 back |
| A time word ("currently") alone makes unrelated sessions strong, and the units on the topic, the newest value included, are weak | 2: `89941a93` bikes (3 kept, 4 removed), John as a volunteer | both back |
| Other sessions match a rarer word too; the evidence has only the common topic word and is not the newest | 3: Dave's advice, Deborah's yoga, John after basketball | not fixed |
| The evidence shares only the person's name with the question ("What state did Nate visit?", Tampa) | 1 | not fixed |

## Change (`src/recall-gate.mjs`)

1. Time words (currently, latest, 현재, 최근, ...) count only in a unit that also has a topic word.
2. The threshold is at most the total weight of the question's topic words that exist in the bank. A `minSupport` fixed
   in the config is not lowered.
3. The newest weak unit that shares a content word with kept units, and is newer than every kept unit with that word,
   stays: at most one state item and one session per prompt.

## Against the criteria

| # | measure | limit | result | |
|---|---|---|---|---|
| 1 | LongMemEval-S, every evidence turn printed | within 1 of gate off (381) | 381 | pass |
| 2 | LoCoMo 1-4, lost against gate off | ≤ 1 | 2 | **miss** |
| 3 | removed units kept | ≥ 80% | 2,140 / 2,311 = 92.6% | pass |
| 4 | saved characters kept | ≥ 80% | 939,277 / 1,176,495 = 79.8% | **miss** |
| 5 | gate-off output vs `origin/main` | identical | 0 of 2,478 differ | pass |
| 6 | output when no printed unit is removed | identical, resume line aside | 0 differ | pass |

| set | arm | every evidence turn printed | lost | fewer evidence turns | removed units | characters saved | pointer-only |
|---|---|---:|---:|---:|---:|---:|---:|
| LongMemEval-S | gate off | 381 / 470 | – | – | – | – | 0 |
| | current gate | 380 | 1 | 1 | 69 | 27,087 | 0 |
| | changed gate | 381 | 0 | 0 | 80 | 29,624 | 0 |
| LoCoMo | gate off | 1,113 / 1,532 | – | – | – | – | 0 |
| | current gate | 1,108 | 5 | 11 | 2,242 | 1,149,408 | 36 |
| | changed gate | 1,111 | 2 | 4 | 2,060 | 909,653 | 10 |

Removed units, characters and pointer-only cover all 500 and 1,978 questions; evidence columns only the answerable ones.

## Unfavourable results and limits

- LoCoMo alone keeps 79.1% of the saved characters. Most of the difference is outputs that were a pointer and now carry a
  ledger (36 → 10 pointer-only).
- Four LoCoMo questions still print less evidence than with the gate off (two lose their only complete set).
- The rules were chosen on these same questions. About 30 variants were simulated first; there is no held-out check.
- Rule 2 can bring back weak matches when a real prompt has a single mid-frequency word in the bank. The 53 real sessions
  of PR #47 could not be replayed (script and labels are not in the repository), so relevance there is unknown.
- Rule 3 looks at every session found, not only at those that fit the budget. If the newest one did not fit, it is reachable
  through the resume key, not on the first page. Choosing among printed sessions only kept fewer savings in the simulation
  (77.9% against 81.1%).

## All measurements against the current gate (added 2026-12-23)

| data | measure | gate off | current gate | keep-latest |
|---|---|---:|---:|---:|
| LongMemEval-S (470 answerable) | questions with every evidence turn | 381 | 380 | 381 |
| | session precision | 140/759 = 18.4% | 140/741 = 18.9% | 140/736 = 19.0% |
| LoCoMo 1-4 (1,532) | questions with every evidence turn | 1,113 | 1,108 | 1,111 |
| | questions lost against gate off | – | 5 | 2 |
| | session precision | 982/6,623 = 14.8% | 977/5,364 = 18.2% | 980/5,431 = 18.0% |
| BEAM batches (1,537 with evidence) | questions with every evidence turn | 423 | 421 | 421 |
| | session precision | 543/4,392 = 12.4% | 540/4,221 = 12.8% | 540/4,313 = 12.5% |
| Reworded LongMemEval-S (430) | questions with every evidence turn | 151 | 151 | 151 |
| | session precision | 72/752 = 9.6% | 72/736 = 9.8% | 72/737 = 9.8% |
| Real Korean prompts, default settings (120) | relevant units lost | – | 16/149 | 12/149 |
| | unit precision | 149/649 = 23.0% | 133/567 = 23.5% | 137/581 = 23.6% |

Session precision: evidence sessions among the printed ones, on questions with one evidence session (LoCoMo: one evidence turn). For LongMemEval-S and
LoCoMo it is computed from the committed rows of this folder and [gate-precision](../gate-precision/README.md). The Korean rows count
state items, sessions and work traces that a model judged relevant, so they are not comparable with the others.
Sources: [unseen data](../gate-keep-latest-confirm/README.md), [Korean prompts](../gate-default/README.md) (corrected; first published as 16 and 11 of 156 lost, 24.4%, 26.1% and 26.3%).

**Still missed, narrowly:** two of the six criteria registered for this change. LoCoMo questions lost against gate off: 2 (limit 1).
Saved characters kept: 79.8% (limit 80%). Session precision is slightly lower than the current gate's on LoCoMo and BEAM.
Keep-latest passed the criteria on unseen data and those on the Korean prompts. Answer accuracy was not measured.
