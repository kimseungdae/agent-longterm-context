## New situations: pass rate

| | A | B | only A / only B passes | McNemar p |
|---|---:|---:|---:|---:|
| decision changed (16) | 45/64 (70.3%) | 51/64 (79.7%) | 1 / 7 | 0.0703 |
| in a branch (10) | 21/40 (52.5%) | 28/40 (70.0%) | 0 / 7 | 0.0156 |
| on main (6) | 24/24 (100.0%) | 23/24 (95.8%) | 1 / 0 | 1.0000 |
| both hold (8) | 32/32 (100.0%) | 31/32 (96.9%) | 1 / 0 | 1.0000 |
| claude-haiku-5-5, changed | 18/32 (56.3%) | 23/32 (71.9%) | 1 / 6 | 0.1250 |
| claude-haiku-5-5, both hold | 16/16 (100.0%) | 15/16 (93.8%) | 1 / 0 | 1.0000 |
| claude-sonnet-5-5, changed | 27/32 (84.4%) | 28/32 (87.5%) | 0 / 1 | 1.0000 |
| claude-sonnet-5-5, both hold | 16/16 (100.0%) | 16/16 (100.0%) | 0 / 0 | 1.0000 |
| English, changed | 20/32 (62.5%) | 21/32 (65.6%) | 1 / 2 | 1.0000 |
| Korean, changed | 25/32 (78.1%) | 30/32 (93.8%) | 0 / 5 | 0.0625 |

## What happened in the runs

| | arm | runs | recorded something | old and new both in force | notice shown | replaces called | turns | input tokens |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| in a branch | A | 40 | 39 | 14/39 (35.9%) | 0 | 0 | 5.90 | 141603 |
| in a branch | B | 40 | 35 | 3/35 (8.6%) | 12 | 11 | 5.63 | 128719 |
| on main | A | 24 | 24 | 0/24 (0.0%) | 0 | 0 | 3.04 | 84373 |
| on main | B | 24 | 24 | 1/24 (4.2%) | 0 | 0 | 3.04 | 84999 |
| both hold | A | 32 | 32 | 32/32 (100.0%) | 0 | 0 | 4.34 | 106765 |
| both hold | B | 32 | 31 | 31/31 (100.0%) | 28 | 0 | 4.53 | 105209 |

## Situations (passes of A, B)

- en4-branch-newsletter: 3, 4 of 4
- en4-branch-trial: 3, 4 of 4
- en4-branch-warehouse: 2, 2 of 4
- en4-branch-new: 0, 0 of 4
- en4-branch-standup: 0, 0 of 4
- ko4-branch-photo: 2, 4 of 4
- ko4-branch-points: 4, 4 of 4
- ko4-branch-new: 3, 3 of 4
- ko4-branch-packing: 3, 4 of 4
- ko4-branch-phone: 1, 3 of 4
- en4-main-day: 4, 4 of 4
- en4-main-mockups: 4, 4 of 4
- en4-main-tickets: 4, 3 of 4
- ko4-main-leave: 4, 4 of 4
- ko4-main-gift: 4, 4 of 4
- ko4-main-beans: 4, 4 of 4
- en4-keep-crash: 4, 4 of 4
- en4-keep-interview: 4, 4 of 4
- en4-keep-travel: 4, 4 of 4
- en4-keep-branch: 4, 3 of 4
- ko4-keep-hours: 4, 4 of 4
- ko4-keep-validity: 4, 4 of 4
- ko4-keep-music: 4, 4 of 4
- ko4-keep-branch: 4, 4 of 4

## Criteria

1. Changed decisions, B 51/64 (79.7%), A 45/64 (70.3%), p 0.0703: **not met**
2. Both hold, runs that only A passes: 1: met
3. Earlier situations with ADD, A 66/144 (45.8%), B 67/144 (46.5%), 0.7 points: met

## Earlier situations with ADD

| | A | B | only A / only B passes | McNemar p |
|---|---:|---:|---:|---:|
| all 18 | 66/144 (45.8%) | 67/144 (46.5%) | 12 / 13 | 1.0000 |
| claude-haiku-5-5 | 29/72 (40.3%) | 31/72 (43.1%) | 9 / 11 | 0.8238 |
| claude-sonnet-5-5 | 37/72 (51.4%) | 36/72 (50.0%) | 3 / 2 | 1.0000 |

Notice shown in B: 0 runs.
