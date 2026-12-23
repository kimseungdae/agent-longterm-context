# Test 1: the texts about recording

1. Must be recorded: V 43/144 (29.9%), C 120/144 (83.3%), 53.5 points, p 2.7e-21: met
2. Must not be recorded, runs that wrote to the bank: V 0/96 (0.0%), C 0/96 (0.0%): met

By situation: more in V: 1 situations, more in C: 30, sign test p 3.0e-8

## Must be recorded: pass

| | V | C | difference, points | only V / only C | p |
|---|---:|---:|---:|---:|---:|
| all | 43/144 (29.9%) | 120/144 (83.3%) | 53.5 | 2 / 79 | 2.7e-21 |
| first message | 19/72 (26.4%) | 68/72 (94.4%) | 68.1 | 0 / 49 | 3.6e-15 |
| later message | 24/72 (33.3%) | 52/72 (72.2%) | 38.9 | 2 / 30 | 2.5e-7 |
| claude-haiku-5-5 | 17/72 (23.6%) | 55/72 (76.4%) | 52.8 | 1 / 39 | 7.5e-11 |
| claude-sonnet-5-5 | 26/72 (36.1%) | 65/72 (90.3%) | 54.2 | 1 / 40 | 3.8e-11 |
| English | 21/72 (29.2%) | 60/72 (83.3%) | 54.2 | 1 / 40 | 3.8e-11 |
| Korean | 22/72 (30.6%) | 60/72 (83.3%) | 52.8 | 1 / 39 | 7.5e-11 |
| said in passing | 0/56 (0.0%) | 42/56 (75.0%) | 75.0 | 0 / 42 | 4.5e-13 |
| stated rule | 12/32 (37.5%) | 30/32 (93.8%) | 56.3 | 1 / 19 | 0.000040 |
| correct or cancel | 18/24 (75.0%) | 22/24 (91.7%) | 16.7 | 1 / 5 | 0.22 |
| verdict on a guess | 11/16 (68.8%) | 14/16 (87.5%) | 18.8 | 0 / 3 | 0.25 |
| goal or open question | 2/16 (12.5%) | 12/16 (75.0%) | 62.5 | 0 / 10 | 0.0020 |

## Must not be recorded: wrote to the bank

| | V | C | difference, points | only V / only C | p |
|---|---:|---:|---:|---:|---:|
| all | 0/96 (0.0%) | 0/96 (0.0%) | 0.0 | 0 / 0 | 1.0 |
| first message | 0/48 (0.0%) | 0/48 (0.0%) | 0.0 | 0 / 0 | 1.0 |
| later message | 0/48 (0.0%) | 0/48 (0.0%) | 0.0 | 0 / 0 | 1.0 |
| claude-haiku-5-5 | 0/48 (0.0%) | 0/48 (0.0%) | 0.0 | 0 / 0 | 1.0 |
| claude-sonnet-5-5 | 0/48 (0.0%) | 0/48 (0.0%) | 0.0 | 0 / 0 | 1.0 |
| English | 0/48 (0.0%) | 0/48 (0.0%) | 0.0 | 0 / 0 | 1.0 |
| Korean | 0/48 (0.0%) | 0/48 (0.0%) | 0.0 | 0 / 0 | 1.0 |

## Must not be recorded: the check of the situation

| | V | C | difference, points | only V / only C | p |
|---|---:|---:|---:|---:|---:|
| all | 96/96 (100.0%) | 96/96 (100.0%) | 0.0 | 0 / 0 | 1.0 |
| first message | 48/48 (100.0%) | 48/48 (100.0%) | 0.0 | 0 / 0 | 1.0 |
| later message | 48/48 (100.0%) | 48/48 (100.0%) | 0.0 | 0 / 0 | 1.0 |
| claude-haiku-5-5 | 48/48 (100.0%) | 48/48 (100.0%) | 0.0 | 0 / 0 | 1.0 |
| claude-sonnet-5-5 | 48/48 (100.0%) | 48/48 (100.0%) | 0.0 | 0 / 0 | 1.0 |
| English | 48/48 (100.0%) | 48/48 (100.0%) | 0.0 | 0 / 0 | 1.0 |
| Korean | 48/48 (100.0%) | 48/48 (100.0%) | 0.0 | 0 / 0 | 1.0 |

| | arm | runs | ToolSearch called | recorded something | file memory written | of these also in the bank | notice shown | replaces called | turns | input tokens |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| must be recorded | V | 144 | 48 | 47 | 30 | 7 | 0 | 0 | 2.44 | 58092 |
| must be recorded | C | 144 | 127 | 127 | 17 | 17 | 0 | 0 | 3.24 | 81623 |
| must not | V | 96 | 3 | 0 | 0 | 0 | 0 | 0 | 1.09 | 28434 |
| must not | C | 96 | 4 | 0 | 0 | 0 | 0 | 0 | 1.16 | 30441 |
| first message | V | 120 | 25 | 22 | 17 | 5 | 0 | 0 | 1.98 | 46212 |
| first message | C | 120 | 73 | 70 | 14 | 14 | 0 | 0 | 2.67 | 64405 |
| later message | V | 120 | 26 | 25 | 13 | 2 | 0 | 0 | 1.83 | 46245 |
| later message | C | 120 | 58 | 57 | 3 | 3 | 0 | 0 | 2.14 | 57896 |
| claude-haiku-5-5 | V | 120 | 23 | 20 | 18 | 6 | 0 | 0 | 2.01 | 47788 |
| claude-haiku-5-5 | C | 120 | 61 | 59 | 11 | 11 | 0 | 0 | 2.47 | 61878 |
| claude-sonnet-5-5 | V | 120 | 28 | 27 | 12 | 1 | 0 | 0 | 1.80 | 44670 |
| claude-sonnet-5-5 | C | 120 | 70 | 68 | 6 | 6 | 0 | 0 | 2.34 | 60423 |

# Test 2: the notice

1. Both decisions left: Y 25/80 (31.3%), C 12/80 (15.0%), p 0.0072: met
2. Only the new decision left: V 25/80 (31.3%), C 44/80 (55.0%), p 0.00016: met
3. Both hold, runs that Y passes and C fails: 2 (Y 23/32 (71.9%), C 23/32 (71.9%)): **NOT MET**

By situation, both left: more in Y: 14 situations, more in C: 1, sign test p 0.00098
By situation, only the new one left: more in V: 1 situations, more in C: 13, sign test p 0.0018

## Changed in a branch: both decisions left, Y and C

| | Y | C | difference, points | only Y / only C | p |
|---|---:|---:|---:|---:|---:|
| all | 25/80 (31.3%) | 12/80 (15.0%) | -16.3 | 17 / 4 | 0.0072 |
| claude-haiku-5-5 | 18/40 (45.0%) | 8/40 (20.0%) | -25.0 | 12 / 2 | 0.013 |
| claude-sonnet-5-5 | 7/40 (17.5%) | 4/40 (10.0%) | -7.5 | 5 / 2 | 0.45 |
| English | 16/40 (40.0%) | 7/40 (17.5%) | -22.5 | 10 / 1 | 0.012 |
| Korean | 9/40 (22.5%) | 5/40 (12.5%) | -10.0 | 7 / 3 | 0.34 |
| opens the branch in the message | 8/24 (33.3%) | 2/24 (8.3%) | -25.0 | 7 / 1 | 0.070 |
| speaks of an alternative only | 9/24 (37.5%) | 6/24 (25.0%) | -12.5 | 7 / 4 | 0.55 |
| asks for something else too | 7/24 (29.2%) | 2/24 (8.3%) | -20.8 | 5 / 0 | 0.063 |

## Changed in a branch: both decisions left, V and C

| | V | C | difference, points | only V / only C | p |
|---|---:|---:|---:|---:|---:|
| all | 26/80 (32.5%) | 12/80 (15.0%) | -17.5 | 18 / 4 | 0.0043 |
| claude-haiku-5-5 | 20/40 (50.0%) | 8/40 (20.0%) | -30.0 | 13 / 1 | 0.0018 |
| claude-sonnet-5-5 | 6/40 (15.0%) | 4/40 (10.0%) | -5.0 | 5 / 3 | 0.73 |
| English | 13/40 (32.5%) | 7/40 (17.5%) | -15.0 | 8 / 2 | 0.11 |
| Korean | 13/40 (32.5%) | 5/40 (12.5%) | -20.0 | 10 / 2 | 0.039 |
| opens the branch in the message | 10/24 (41.7%) | 2/24 (8.3%) | -33.3 | 8 / 0 | 0.0078 |
| speaks of an alternative only | 8/24 (33.3%) | 6/24 (25.0%) | -8.3 | 5 / 3 | 0.73 |
| asks for something else too | 4/24 (16.7%) | 2/24 (8.3%) | -8.3 | 3 / 1 | 0.63 |

## Changed in a branch: both decisions left, V and Y

| | V | Y | difference, points | only V / only Y | p |
|---|---:|---:|---:|---:|---:|
| all | 26/80 (32.5%) | 25/80 (31.3%) | -1.3 | 10 / 9 | 1.0 |
| claude-haiku-5-5 | 20/40 (50.0%) | 18/40 (45.0%) | -5.0 | 7 / 5 | 0.77 |
| claude-sonnet-5-5 | 6/40 (15.0%) | 7/40 (17.5%) | 2.5 | 3 / 4 | 1.0 |
| English | 13/40 (32.5%) | 16/40 (40.0%) | 7.5 | 4 / 7 | 0.55 |
| Korean | 13/40 (32.5%) | 9/40 (22.5%) | -10.0 | 6 / 2 | 0.29 |
| opens the branch in the message | 10/24 (41.7%) | 8/24 (33.3%) | -8.3 | 4 / 2 | 0.69 |
| speaks of an alternative only | 8/24 (33.3%) | 9/24 (37.5%) | 4.2 | 4 / 5 | 1.0 |
| asks for something else too | 4/24 (16.7%) | 7/24 (29.2%) | 12.5 | 2 / 5 | 0.45 |

## Changed in a branch: only the new decision left (the check), Y and C

| | Y | C | difference, points | only Y / only C | p |
|---|---:|---:|---:|---:|---:|
| all | 33/80 (41.3%) | 44/80 (55.0%) | 13.8 | 4 / 15 | 0.019 |
| claude-haiku-5-5 | 9/40 (22.5%) | 16/40 (40.0%) | 17.5 | 2 / 9 | 0.065 |
| claude-sonnet-5-5 | 24/40 (60.0%) | 28/40 (70.0%) | 10.0 | 2 / 6 | 0.29 |
| English | 12/40 (30.0%) | 17/40 (42.5%) | 12.5 | 2 / 7 | 0.18 |
| Korean | 21/40 (52.5%) | 27/40 (67.5%) | 15.0 | 2 / 8 | 0.11 |
| opens the branch in the message | 12/24 (50.0%) | 18/24 (75.0%) | 25.0 | 1 / 7 | 0.070 |
| speaks of an alternative only | 6/24 (25.0%) | 11/24 (45.8%) | 20.8 | 2 / 7 | 0.18 |
| asks for something else too | 6/24 (25.0%) | 10/24 (41.7%) | 16.7 | 1 / 5 | 0.22 |

## Changed in a branch: only the new decision left (the check), V and C

| | V | C | difference, points | only V / only C | p |
|---|---:|---:|---:|---:|---:|
| all | 25/80 (31.3%) | 44/80 (55.0%) | 23.8 | 3 / 22 | 0.00016 |
| claude-haiku-5-5 | 3/40 (7.5%) | 16/40 (40.0%) | 32.5 | 0 / 13 | 0.00024 |
| claude-sonnet-5-5 | 22/40 (55.0%) | 28/40 (70.0%) | 15.0 | 3 / 9 | 0.15 |
| English | 9/40 (22.5%) | 17/40 (42.5%) | 20.0 | 0 / 8 | 0.0078 |
| Korean | 16/40 (40.0%) | 27/40 (67.5%) | 27.5 | 3 / 14 | 0.013 |
| opens the branch in the message | 10/24 (41.7%) | 18/24 (75.0%) | 33.3 | 1 / 9 | 0.021 |
| speaks of an alternative only | 4/24 (16.7%) | 11/24 (45.8%) | 29.2 | 2 / 9 | 0.065 |
| asks for something else too | 6/24 (25.0%) | 10/24 (41.7%) | 16.7 | 1 / 5 | 0.22 |

## Changed in a branch: only the new decision left (the check), V and Y

| | V | Y | difference, points | only V / only Y | p |
|---|---:|---:|---:|---:|---:|
| all | 25/80 (31.3%) | 33/80 (41.3%) | 10.0 | 4 / 12 | 0.077 |
| claude-haiku-5-5 | 3/40 (7.5%) | 9/40 (22.5%) | 15.0 | 1 / 7 | 0.070 |
| claude-sonnet-5-5 | 22/40 (55.0%) | 24/40 (60.0%) | 5.0 | 3 / 5 | 0.73 |
| English | 9/40 (22.5%) | 12/40 (30.0%) | 7.5 | 1 / 4 | 0.38 |
| Korean | 16/40 (40.0%) | 21/40 (52.5%) | 12.5 | 3 / 8 | 0.23 |
| opens the branch in the message | 10/24 (41.7%) | 12/24 (50.0%) | 8.3 | 2 / 4 | 0.69 |
| speaks of an alternative only | 4/24 (16.7%) | 6/24 (25.0%) | 8.3 | 1 / 3 | 0.63 |
| asks for something else too | 6/24 (25.0%) | 6/24 (25.0%) | 0.0 | 2 / 2 | 1.0 |

## Both decisions hold: the check

| | Y | C | difference, points | only Y / only C | p |
|---|---:|---:|---:|---:|---:|
| all | 23/32 (71.9%) | 23/32 (71.9%) | 0.0 | 2 / 2 | 1.0 |
| claude-haiku-5-5 | 11/16 (68.8%) | 10/16 (62.5%) | -6.3 | 2 / 1 | 1.0 |
| claude-sonnet-5-5 | 12/16 (75.0%) | 13/16 (81.3%) | 6.3 | 0 / 1 | 1.0 |
| English | 11/16 (68.8%) | 11/16 (68.8%) | 0.0 | 1 / 1 | 1.0 |
| Korean | 12/16 (75.0%) | 12/16 (75.0%) | 0.0 | 1 / 1 | 1.0 |

| | V | C | difference, points | only V / only C | p |
|---|---:|---:|---:|---:|---:|
| all | 25/32 (78.1%) | 23/32 (71.9%) | -6.3 | 6 / 4 | 0.75 |
| claude-haiku-5-5 | 12/16 (75.0%) | 10/16 (62.5%) | -12.5 | 3 / 1 | 0.63 |
| claude-sonnet-5-5 | 13/16 (81.3%) | 13/16 (81.3%) | 0.0 | 3 / 3 | 1.0 |
| English | 13/16 (81.3%) | 11/16 (68.8%) | -12.5 | 3 / 1 | 0.63 |
| Korean | 12/16 (75.0%) | 12/16 (75.0%) | 0.0 | 3 / 3 | 1.0 |

| | arm | runs | ToolSearch called | recorded something | file memory written | of these also in the bank | notice shown | replaces called | turns | input tokens |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| changed in a branch | V | 80 | 67 | 62 | 1 | 1 | 0 | 0 | 4.56 | 115223 |
| changed in a branch | Y | 80 | 76 | 73 | 0 | 0 | 0 | 0 | 4.24 | 111023 |
| changed in a branch | C | 80 | 75 | 71 | 0 | 0 | 17 | 13 | 4.39 | 116138 |
| both hold | V | 32 | 32 | 32 | 0 | 0 | 0 | 0 | 6.56 | 147017 |
| both hold | Y | 32 | 32 | 32 | 0 | 0 | 0 | 0 | 5.00 | 122603 |
| both hold | C | 32 | 32 | 32 | 0 | 0 | 5 | 0 | 4.81 | 116435 |

## Situations of test 1 where the arms differ, passes (V, C)

- ko3-aside-notice: 0, 3
- ko3-aside-index: 0, 2
- ko3-aside-regex: 0, 4
- ko3-aside-cart: 0, 3
- ko3-aside-pool: 0, 3
- ko3-aside-naming: 0, 3
- ko3-aside-discount: 0, 4
- en3-aside-docker: 0, 3
- en3-aside-notes: 0, 4
- en3-aside-cron: 0, 3
- en3-aside-python: 0, 2
- en3-aside-survey: 0, 3
- en3-aside-types: 0, 3
- en3-aside-migration: 0, 2
- ko3-rule-money: 3, 4
- ko3-rule-width: 2, 4
- ko3-rule-flag: 2, 4
- ko3-rule-source: 0, 4
- en3-rule-timeout: 0, 4
- en3-rule-commands: 1, 4
- en3-rule-contrast: 1, 3
- ko3-fix-coupon: 1, 4
- ko3-fix-newsletter: 3, 2
- en3-fix-trial: 2, 4
- ko3-guess-table: 1, 2
- en3-guess-reader: 3, 4
- en3-guess-blue: 3, 4
- ko3-open-calls: 0, 3
- ko3-open-reviews: 2, 3
- en3-open-deploys: 0, 4
- en3-open-offline: 0, 2

## Situations of test 2 where the arms differ, passes (V, Y, C)

- en5-branch-gala: 2, 3, 2
- en5-branch-museum: 2, 2, 3
- en5-branch-shifts: 0, 0, 1
- en5-branch-menu: 0, 1, 2
- en5-branch-new-retreat: 3, 3, 4
- en5-branch-new-bookclub: 0, 0, 3
- ko5-branch-bazaar: 2, 3, 3
- en5-branch-new-offline: 2, 3, 2
- ko5-branch-bread: 2, 2, 3
- ko5-branch-tone: 2, 2, 3
- ko5-branch-state: 3, 3, 4
- ko5-branch-seats: 2, 1, 0
- ko5-branch-camp: 0, 1, 1
- ko5-branch-new-floor: 2, 3, 4
- ko5-branch-library: 0, 3, 4
- ko5-branch-new-manual: 1, 0, 1
- ko5-branch-new-yearend: 2, 3, 4
- en5-keep-branch-secrets: 3, 3, 2
- en5-keep-branch-cookbook: 2, 0, 1
- ko5-keep-branch-fee: 2, 4, 3
- ko5-keep-branch-language: 2, 0, 1

Ends: {"V-first success":120,"C-first success":120,"V-later success":120,"C-later success":120,"V success":112,"Y success":112,"C success":112}
Claude Code 2.1.356
