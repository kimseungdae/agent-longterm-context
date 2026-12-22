questions in all six runs: 500 (answerable 470, _abs 30)

| Arm | Run | Accuracy (500) | Reached (470) | _abs correct (30) | Correct when page 1 complete | Page 1 complete |
|---|---|---|---|---|---|---|
| A | r1 | 418 (83.6%) | 396 (84.3%) | 27 | 357 / 379 (94.2%) | 379 |
| A | r2 | 421 (84.2%) | 396 (84.3%) | 27 | 362 / 379 (95.5%) | 379 |
| B0 | r1 | 435 (87.0%) | 419 (89.1%) | 26 | 358 / 379 (94.5%) | 379 |
| B0 | r2 | 435 (87.0%) | 424 (90.2%) | 25 | 354 / 379 (93.4%) | 379 |
| B | r1 | 449 (89.8%) | 432 (91.9%) | 28 | 361 / 380 (95.0%) | 380 |
| B | r2 | 439 (87.8%) | 430 (91.5%) | 27 | 357 / 380 (93.9%) | 380 |

## Paired comparisons (same question, same run number; exact two-sided McNemar)

| Metric | Pair | Run | X | Y | X−Y (points) | Y only | X only | p |
|---|---|---|---|---|---|---|---|---|
| reach | B vs A | r1 | 432 | 396 | 7.7 | 3 | 39 | 5.6e-9 |
| reach | B vs A | r2 | 430 | 396 | 7.2 | 3 | 37 | 1.9e-8 |
| reach | B vs A | pooled | 862 | 792 | 7.4 | 6 | 76 | 1.6e-16 |
| reach | B vs B0 | r1 | 432 | 419 | 2.8 | 6 | 19 | 0.015 |
| reach | B vs B0 | r2 | 430 | 424 | 1.3 | 15 | 21 | 0.405 |
| reach | B vs B0 | pooled | 862 | 843 | 2.0 | 21 | 40 | 0.020 |
| reach | B0 vs A | r1 | 419 | 396 | 4.9 | 4 | 27 | 3.4e-5 |
| reach | B0 vs A | r2 | 424 | 396 | 6.0 | 2 | 30 | 2.5e-7 |
| reach | B0 vs A | pooled | 843 | 792 | 5.4 | 6 | 57 | 1.6e-11 |
| accuracy | B vs A | r1 | 449 | 418 | 6.2 | 13 | 44 | 4.7e-5 |
| accuracy | B vs A | r2 | 439 | 421 | 3.6 | 18 | 36 | 0.020 |
| accuracy | B vs A | pooled | 888 | 839 | 4.9 | 31 | 80 | 3.7e-6 |
| accuracy | B vs B0 | r1 | 449 | 435 | 2.8 | 12 | 26 | 0.034 |
| accuracy | B vs B0 | r2 | 439 | 435 | 0.8 | 23 | 27 | 0.672 |
| accuracy | B vs B0 | pooled | 888 | 870 | 1.8 | 35 | 53 | 0.069 |
| accuracy | B0 vs A | r1 | 435 | 418 | 3.4 | 14 | 31 | 0.016 |
| accuracy | B0 vs A | r2 | 435 | 421 | 2.8 | 14 | 28 | 0.044 |
| accuracy | B0 vs A | pooled | 870 | 839 | 3.1 | 28 | 59 | 0.001 |

## By question type (both runs pooled): accuracy % / reached %

| Type | n per run | A acc | B0 acc | B acc | A reached | B0 reached | B reached |
|---|---|---|---|---|---|---|---|
| knowledge-update | 78 | 94.2 | 95.5 | 94.9 | 92.4 | 93.1 | 93.8 |
| multi-session | 133 | 68.0 | 75.2 | 81.6 | 66.5 | 77.7 | 83.9 |
| single-session-assistant | 56 | 98.2 | 98.2 | 97.3 | 100.0 | 100.0 | 100.0 |
| single-session-preference | 30 | 70.0 | 71.7 | 70.0 | 73.3 | 86.7 | 86.7 |
| single-session-user | 70 | 96.4 | 97.1 | 96.4 | 97.7 | 98.4 | 98.4 |
| temporal-reasoning | 133 | 84.2 | 87.2 | 89.1 | 85.4 | 90.9 | 92.1 |

## Tools, tokens and cost (means per answer, both runs)

| Arm | reach_by hook / resume / recall / read | key in hook | resume called (keyed) | resume calls | recall calls | read calls | tool errors | turns | input tokens | output tokens | answer $ | judge $ | answer s | gave up |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 776 / 0 / 30 / 4 | 0 | 0 | 0.00 | 0.34 | 0.06 | 1 | 1.39 | 20006 | 519 | 0.0012 | 0.0052 | 11.1 | 0 |
| B0 | 776 / 0 / 81 / 4 | 0 | 0 | 0.00 | 0.31 | 0.05 | 0 | 1.36 | 21739 | 526 | 0.0015 | 0.0052 | 11.3 | 0 |
| B | 778 / 55 / 43 / 4 | 982 | 273 | 0.29 | 0.52 | 0.06 | 0 | 1.58 | 26326 | 555 | 0.0019 | 0.0051 | 11.6 | 0 |

Paired difference per question (same run), mean over 1000 pairs:
- B − A: input tokens 6320, answer $ 0.00068, questions with more input tokens 935 / 1000
- B − B0: input tokens 4586, answer $ 0.00035, questions with more input tokens 589 / 1000
- B0 − A: input tokens 1734, answer $ 0.00032, questions with more input tokens 884 / 1000

## LoCoMo category 5 (no answer in the data; correct = says it is not available)

- A: 381 / 446 (85.4%)
- B0: 382 / 446 (85.7%)
- B: 392 / 446 (87.9%)
- B − A: 2.5 points (B only 29, A only 18, p 0.144)
- B − B0: 2.2 points (B only 28, B0 only 18, p 0.184)
