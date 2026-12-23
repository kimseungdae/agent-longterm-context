questions in all four runs: 500 (answerable 470, _abs 30)

| Arm | Run | Accuracy (500) | Reached (470) | _abs correct (30) | Correct when page 1 complete | Page 1 complete |
|---|---|---|---|---|---|---|
| A | r1 | 438 (87.6%) | 433 (92.1%) | 24 | 357 / 380 (93.9%) | 380 |
| A | r2 | 443 (88.6%) | 432 (91.9%) | 26 | 363 / 380 (95.5%) | 380 |
| B | r1 | 437 (87.4%) | 438 (93.2%) | 21 | 355 / 380 (93.4%) | 380 |
| B | r2 | 446 (89.2%) | 437 (93.0%) | 27 | 360 / 380 (94.7%) | 380 |

## Paired comparisons (same question, same run number; exact two-sided McNemar)

| Metric | Pair | Run | X | Y | X−Y (points) | Y only | X only | p |
|---|---|---|---|---|---|---|---|---|
| reach | B vs A | r1 | 438 | 433 | 1.1 | 7 | 12 | 0.359 |
| reach | B vs A | r2 | 437 | 432 | 1.1 | 8 | 13 | 0.383 |
| reach | B vs A | pooled | 875 | 865 | 1.1 | 15 | 25 | 0.154 |
| accuracy | B vs A | r1 | 437 | 438 | -0.2 | 24 | 23 | 1.000 |
| accuracy | B vs A | r2 | 446 | 443 | 0.6 | 18 | 21 | 0.749 |
| accuracy | B vs A | pooled | 883 | 881 | 0.2 | 42 | 44 | 0.914 |

## By question type (both runs pooled): accuracy % / reached %

| Type | n per run | A acc | B acc | A reached | B reached |
|---|---|---|---|---|---|
| knowledge-update | 78 | 94.2 | 94.2 | 95.1 | 95.8 |
| multi-session | 133 | 79.7 | 78.6 | 84.3 | 85.1 |
| single-session-assistant | 56 | 99.1 | 96.4 | 100.0 | 100.0 |
| single-session-preference | 30 | 75.0 | 80.0 | 88.3 | 90.0 |
| single-session-user | 70 | 95.7 | 94.3 | 98.4 | 97.7 |
| temporal-reasoning | 133 | 87.2 | 89.8 | 91.7 | 94.5 |

## Tools, tokens and cost (means per answer, both runs)

| Arm | reach_by hook / resume / recall / read | key in hook | resume called (keyed) | resume calls | recall calls | read calls | tool errors | turns | input tokens | output tokens | answer $ | judge $ | answer s | gave up |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 778 / 52 / 48 / 5 | 982 | 258 | 0.26 | 0.50 | 0.06 | 0 | 1.57 | 26138 | 554 | 0.0019 | 0.0058 | 17.8 | 0 |
| B | 778 / 56 / 55 / 4 | 952 | 244 | 0.25 | 0.56 | 0.07 | 0 | 1.64 | 21383 | 567 | 0.0017 | 0.0059 | 17.8 | 0 |

Paired difference per question (same run), mean over 1000 pairs:
- B − A: input tokens -4754, answer $ -0.00019, questions with more input tokens 125 / 1000

Input tokens, B against A: -18.2% (95% bootstrap interval -21.9 to -14.2%)
- r1: A 26295, B 20895
- r2: A 25980, B 21871

| Type | A tokens | B tokens |
|---|---:|---:|
| knowledge-update | 25977 | 22250 |
| multi-session | 34026 | 27453 |
| single-session-assistant | 16622 | 14315 |
| single-session-preference | 28362 | 23364 |
| single-session-user | 19592 | 16110 |
| temporal-reasoning | 25292 | 20110 |
| no answer (_abs) | 61438 | 49943 |
