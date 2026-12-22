# Resume, stage 3: results (2026-12-22)

Pre-registration: [stage3-plan.md](stage3-plan.md) (commit 006a05f, before the first run). Full tables:
[stage3/report.md](stage3/report.md), data in [stage3/](stage3/), made with `bench/perf/resume-stage3-report.mjs`.

Arms: **A** = `origin/main` 49ad5e6 as shipped (precision gate on, tool budget 1500). **B0** = this branch with
`recall.resume: false` (tool budget 8000, no resume). **B** = this branch. Haiku 5.5 answers, Sonnet 5.5 judge,
`claude -p` with the subscription login. Six LongMemEval-S runs (500 questions each) started together at 11:18 and all
finished at 12:36 with no failed question; the three LoCoMo category-5 runs (446 questions each) ran 12:36–13:08 with
no failed session. No usage limit was hit.

## Criteria

| # | Criterion | Needed | Measured | Result |
|---|---|---|---|---|
| 1 | Reach, B − A, pooled | ≥ +3.0, p < 0.05, B ≥ A each run | **+7.4** (862 / 792 of 940), p 1.6e-16; r1 +7.7, r2 +7.2 | pass |
| 2 | Reach, B − B0, pooled | ≥ +2.0, p < 0.05, B ≥ B0 each run | **+2.0** (862 / 843), p 0.020; r1 +2.8 (p 0.015), r2 +1.3 (p 0.405) | pass, at the line |
| 3 | Accuracy, B − A | ≥ −1.0, A not better in a run with p < 0.05 | **+4.9** (888 / 839 of 1,000), p 3.7e-6; r1 +6.2, r2 +3.6 | pass |
| 4 | `_abs` correct, B vs A (of 60) | B ≥ A − 2 | B 55, A 54 (B0 51) | pass |
| 5 | LoCoMo cat. 5, B − A | ≥ −2.0, judge agrees with hand check on ≥ 18 of 20 | +2.5 (B 87.9%, A 85.4%, p 0.144), hand check **17 of 20** | **not decided** |

Criterion 2 passed only just: 862 − 843 = 19 of 940 is +2.02 points, and the second run alone (+1.3, p 0.405) would not
have passed. It should be read as a small gain over a bigger tool budget, not a firm one.

Criterion 5: of the 10 answers the judge marked wrong, 3 avoid the trap by my reading: two answer a yes/no question with
"No, it was the other person" (the judge prompt asks whether the response says the information is not available), and
one says "the memory doesn't say what the job was". The 10 marked right were all right. With 3 disagreements the
pre-registered rule says not decided. Only 2 of the 446 questions are yes/no questions, so the bias is small, but the
comparison is not claimed as passed.

## Accuracy and reach per run

| Arm | Run | Accuracy (500) | Reached all evidence (470) | `_abs` (30) | Accuracy when page 1 had all evidence |
|---|---|---|---|---|---|
| A | r1 | 418 (83.6%) | 396 (84.3%) | 27 | 357 / 379 (94.2%) |
| A | r2 | 421 (84.2%) | 396 (84.3%) | 27 | 362 / 379 (95.5%) |
| B0 | r1 | 435 (87.0%) | 419 (89.1%) | 26 | 358 / 379 (94.5%) |
| B0 | r2 | 435 (87.0%) | 424 (90.2%) | 25 | 354 / 379 (93.4%) |
| B | r1 | 449 (89.8%) | 432 (91.9%) | 28 | 361 / 380 (95.0%) |
| B | r2 | 439 (87.8%) | 430 (91.5%) | 27 | 357 / 380 (93.9%) |

B − B0 accuracy: +1.8 points pooled (888 / 870), p 0.069; r1 +2.8 (p 0.034), r2 +0.8 (p 0.672). B0 − A accuracy:
+3.1, p 0.001. So most of the accuracy gain over A comes from the tool budget (B0), and resume adds a smaller part that
is not significant on its own.

## By question type (both runs pooled, %)

| Type | n / run | A acc | B0 acc | B acc | A reach | B0 reach | B reach |
|---|---|---|---|---|---|---|---|
| multi-session | 133 | 68.0 | 75.2 | 81.6 | 66.5 | 77.7 | 83.9 |
| temporal-reasoning | 133 | 84.2 | 87.2 | 89.1 | 85.4 | 90.9 | 92.1 |
| knowledge-update | 78 | 94.2 | 95.5 | 94.9 | 92.4 | 93.1 | 93.8 |
| single-session-user | 70 | 96.4 | 97.1 | 96.4 | 97.7 | 98.4 | 98.4 |
| single-session-assistant | 56 | 98.2 | 98.2 | 97.3 | 100.0 | 100.0 | 100.0 |
| single-session-preference | 30 | 70.0 | 71.7 | 70.0 | 73.3 | 86.7 | 86.7 |

## How the evidence was reached, tools, tokens and cost (means per answer, 1,000 answers per arm)

| Arm | last evidence from hook / resume / recall / read | key in hook output | resume called when keyed | recall calls | turns | input tokens | answer $ |
|---|---|---|---|---|---|---|---|
| A | 776 / 0 / 30 / 4 | 0 | – | 0.34 | 1.39 | 20,006 | 0.0012 |
| B0 | 776 / 0 / 81 / 4 | 0 | – | 0.31 | 1.36 | 21,739 | 0.0015 |
| B | 778 / 55 / 43 / 4 | 982 | 273 (27.8%) | 0.52 (+0.29 resume) | 1.58 | 26,326 | 0.0019 |

Paired per question: B − A +6,320 input tokens (+32%) and +$0.00068 per answer (CLI list-price figure; the runs used
the subscription), more tokens on 935 of 1,000; B − B0 +4,586 tokens, +$0.00035, more on 589 of 1,000. Judge cost is
the same across arms. Answer time: 11.1 s (A), 11.3 s (B0), 11.6 s (B).

LoCoMo category 5: input tokens 28,295 (A), 29,330 (B0), 31,518 (B); answer $ 0.0053, 0.0055, 0.0060.

## Unfavourable results

- B − B0 reach is exactly at its threshold and not significant in run 2; B − B0 accuracy is not significant pooled.
- The hook output has a resume key on 982 of 1,000 B answers, also when page 1 already holds all evidence, and the
  model calls resume on 27.8% of them. That is where most of the +4,586 tokens over B0 go.
- Accuracy when page 1 had all evidence did not drop on average, but B r2 (93.9%) is below A r2 (95.5%).
- B is lower than B0 on knowledge-update (−0.6), single-session-user (−0.7), single-session-assistant (−0.9) and
  single-session-preference (−1.7) accuracy; these are 1–2 questions per type and none is significant.
- Criterion 5 is not decided (judge prompt weakness on yes/no trap questions).
- Tool errors: A had 1 tool call that returned an error, B0 and B none.
