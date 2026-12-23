questions in all four runs: 500 (answerable 470, _abs 30)

| Arm | Run | Accuracy (500) | Reached (470) | _abs correct (30) | Correct when page 1 complete | Page 1 complete |
|---|---|---|---|---|---|---|
| A | r1 | 435 (87.0%) | 430 (91.5%) | 23 | 358 / 380 (94.2%) | 380 |
| A | r2 | 433 (86.6%) | 430 (91.5%) | 25 | 354 / 380 (93.2%) | 380 |
| B | r1 | 444 (88.8%) | 437 (93.0%) | 29 | 359 / 380 (94.5%) | 380 |
| B | r2 | 435 (87.0%) | 432 (91.9%) | 25 | 359 / 380 (94.5%) | 380 |

## Paired comparisons (same question, same run number; exact two-sided McNemar)

| Metric | Pair | Run | X | Y | X−Y (points) | Y only | X only | p |
|---|---|---|---|---|---|---|---|---|
| reach | B vs A | r1 | 437 | 430 | 1.5 | 6 | 13 | 0.167 |
| reach | B vs A | r2 | 432 | 430 | 0.4 | 11 | 13 | 0.839 |
| reach | B vs A | pooled | 869 | 860 | 1.0 | 17 | 26 | 0.222 |
| accuracy | B vs A | r1 | 444 | 435 | 1.8 | 18 | 27 | 0.233 |
| accuracy | B vs A | r2 | 435 | 433 | 0.4 | 24 | 26 | 0.888 |
| accuracy | B vs A | pooled | 879 | 868 | 1.1 | 42 | 53 | 0.305 |

## By question type (both runs pooled): accuracy % / reached %

| Type | n per run | A acc | B acc | A reached | B reached |
|---|---|---|---|---|---|
| knowledge-update | 78 | 94.2 | 96.2 | 93.8 | 97.2 |
| multi-session | 133 | 77.4 | 78.9 | 84.3 | 84.7 |
| single-session-assistant | 56 | 96.4 | 100.0 | 100.0 | 100.0 |
| single-session-preference | 30 | 73.3 | 55.0 | 85.0 | 86.7 |
| single-session-user | 70 | 93.6 | 96.4 | 98.4 | 98.4 |
| temporal-reasoning | 133 | 87.2 | 89.8 | 91.3 | 92.1 |

## Tools, tokens and cost (means per answer, both runs)

| Arm | reach_by hook / resume / recall / read | key in hook | resume called (keyed) | resume calls | recall calls | read calls | tool errors | turns | input tokens | output tokens | answer $ | judge $ | answer s | gave up |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 778 / 60 / 36 / 4 | 982 | 276 | 0.28 | 0.48 | 0.04 | 0 | 1.52 | 25012 | 547 | 0.0019 | 0.0060 | 15.7 | 0 |
| B | 778 / 64 / 42 / 3 | 582 | 204 | 0.22 | 0.46 | 0.05 | 0 | 1.51 | 23297 | 547 | 0.0015 | 0.0061 | 15.7 | 0 |

Paired difference per question (same run), mean over 1000 pairs:
- B − A: input tokens -1715, answer $ -0.00033, questions with more input tokens 115 / 1000

Input tokens, B against A: -6.9% (95% bootstrap interval -10.3 to -3.2%)
- r1: A 25353, B 23469
- r2: A 24671, B 23126

| Type | A tokens | B tokens |
|---|---:|---:|
| knowledge-update | 25796 | 21547 |
| multi-session | 31851 | 29562 |
| single-session-assistant | 16401 | 16520 |
| single-session-preference | 25405 | 24119 |
| single-session-user | 20281 | 18701 |
| temporal-reasoning | 23740 | 23146 |
| no answer (_abs) | 52984 | 52929 |
