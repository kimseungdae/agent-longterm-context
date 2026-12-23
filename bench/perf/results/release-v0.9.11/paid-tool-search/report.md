questions in all four runs: 500 (answerable 470, _abs 30)

| Arm | Run | Accuracy (500) | Reached (470) | _abs correct (30) | Correct when page 1 complete | Page 1 complete |
|---|---|---|---|---|---|---|
| A | r1 | 434 (86.8%) | 434 (92.3%) | 28 | 352 / 380 (92.6%) | 380 |
| A | r2 | 433 (86.6%) | 436 (92.8%) | 27 | 349 / 380 (91.8%) | 380 |
| B | r1 | 429 (85.8%) | 433 (92.1%) | 25 | 353 / 381 (92.7%) | 381 |
| B | r2 | 437 (87.4%) | 435 (92.6%) | 27 | 355 / 381 (93.2%) | 381 |

## Paired comparisons (same question, same run number; exact two-sided McNemar)

| Metric | Pair | Run | X | Y | X−Y (points) | Y only | X only | p |
|---|---|---|---|---|---|---|---|---|
| reach | B vs A | r1 | 433 | 434 | -0.2 | 8 | 7 | 1.000 |
| reach | B vs A | r2 | 435 | 436 | -0.2 | 7 | 6 | 1.000 |
| reach | B vs A | pooled | 868 | 870 | -0.2 | 15 | 13 | 0.851 |
| accuracy | B vs A | r1 | 429 | 434 | -1.0 | 29 | 24 | 0.583 |
| accuracy | B vs A | r2 | 437 | 433 | 0.8 | 20 | 24 | 0.652 |
| accuracy | B vs A | pooled | 866 | 867 | -0.1 | 49 | 48 | 1.000 |

## By question type (both runs pooled): accuracy % / reached %

| Type | n per run | A acc | B acc | A reached | B reached |
|---|---|---|---|---|---|
| knowledge-update | 78 | 94.9 | 94.2 | 94.4 | 96.5 |
| multi-session | 133 | 75.2 | 75.6 | 86.0 | 84.7 |
| single-session-assistant | 56 | 93.8 | 97.3 | 100.0 | 100.0 |
| single-session-preference | 30 | 75.0 | 70.0 | 88.3 | 86.7 |
| single-session-user | 70 | 92.1 | 95.0 | 97.7 | 97.7 |
| temporal-reasoning | 133 | 90.2 | 88.0 | 92.9 | 92.5 |

## Tools, tokens and cost (means per answer, both runs)

| Arm | reach_by hook / resume / recall / read | key in hook | resume called (keyed) | resume calls | recall calls | read calls | tool errors | turns | input tokens | output tokens | answer $ | judge $ | answer s | gave up |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 778 / 61 / 45 / 4 | 982 | 355 | 0.38 | 0.57 | 0.07 | 7 | 2.10 | 21205 | 690 | 0.0022 | 0.0061 | 19.3 | 0 |
| B | 780 / 69 / 34 / 3 | 960 | 350 | 0.36 | 0.56 | 0.07 | 9 | 2.07 | 19046 | 680 | 0.0019 | 0.0061 | 19.1 | 0 |

Paired difference per question (same run), mean over 1000 pairs:
- B − A: input tokens -2160, answer $ -0.00033, questions with more input tokens 180 / 1000

Input tokens, B against A: -10.2% (95% bootstrap interval -14.2 to -6.1%)
- r1: A 21509, B 19273
- r2: A 20902, B 18819

| Type | A tokens | B tokens |
|---|---:|---:|
| knowledge-update | 23826 | 20962 |
| multi-session | 29365 | 25552 |
| single-session-assistant | 9827 | 10290 |
| single-session-preference | 22315 | 21791 |
| single-session-user | 16561 | 15017 |
| temporal-reasoning | 18494 | 16603 |
| no answer (_abs) | 53622 | 50527 |
