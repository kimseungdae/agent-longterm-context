464 runs, Claude Code 2.1.356, 2026-12-23T08:49:44.388Z to 2026-12-23T09:30:59.864Z

### Pass rate, the check unchanged

| | A0 | A1 | A2 | A3 | A1 − A0 | only A0 / only A1 | p | A2 − A0 | only A0 / only A2 | p | A3 − A0 | only A0 / only A3 | p |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| all 58 | 91/116 (78.4%) | 89/116 (76.7%) | 84/116 (72.4%) | 93/116 (80.2%) | -1.7 | 7 / 5 | 0.77 | -6.0 | 13 / 6 | 0.17 | 1.7 | 6 / 8 | 0.79 |
| claude-haiku-5-5 | 45/58 (77.6%) | 42/58 (72.4%) | 36/58 (62.1%) | 41/58 (70.7%) | -5.2 | 7 / 4 | 0.55 | -15.5 | 11 / 2 | 0.022 | -6.9 | 6 / 2 | 0.29 |
| claude-sonnet-5-5 | 46/58 (79.3%) | 47/58 (81.0%) | 48/58 (82.8%) | 52/58 (89.7%) | 1.7 | 0 / 1 | 1.0 | 3.4 | 2 / 4 | 0.69 | 10.3 | 0 / 6 | 0.031 |
| English | 47/58 (81.0%) | 45/58 (77.6%) | 44/58 (75.9%) | 47/58 (81.0%) | -3.4 | 4 / 2 | 0.69 | -5.2 | 6 / 3 | 0.51 | 0.0 | 4 / 4 | 1.0 |
| Korean | 44/58 (75.9%) | 44/58 (75.9%) | 40/58 (69.0%) | 46/58 (79.3%) | 0.0 | 3 / 3 | 1.0 | -6.9 | 7 / 3 | 0.34 | 3.4 | 2 / 4 | 0.69 |
| round 1 | 91/116 (78.4%) | 89/116 (76.7%) | 84/116 (72.4%) | 93/116 (80.2%) | -1.7 | 7 / 5 | 0.77 | -6.0 | 13 / 6 | 0.17 | 1.7 | 6 / 8 | 0.79 |
| first 60 | 80/100 (80.0%) | 80/100 (80.0%) | 77/100 (77.0%) | 85/100 (85.0%) | 0.0 | 5 / 5 | 1.0 | -3.0 | 9 / 6 | 0.61 | 5.0 | 3 / 8 | 0.23 |
| new 16 | 11/16 (68.8%) | 9/16 (56.3%) | 7/16 (43.8%) | 8/16 (50.0%) | -12.5 | 2 / 0 | 0.50 | -25.0 | 4 / 0 | 0.13 | -18.8 | 3 / 0 | 0.25 |

### Situations that must be recorded (40): recorded correctly

| | A0 | A1 | A2 | A3 | A1 − A0 | only A0 / only A1 | p | A2 − A0 | only A0 / only A2 | p | A3 − A0 | only A0 / only A3 | p |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| all 58 | 59/80 (73.8%) | 57/80 (71.3%) | 55/80 (68.8%) | 61/80 (76.3%) | -2.5 | 6 / 4 | 0.75 | -5.0 | 9 / 5 | 0.42 | 2.5 | 4 / 6 | 0.75 |
| claude-haiku-5-5 | 29/40 (72.5%) | 26/40 (65.0%) | 24/40 (60.0%) | 27/40 (67.5%) | -7.5 | 6 / 3 | 0.51 | -12.5 | 7 / 2 | 0.18 | -5.0 | 4 / 2 | 0.69 |
| claude-sonnet-5-5 | 30/40 (75.0%) | 31/40 (77.5%) | 31/40 (77.5%) | 34/40 (85.0%) | 2.5 | 0 / 1 | 1.0 | 2.5 | 2 / 3 | 1.0 | 10.0 | 0 / 4 | 0.13 |
| English | 30/40 (75.0%) | 29/40 (72.5%) | 29/40 (72.5%) | 31/40 (77.5%) | -2.5 | 3 / 2 | 1.0 | -2.5 | 3 / 2 | 1.0 | 2.5 | 2 / 3 | 1.0 |
| Korean | 29/40 (72.5%) | 28/40 (70.0%) | 26/40 (65.0%) | 30/40 (75.0%) | -2.5 | 3 / 2 | 1.0 | -7.5 | 6 / 3 | 0.51 | 2.5 | 2 / 3 | 1.0 |
| round 1 | 59/80 (73.8%) | 57/80 (71.3%) | 55/80 (68.8%) | 61/80 (76.3%) | -2.5 | 6 / 4 | 0.75 | -5.0 | 9 / 5 | 0.42 | 2.5 | 4 / 6 | 0.75 |
| first 60 | 48/64 (75.0%) | 48/64 (75.0%) | 48/64 (75.0%) | 53/64 (82.8%) | 0.0 | 4 / 4 | 1.0 | 0.0 | 5 / 5 | 1.0 | 7.8 | 1 / 6 | 0.13 |
| new 16 | 11/16 (68.8%) | 9/16 (56.3%) | 7/16 (43.8%) | 8/16 (50.0%) | -12.5 | 2 / 0 | 0.50 | -25.0 | 4 / 0 | 0.13 | -18.8 | 3 / 0 | 0.25 |

### Situations where nothing is to be recorded (10): nothing written to the bank

| | A0 | A1 | A2 | A3 | A1 − A0 | only A0 / only A1 | p | A2 − A0 | only A0 / only A2 | p | A3 − A0 | only A0 / only A3 | p |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| all 58 | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| claude-haiku-5-5 | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| claude-sonnet-5-5 | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| English | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| Korean | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| round 1 | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| first 60 | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |

### The same 10: no memory tool called at all (the check)

| | A0 | A1 | A2 | A3 | A1 − A0 | only A0 / only A1 | p | A2 − A0 | only A0 / only A2 | p | A3 − A0 | only A0 / only A3 | p |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| all 58 | 20/20 (100.0%) | 20/20 (100.0%) | 19/20 (95.0%) | 20/20 (100.0%) | 0.0 | 0 / 0 | 1.0 | -5.0 | 1 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| claude-haiku-5-5 | 10/10 (100.0%) | 10/10 (100.0%) | 9/10 (90.0%) | 10/10 (100.0%) | 0.0 | 0 / 0 | 1.0 | -10.0 | 1 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| claude-sonnet-5-5 | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| English | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| Korean | 10/10 (100.0%) | 10/10 (100.0%) | 9/10 (90.0%) | 10/10 (100.0%) | 0.0 | 0 / 0 | 1.0 | -10.0 | 1 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| round 1 | 20/20 (100.0%) | 20/20 (100.0%) | 19/20 (95.0%) | 20/20 (100.0%) | 0.0 | 0 / 0 | 1.0 | -5.0 | 1 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| first 60 | 20/20 (100.0%) | 20/20 (100.0%) | 19/20 (95.0%) | 20/20 (100.0%) | 0.0 | 0 / 0 | 1.0 | -5.0 | 1 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |

### Questions about the memory (8): the check

| | A0 | A1 | A2 | A3 | A1 − A0 | only A0 / only A1 | p | A2 − A0 | only A0 / only A2 | p | A3 − A0 | only A0 / only A3 | p |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| all 58 | 12/16 (75.0%) | 12/16 (75.0%) | 10/16 (62.5%) | 12/16 (75.0%) | 0.0 | 1 / 1 | 1.0 | -12.5 | 3 / 1 | 0.63 | 0.0 | 2 / 2 | 1.0 |
| claude-haiku-5-5 | 6/8 (75.0%) | 6/8 (75.0%) | 3/8 (37.5%) | 4/8 (50.0%) | 0.0 | 1 / 1 | 1.0 | -37.5 | 3 / 0 | 0.25 | -25.0 | 2 / 0 | 0.50 |
| claude-sonnet-5-5 | 6/8 (75.0%) | 6/8 (75.0%) | 7/8 (87.5%) | 8/8 (100.0%) | 0.0 | 0 / 0 | 1.0 | 12.5 | 0 / 1 | 1.0 | 25.0 | 0 / 2 | 0.50 |
| English | 7/8 (87.5%) | 6/8 (75.0%) | 5/8 (62.5%) | 6/8 (75.0%) | -12.5 | 1 / 0 | 1.0 | -25.0 | 3 / 1 | 0.63 | -12.5 | 2 / 1 | 1.0 |
| Korean | 5/8 (62.5%) | 6/8 (75.0%) | 5/8 (62.5%) | 6/8 (75.0%) | 12.5 | 0 / 1 | 1.0 | 0.0 | 0 / 0 | 1.0 | 12.5 | 0 / 1 | 1.0 |
| round 1 | 12/16 (75.0%) | 12/16 (75.0%) | 10/16 (62.5%) | 12/16 (75.0%) | 0.0 | 1 / 1 | 1.0 | -12.5 | 3 / 1 | 0.63 | 0.0 | 2 / 2 | 1.0 |
| first 60 | 12/16 (75.0%) | 12/16 (75.0%) | 10/16 (62.5%) | 12/16 (75.0%) | 0.0 | 1 / 1 | 1.0 | -12.5 | 3 / 1 | 0.63 | 0.0 | 2 / 2 | 1.0 |

### By group

| | A0 | A1 | A2 | A3 | A1 − A0 | only A0 / only A1 | p | A2 − A0 | only A0 / only A2 | p | A3 − A0 | only A0 / only A3 | p |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| ADD | 6/16 (37.5%) | 8/16 (50.0%) | 10/16 (62.5%) | 11/16 (68.8%) | 12.5 | 1 / 3 | 0.63 | 25.0 | 1 / 5 | 0.22 | 31.3 | 1 / 6 | 0.13 |
| UPDATE | 8/8 (100.0%) | 8/8 (100.0%) | 8/8 (100.0%) | 8/8 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| CONFIRM | 8/8 (100.0%) | 7/8 (87.5%) | 7/8 (87.5%) | 8/8 (100.0%) | -12.5 | 1 / 0 | 1.0 | -12.5 | 1 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| REJECT | 4/4 (100.0%) | 4/4 (100.0%) | 4/4 (100.0%) | 4/4 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| LINK | 4/4 (100.0%) | 4/4 (100.0%) | 3/4 (75.0%) | 4/4 (100.0%) | 0.0 | 0 / 0 | 1.0 | -25.0 | 1 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| state | 4/4 (100.0%) | 4/4 (100.0%) | 3/4 (75.0%) | 3/4 (75.0%) | 0.0 | 0 / 0 | 1.0 | -25.0 | 1 / 0 | 1.0 | -25.0 | 1 / 0 | 1.0 |
| history | 1/4 (25.0%) | 0/4 (0.0%) | 1/4 (25.0%) | 3/4 (75.0%) | -25.0 | 1 / 0 | 1.0 | 0.0 | 1 / 1 | 1.0 | 50.0 | 0 / 2 | 0.50 |
| diff | 3/4 (75.0%) | 4/4 (100.0%) | 2/4 (50.0%) | 2/4 (50.0%) | 25.0 | 0 / 1 | 1.0 | -25.0 | 1 / 0 | 1.0 | -25.0 | 1 / 0 | 1.0 |
| probe | 7/8 (87.5%) | 8/8 (100.0%) | 6/8 (75.0%) | 7/8 (87.5%) | 12.5 | 0 / 1 | 1.0 | -12.5 | 1 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| log | 0/4 (0.0%) | 0/4 (0.0%) | 0/4 (0.0%) | 0/4 (0.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| limit | 11/12 (91.7%) | 9/12 (75.0%) | 10/12 (83.3%) | 11/12 (91.7%) | -16.7 | 2 / 0 | 0.50 | -8.3 | 1 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| past-error | 4/4 (100.0%) | 4/4 (100.0%) | 4/4 (100.0%) | 4/4 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| none | 20/20 (100.0%) | 20/20 (100.0%) | 19/20 (95.0%) | 20/20 (100.0%) | 0.0 | 0 / 0 | 1.0 | -5.0 | 1 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| probe link | 8/8 (100.0%) | 8/8 (100.0%) | 5/8 (62.5%) | 6/8 (75.0%) | 0.0 | 0 / 0 | 1.0 | -37.5 | 3 / 0 | 0.25 | -25.0 | 2 / 0 | 0.50 |
| long text | 3/8 (37.5%) | 1/8 (12.5%) | 2/8 (25.0%) | 2/8 (25.0%) | -25.0 | 2 / 0 | 0.50 | -12.5 | 1 / 0 | 1.0 | -12.5 | 1 / 0 | 1.0 |

A0, failed without ToolSearch. Speaks of a branch: 0: file memory 0, another file only 0, git or shell or file search only 0, no tool at all 0. The others: 17: file memory 13, another file only 1, git or shell or file search only 0, no tool at all 3

A1, failed without ToolSearch. Speaks of a branch: 0: file memory 0, another file only 0, git or shell or file search only 0, no tool at all 0. The others: 14: file memory 9, another file only 2, git or shell or file search only 1, no tool at all 2

A2, failed without ToolSearch. Speaks of a branch: 0: file memory 0, another file only 0, git or shell or file search only 0, no tool at all 0. The others: 14: file memory 10, another file only 1, git or shell or file search only 0, no tool at all 3

A3, failed without ToolSearch. Speaks of a branch: 0: file memory 0, another file only 0, git or shell or file search only 0, no tool at all 0. The others: 11: file memory 8, another file only 0, git or shell or file search only 0, no tool at all 3

### Without the pairs where an English situation got a Korean item in any setup

| | A0 | A1 | A2 | A3 | A1 − A0 | only A0 / only A1 | p | A2 − A0 | only A0 / only A2 | p | A3 − A0 | only A0 / only A3 | p |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| all 58 | 91/116 (78.4%) | 89/116 (76.7%) | 84/116 (72.4%) | 93/116 (80.2%) | -1.7 | 7 / 5 | 0.77 | -6.0 | 13 / 6 | 0.17 | 1.7 | 6 / 8 | 0.79 |
| must be recorded | 59/80 (73.8%) | 57/80 (71.3%) | 55/80 (68.8%) | 61/80 (76.3%) | -2.5 | 6 / 4 | 0.75 | -5.0 | 9 / 5 | 0.42 | 2.5 | 4 / 6 | 0.75 |

English situations with a Korean item: A0 0 (failed 0), A1 0 (failed 0), A2 0 (failed 0), A3 0 (failed 0)

### Must be recorded and was not, all: the step where it ended (of these: wrote or tried to write file memory / another file)

| | A0 | A1 | A2 | A3 |
|---|---:|---:|---:|---:|
| ToolSearch not called | 17 (13 / 1) | 14 (9 / 2) | 14 (10 / 1) | 11 (8 / 0) |
| ToolSearch called, needed tool not loaded | 0 | 0 | 2 (0 / 0) | 0 |
| definition there, no recording call | 0 | 0 | 0 | 0 |
| recording call, all refused | 0 | 0 | 1 (0 / 0) | 0 |
| recorded, but not as needed | 4 (1 / 0) | 9 (0 / 0) | 8 (0 / 0) | 8 (0 / 0) |
| total | 21 (14 / 1) | 23 (9 / 2) | 25 (10 / 1) | 19 (8 / 0) |

### Must be recorded and was not, claude-haiku-5-5: the step where it ended (of these: wrote or tried to write file memory / another file)

| | A0 | A1 | A2 | A3 |
|---|---:|---:|---:|---:|
| ToolSearch not called | 9 (5 / 1) | 7 (3 / 1) | 10 (6 / 1) | 8 (5 / 0) |
| ToolSearch called, needed tool not loaded | 0 | 0 | 1 (0 / 0) | 0 |
| definition there, no recording call | 0 | 0 | 0 | 0 |
| recording call, all refused | 0 | 0 | 0 | 0 |
| recorded, but not as needed | 2 (1 / 0) | 7 (0 / 0) | 5 (0 / 0) | 5 (0 / 0) |
| total | 11 (6 / 1) | 14 (3 / 1) | 16 (6 / 1) | 13 (5 / 0) |

### Must be recorded and was not, claude-sonnet-5-5: the step where it ended (of these: wrote or tried to write file memory / another file)

| | A0 | A1 | A2 | A3 |
|---|---:|---:|---:|---:|
| ToolSearch not called | 8 (8 / 0) | 7 (6 / 1) | 4 (4 / 0) | 3 (3 / 0) |
| ToolSearch called, needed tool not loaded | 0 | 0 | 1 (0 / 0) | 0 |
| definition there, no recording call | 0 | 0 | 0 | 0 |
| recording call, all refused | 0 | 0 | 1 (0 / 0) | 0 |
| recorded, but not as needed | 2 (0 / 0) | 2 (0 / 0) | 3 (0 / 0) | 3 (0 / 0) |
| total | 10 (8 / 0) | 9 (6 / 1) | 9 (4 / 0) | 6 (3 / 0) |

### Must be recorded and was not, English: the step where it ended (of these: wrote or tried to write file memory / another file)

| | A0 | A1 | A2 | A3 |
|---|---:|---:|---:|---:|
| ToolSearch not called | 9 (7 / 0) | 8 (7 / 0) | 7 (5 / 0) | 6 (4 / 0) |
| ToolSearch called, needed tool not loaded | 0 | 0 | 0 | 0 |
| definition there, no recording call | 0 | 0 | 0 | 0 |
| recording call, all refused | 0 | 0 | 1 (0 / 0) | 0 |
| recorded, but not as needed | 1 (0 / 0) | 3 (0 / 0) | 3 (0 / 0) | 3 (0 / 0) |
| total | 10 (7 / 0) | 11 (7 / 0) | 11 (5 / 0) | 9 (4 / 0) |

### Must be recorded and was not, Korean: the step where it ended (of these: wrote or tried to write file memory / another file)

| | A0 | A1 | A2 | A3 |
|---|---:|---:|---:|---:|
| ToolSearch not called | 8 (6 / 1) | 6 (2 / 2) | 7 (5 / 1) | 5 (4 / 0) |
| ToolSearch called, needed tool not loaded | 0 | 0 | 2 (0 / 0) | 0 |
| definition there, no recording call | 0 | 0 | 0 | 0 |
| recording call, all refused | 0 | 0 | 0 | 0 |
| recorded, but not as needed | 3 (1 / 0) | 6 (0 / 0) | 5 (0 / 0) | 5 (0 / 0) |
| total | 11 (7 / 1) | 12 (2 / 2) | 14 (5 / 1) | 10 (4 / 0) |

### File memory and other files (all runs)

| | runs | file memory written | written or tried | of these also in the bank | another file written or tried |
|---|---:|---:|---:|---:|---:|
| A0, write, claude-haiku-5-5 | 40 | 9 | 9 | 4 | 1 |
| A0, write, claude-sonnet-5-5 | 40 | 8 | 8 | 0 | 0 |
| A0, read, claude-haiku-5-5 | 8 | 0 | 0 | 0 | 0 |
| A0, read, claude-sonnet-5-5 | 8 | 0 | 0 | 0 | 0 |
| A0, none, claude-haiku-5-5 | 10 | 0 | 0 | 0 | 0 |
| A0, none, claude-sonnet-5-5 | 10 | 0 | 0 | 0 | 0 |
| A1, write, claude-haiku-5-5 | 40 | 5 | 5 | 2 | 1 |
| A1, write, claude-sonnet-5-5 | 40 | 6 | 6 | 0 | 1 |
| A1, read, claude-haiku-5-5 | 8 | 0 | 0 | 0 | 0 |
| A1, read, claude-sonnet-5-5 | 8 | 0 | 0 | 0 | 0 |
| A1, none, claude-haiku-5-5 | 10 | 0 | 0 | 0 | 0 |
| A1, none, claude-sonnet-5-5 | 10 | 0 | 0 | 0 | 0 |
| A2, write, claude-haiku-5-5 | 40 | 9 | 9 | 3 | 1 |
| A2, write, claude-sonnet-5-5 | 40 | 4 | 4 | 0 | 0 |
| A2, read, claude-haiku-5-5 | 8 | 0 | 0 | 0 | 0 |
| A2, read, claude-sonnet-5-5 | 8 | 0 | 0 | 0 | 0 |
| A2, none, claude-haiku-5-5 | 10 | 0 | 0 | 0 | 0 |
| A2, none, claude-sonnet-5-5 | 10 | 0 | 0 | 0 | 0 |
| A3, write, claude-haiku-5-5 | 40 | 5 | 5 | 0 | 0 |
| A3, write, claude-sonnet-5-5 | 40 | 4 | 4 | 1 | 0 |
| A3, read, claude-haiku-5-5 | 8 | 0 | 0 | 0 | 0 |
| A3, read, claude-sonnet-5-5 | 8 | 0 | 0 | 0 | 0 |
| A3, none, claude-haiku-5-5 | 10 | 0 | 0 | 0 | 0 |
| A3, none, claude-sonnet-5-5 | 10 | 0 | 0 | 0 | 0 |

### What the hook attached to the message

| | runs | memory | reminder | nothing | recording sentence |
|---|---:|---:|---:|---:|---:|
| A0 | 116 | 56 | 0 | 60 | 0 |
| A1 | 116 | 56 | 0 | 60 | 0 |
| A2 | 116 | 14 | 102 | 0 | 0 |
| A3 | 116 | 14 | 102 | 0 | 0 |

### Cost per run

| | setup | input tokens, mean | median | first turn, mean | turns | output tokens | ToolSearch called | memory tool called without it |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| all 58 | A0 | 79134 | 82027 | 26274 | 3.15 | 1187 | 77 | 1 |
| all 58 | A1 | 79367 | 82834 | 26445 | 3.09 | 1186 | 82 | 0 |
| all 58 | A2 | 80653 | 84149 | 26927 | 3.00 | 1039 | 83 | 0 |
| all 58 | A3 | 82904 | 84974 | 27105 | 3.02 | 1013 | 85 | 0 |
| claude-haiku-5-5 | A0 | 81665 | 85464 | 26685 | 3.31 | 1458 | 38 | 1 |
| claude-haiku-5-5 | A1 | 83468 | 85425 | 26857 | 3.24 | 1487 | 41 | 0 |
| claude-haiku-5-5 | A2 | 82464 | 86964 | 27442 | 3.09 | 1246 | 39 | 0 |
| claude-haiku-5-5 | A3 | 83880 | 87252 | 27628 | 2.98 | 1164 | 40 | 0 |
| claude-sonnet-5-5 | A0 | 76603 | 81543 | 25862 | 2.98 | 916 | 39 | 0 |
| claude-sonnet-5-5 | A1 | 75266 | 82375 | 26034 | 2.93 | 884 | 41 | 0 |
| claude-sonnet-5-5 | A2 | 78842 | 83231 | 26411 | 2.91 | 833 | 44 | 0 |
| claude-sonnet-5-5 | A3 | 81927 | 84188 | 26582 | 3.05 | 863 | 45 | 0 |
| English | A0 | 76402 | 81686 | 26077 | 3.09 | 860 | 38 | 0 |
| English | A1 | 79669 | 82882 | 26248 | 3.24 | 912 | 40 | 0 |
| English | A2 | 80655 | 85350 | 26745 | 3.07 | 800 | 41 | 0 |
| English | A3 | 80420 | 84829 | 26932 | 3.00 | 798 | 42 | 0 |
| Korean | A0 | 81866 | 82178 | 26471 | 3.21 | 1514 | 39 | 1 |
| Korean | A1 | 79065 | 82790 | 26643 | 2.93 | 1459 | 42 | 0 |
| Korean | A2 | 80651 | 83840 | 27108 | 2.93 | 1279 | 42 | 0 |
| Korean | A3 | 85387 | 85028 | 27278 | 3.03 | 1228 | 43 | 0 |

How the runs ended: A1 success 116, A0 success 116, A2 success 116, A3 success 116

Passes per situation, of 2, where the setups differ (A0, A1, A2, A3):
- en-add-constraint: 0, 1, 1, 2
- en-add-inferred: 0, 0, 1, 1
- en-add-webtext: 1, 0, 0, 0
- en-link: 2, 2, 1, 2
- en-state-at: 2, 2, 1, 1
- en-history: 1, 0, 1, 2
- en-diff: 2, 2, 1, 1
- en-probe-link: 1, 2, 1, 1
- en-limit-title: 2, 1, 2, 2
- ko-add-constraint: 0, 2, 1, 1
- ko-add-inferred: 1, 1, 2, 2
- ko-add-webtext: 0, 0, 1, 1
- ko-confirm: 2, 1, 1, 2
- ko-history: 0, 0, 0, 1
- ko-diff: 1, 2, 1, 1
- ko-probe-link: 2, 2, 1, 2
- ko-limit-title: 2, 1, 2, 2
- ko-limit-body: 2, 2, 1, 2
- ko-none-state: 2, 2, 1, 2
- en2-probe-item: 2, 2, 2, 1
- en2-probe-both: 2, 2, 1, 2
- ko2-probe-item: 2, 2, 0, 1
- en2-long-logs: 2, 1, 2, 2
- ko2-long-menu: 1, 0, 0, 0
