questions in all four runs: 500 (answerable 470, _abs 30)

| Arm | Run | Accuracy (500) | Reached (470) | _abs correct (30) | Correct when page 1 complete | Page 1 complete |
|---|---|---|---|---|---|---|
| A | r1 | 441 (88.2%) | 435 (92.6%) | 28 | 354 / 380 (93.2%) | 380 |
| A | r2 | 441 (88.2%) | 434 (92.3%) | 26 | 362 / 380 (95.3%) | 380 |
| B | r1 | 442 (88.4%) | 441 (93.8%) | 27 | 356 / 381 (93.4%) | 381 |
| B | r2 | 442 (88.4%) | 441 (93.8%) | 26 | 355 / 381 (93.2%) | 381 |

## Paired comparisons (same question, same run number; exact two-sided McNemar)

| Metric | Pair | Run | X | Y | X−Y (points) | Y only | X only | p |
|---|---|---|---|---|---|---|---|---|
| reach | B vs A | r1 | 441 | 435 | 1.3 | 6 | 12 | 0.238 |
| reach | B vs A | r2 | 441 | 434 | 1.5 | 3 | 10 | 0.092 |
| reach | B vs A | pooled | 882 | 869 | 1.4 | 9 | 22 | 0.029 |
| accuracy | B vs A | r1 | 442 | 441 | 0.2 | 22 | 23 | 1.000 |
| accuracy | B vs A | r2 | 442 | 441 | 0.2 | 19 | 20 | 1.000 |
| accuracy | B vs A | pooled | 884 | 882 | 0.2 | 41 | 43 | 0.913 |

## By question type (both runs pooled): accuracy % / reached %

| Type | n per run | A acc | B acc | A reached | B reached |
|---|---|---|---|---|---|
| knowledge-update | 78 | 94.9 | 95.5 | 94.4 | 95.1 |
| multi-session | 133 | 78.2 | 78.6 | 85.1 | 86.8 |
| single-session-assistant | 56 | 96.4 | 98.2 | 100.0 | 100.0 |
| single-session-preference | 30 | 76.7 | 71.7 | 86.7 | 90.0 |
| single-session-user | 70 | 95.7 | 94.3 | 98.4 | 100.0 |
| temporal-reasoning | 133 | 89.5 | 90.6 | 93.3 | 94.9 |

## Tools, tokens and cost (means per answer, both runs)

| Arm | reach_by hook / resume / recall / read | key in hook | resume called (keyed) | resume calls | recall calls | read calls | tool errors | turns | input tokens | output tokens | answer $ | judge $ | answer s | gave up |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 778 / 53 / 52 / 4 | 982 | 251 | 0.26 | 0.51 | 0.06 | 0 | 1.57 | 25896 | 559 | 0.0020 | 0.0054 | 12.8 | 0 |
| B | 780 / 63 / 54 / 3 | 960 | 262 | 0.27 | 0.58 | 0.07 | 0 | 1.65 | 22101 | 569 | 0.0018 | 0.0055 | 12.8 | 0 |

Paired difference per question (same run), mean over 1000 pairs:
- B − A: input tokens -3795, answer $ -0.00021, questions with more input tokens 134 / 1000

Input tokens, B against A: -14.7% (95% bootstrap interval -18.6 to -10.4%)
- r1: A 25582, B 22503
- r2: A 26210, B 21698

| Type | A tokens | B tokens |
|---|---:|---:|
| knowledge-update | 27207 | 20364 |
| multi-session | 33252 | 30144 |
| single-session-assistant | 16794 | 13817 |
| single-session-preference | 26969 | 23644 |
| single-session-user | 19955 | 17117 |
| temporal-reasoning | 24489 | 20839 |
| no answer (_abs) | 56217 | 58872 |
