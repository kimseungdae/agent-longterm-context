questions in all four runs: 500 (answerable 470, _abs 30)

| Arm | Run | Accuracy (500) | Reached (470) | _abs correct (30) | Correct when page 1 complete | Page 1 complete |
|---|---|---|---|---|---|---|
| A | r1 | 418 (83.6%) | 441 (93.8%) | 27 | 342 / 381 (89.8%) | 381 |
| A | r2 | 432 (86.4%) | 440 (93.6%) | 25 | 353 / 381 (92.7%) | 381 |
| B | r1 | 422 (84.4%) | 440 (93.6%) | 26 | 345 / 380 (90.8%) | 380 |
| B | r2 | 421 (84.2%) | 438 (93.2%) | 27 | 342 / 380 (90.0%) | 380 |

## Paired comparisons (same question, same run number; exact two-sided McNemar)

| Metric | Pair | Run | X | Y | X−Y (points) | Y only | X only | p |
|---|---|---|---|---|---|---|---|---|
| reach | B vs A | r1 | 440 | 441 | -0.2 | 7 | 6 | 1.000 |
| reach | B vs A | r2 | 438 | 440 | -0.4 | 5 | 3 | 0.727 |
| reach | B vs A | pooled | 878 | 881 | -0.3 | 12 | 9 | 0.664 |
| accuracy | B vs A | r1 | 422 | 418 | 0.8 | 25 | 29 | 0.683 |
| accuracy | B vs A | r2 | 421 | 432 | -2.2 | 31 | 20 | 0.161 |
| accuracy | B vs A | pooled | 843 | 850 | -0.7 | 56 | 49 | 0.558 |

## By question type (both runs pooled): accuracy % / reached %

| Type | n per run | A acc | B acc | A reached | B reached |
|---|---|---|---|---|---|
| knowledge-update | 78 | 94.9 | 94.9 | 97.9 | 97.2 |
| multi-session | 133 | 72.6 | 70.3 | 86.4 | 86.0 |
| single-session-assistant | 56 | 96.4 | 97.3 | 100.0 | 100.0 |
| single-session-preference | 30 | 56.7 | 63.3 | 86.7 | 88.3 |
| single-session-user | 70 | 93.6 | 92.1 | 99.2 | 98.4 |
| temporal-reasoning | 133 | 88.7 | 87.2 | 94.5 | 94.1 |

## Tools, tokens and cost (means per answer, both runs)

| Arm | reach_by hook / resume / recall / read | key in hook | resume called (keyed) | resume calls | recall calls | read calls | tool errors | turns | input tokens | output tokens | answer $ | judge $ | answer s | gave up |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 780 / 75 / 41 / 3 | 960 | 371 | 0.38 | 0.58 | 0.07 | 9 | 2.11 | 19537 | 688 | 0.0025 | 0.0074 | 24.8 | 0 |
| B | 778 / 70 / 43 / 5 | 960 | 344 | 0.36 | 0.59 | 0.06 | 6 | 2.10 | 20190 | 704 | 0.0026 | 0.0076 | 24.6 | 0 |

Paired difference per question (same run), mean over 1000 pairs:
- B − A: input tokens 653, answer $ 0.00009, questions with more input tokens 785 / 1000

Input tokens, B against A: 3.3% (95% bootstrap interval -1.6 to 8.5%)
- r1: A 19328, B 20026
- r2: A 19746, B 20353

| Type | A tokens | B tokens |
|---|---:|---:|
| knowledge-update | 20874 | 23196 |
| multi-session | 27055 | 27870 |
| single-session-assistant | 8891 | 8897 |
| single-session-preference | 20892 | 19639 |
| single-session-user | 14492 | 15067 |
| temporal-reasoning | 18068 | 18323 |
| no answer (_abs) | 52243 | 59045 |
