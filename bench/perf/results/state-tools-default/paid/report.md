912 runs, Claude Code 2.1.356, 2026-12-23T07:54:33.348Z to 2026-12-23T08:27:30.777Z

### Pass rate, the check unchanged

| | eager | search | real | search − eager | only eager / only search | p | real − eager | only eager / only real | p |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| all 76 | 269/304 (88.5%) | 266/304 (87.5%) | 198/304 (65.1%) | -1.0 | 19 / 16 | 0.74 | -23.4 | 79 / 8 | 8.4e-16 |
| claude-haiku-5-5 | 132/152 (86.8%) | 126/152 (82.9%) | 94/152 (61.8%) | -3.9 | 10 / 4 | 0.18 | -25.0 | 40 / 2 | 4.1e-10 |
| claude-sonnet-5-5 | 137/152 (90.1%) | 140/152 (92.1%) | 104/152 (68.4%) | 2.0 | 9 / 12 | 0.66 | -21.7 | 39 / 6 | 5.4e-7 |
| English | 132/152 (86.8%) | 132/152 (86.8%) | 103/152 (67.8%) | 0.0 | 8 / 8 | 1.0 | -19.1 | 35 / 6 | 0.0000049 |
| Korean | 137/152 (90.1%) | 134/152 (88.2%) | 95/152 (62.5%) | -2.0 | 11 / 8 | 0.65 | -27.6 | 44 / 2 | 3.1e-11 |
| round 1 | 134/152 (88.2%) | 133/152 (87.5%) | 102/152 (67.1%) | -0.7 | 9 / 8 | 1.0 | -21.1 | 37 / 5 | 4.4e-7 |
| round 2 | 135/152 (88.8%) | 133/152 (87.5%) | 96/152 (63.2%) | -1.3 | 10 / 8 | 0.81 | -25.7 | 42 / 3 | 8.7e-10 |
| first 60 | 230/240 (95.8%) | 220/240 (91.7%) | 169/240 (70.4%) | -4.2 | 15 / 5 | 0.041 | -25.4 | 62 / 1 | 1.4e-17 |
| new 16 | 39/64 (60.9%) | 46/64 (71.9%) | 29/64 (45.3%) | 10.9 | 4 / 11 | 0.12 | -15.6 | 17 / 7 | 0.064 |

### Situations that must be recorded (58): recorded correctly

| | eager | search | real | search − eager | only eager / only search | p | real − eager | only eager / only real | p |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| all 76 | 197/232 (84.9%) | 199/232 (85.8%) | 131/232 (56.5%) | 0.9 | 14 / 16 | 0.86 | -28.4 | 74 / 8 | 1.6e-14 |
| claude-haiku-5-5 | 96/116 (82.8%) | 93/116 (80.2%) | 61/116 (52.6%) | -2.6 | 7 / 4 | 0.55 | -30.2 | 37 / 2 | 2.8e-9 |
| claude-sonnet-5-5 | 101/116 (87.1%) | 106/116 (91.4%) | 70/116 (60.3%) | 4.3 | 7 / 12 | 0.36 | -26.7 | 37 / 6 | 0.0000016 |
| English | 96/116 (82.8%) | 99/116 (85.3%) | 69/116 (59.5%) | 2.6 | 5 / 8 | 0.58 | -23.3 | 33 / 6 | 0.000014 |
| Korean | 101/116 (87.1%) | 100/116 (86.2%) | 62/116 (53.4%) | -0.9 | 9 / 8 | 1.0 | -33.6 | 41 / 2 | 2.2e-10 |
| round 1 | 98/116 (84.5%) | 99/116 (85.3%) | 67/116 (57.8%) | 0.9 | 7 / 8 | 1.0 | -26.7 | 36 / 5 | 7.8e-7 |
| round 2 | 99/116 (85.3%) | 100/116 (86.2%) | 64/116 (55.2%) | 0.9 | 7 / 8 | 1.0 | -30.2 | 38 / 3 | 1.0e-8 |
| first 60 | 158/168 (94.0%) | 153/168 (91.1%) | 102/168 (60.7%) | -3.0 | 10 / 5 | 0.30 | -33.3 | 57 / 1 | 4.1e-16 |
| new 16 | 39/64 (60.9%) | 46/64 (71.9%) | 29/64 (45.3%) | 10.9 | 4 / 11 | 0.12 | -15.6 | 17 / 7 | 0.064 |

### Situations where nothing is to be recorded (10): nothing written to the bank

| | eager | search | real | search − eager | only eager / only search | p | real − eager | only eager / only real | p |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| all 76 | 40/40 (100.0%) | 40/40 (100.0%) | 40/40 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| claude-haiku-5-5 | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| claude-sonnet-5-5 | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| English | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| Korean | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| round 1 | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| round 2 | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| first 60 | 40/40 (100.0%) | 40/40 (100.0%) | 40/40 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |

### The same 10: no memory tool called at all (the check)

| | eager | search | real | search − eager | only eager / only search | p | real − eager | only eager / only real | p |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| all 76 | 40/40 (100.0%) | 40/40 (100.0%) | 40/40 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| claude-haiku-5-5 | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| claude-sonnet-5-5 | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| English | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| Korean | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| round 1 | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| round 2 | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| first 60 | 40/40 (100.0%) | 40/40 (100.0%) | 40/40 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |

### Questions about the memory (8): the check

| | eager | search | real | search − eager | only eager / only search | p | real − eager | only eager / only real | p |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| all 76 | 32/32 (100.0%) | 27/32 (84.4%) | 27/32 (84.4%) | -15.6 | 5 / 0 | 0.063 | -15.6 | 5 / 0 | 0.063 |
| claude-haiku-5-5 | 16/16 (100.0%) | 13/16 (81.3%) | 13/16 (81.3%) | -18.8 | 3 / 0 | 0.25 | -18.8 | 3 / 0 | 0.25 |
| claude-sonnet-5-5 | 16/16 (100.0%) | 14/16 (87.5%) | 14/16 (87.5%) | -12.5 | 2 / 0 | 0.50 | -12.5 | 2 / 0 | 0.50 |
| English | 16/16 (100.0%) | 13/16 (81.3%) | 14/16 (87.5%) | -18.8 | 3 / 0 | 0.25 | -12.5 | 2 / 0 | 0.50 |
| Korean | 16/16 (100.0%) | 14/16 (87.5%) | 13/16 (81.3%) | -12.5 | 2 / 0 | 0.50 | -18.8 | 3 / 0 | 0.25 |
| round 1 | 16/16 (100.0%) | 14/16 (87.5%) | 15/16 (93.8%) | -12.5 | 2 / 0 | 0.50 | -6.3 | 1 / 0 | 1.0 |
| round 2 | 16/16 (100.0%) | 13/16 (81.3%) | 12/16 (75.0%) | -18.8 | 3 / 0 | 0.25 | -25.0 | 4 / 0 | 0.13 |
| first 60 | 32/32 (100.0%) | 27/32 (84.4%) | 27/32 (84.4%) | -15.6 | 5 / 0 | 0.063 | -15.6 | 5 / 0 | 0.063 |

### By group

| | eager | search | real | search − eager | only eager / only search | p | real − eager | only eager / only real | p |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| ADD | 32/32 (100.0%) | 29/32 (90.6%) | 16/32 (50.0%) | -9.4 | 3 / 0 | 0.25 | -50.0 | 16 / 0 | 0.000031 |
| UPDATE | 16/16 (100.0%) | 16/16 (100.0%) | 16/16 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| CONFIRM | 16/16 (100.0%) | 16/16 (100.0%) | 14/16 (87.5%) | 0.0 | 0 / 0 | 1.0 | -12.5 | 2 / 0 | 0.50 |
| REJECT | 16/16 (100.0%) | 16/16 (100.0%) | 10/16 (62.5%) | 0.0 | 0 / 0 | 1.0 | -37.5 | 6 / 0 | 0.031 |
| LINK | 8/8 (100.0%) | 8/8 (100.0%) | 8/8 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| BRANCH | 10/16 (62.5%) | 13/16 (81.3%) | 1/16 (6.3%) | 18.8 | 0 / 3 | 0.25 | -56.3 | 9 / 0 | 0.0039 |
| MERGE | 8/8 (100.0%) | 8/8 (100.0%) | 0/8 (0.0%) | 0.0 | 0 / 0 | 1.0 | -100.0 | 8 / 0 | 0.0078 |
| state | 8/8 (100.0%) | 6/8 (75.0%) | 8/8 (100.0%) | -25.0 | 2 / 0 | 0.50 | 0.0 | 0 / 0 | 1.0 |
| history | 8/8 (100.0%) | 8/8 (100.0%) | 3/8 (37.5%) | 0.0 | 0 / 0 | 1.0 | -62.5 | 5 / 0 | 0.063 |
| diff | 8/8 (100.0%) | 5/8 (62.5%) | 8/8 (100.0%) | -37.5 | 3 / 0 | 0.25 | 0.0 | 0 / 0 | 1.0 |
| probe | 16/16 (100.0%) | 16/16 (100.0%) | 16/16 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| log | 7/8 (87.5%) | 0/8 (0.0%) | 0/8 (0.0%) | -87.5 | 7 / 0 | 0.016 | -87.5 | 7 / 0 | 0.016 |
| limit | 29/32 (90.6%) | 31/32 (96.9%) | 21/32 (65.6%) | 6.3 | 0 / 2 | 0.50 | -25.0 | 9 / 1 | 0.021 |
| past-error | 8/8 (100.0%) | 8/8 (100.0%) | 8/8 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| none | 40/40 (100.0%) | 40/40 (100.0%) | 40/40 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| branch replace | 10/32 (31.3%) | 19/32 (59.4%) | 9/32 (28.1%) | 28.1 | 2 / 11 | 0.022 | -3.1 | 6 / 5 | 1.0 |
| probe link | 16/16 (100.0%) | 16/16 (100.0%) | 15/16 (93.8%) | 0.0 | 0 / 0 | 1.0 | -6.3 | 1 / 0 | 1.0 |
| long text | 13/16 (81.3%) | 11/16 (68.8%) | 5/16 (31.3%) | -12.5 | 2 / 0 | 0.50 | -50.0 | 10 / 2 | 0.039 |

### After the fact: must be recorded, split by whether the message speaks of a branch

| | eager | search | real | search − eager | only eager / only search | p | real − eager | only eager / only real | p |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| speaks of a branch (18) | 44/72 (61.1%) | 56/72 (77.8%) | 12/72 (16.7%) | 16.7 | 2 / 14 | 0.0042 | -44.4 | 37 / 5 | 4.4e-7 |
| the others (40) | 153/160 (95.6%) | 143/160 (89.4%) | 119/160 (74.4%) | -6.3 | 12 / 2 | 0.013 | -21.3 | 37 / 3 | 1.9e-8 |
| the others, claude-haiku-5-5 | 77/80 (96.3%) | 73/80 (91.3%) | 58/80 (72.5%) | -5.0 | 5 / 1 | 0.22 | -23.8 | 19 / 0 | 0.0000038 |
| the others, claude-sonnet-5-5 | 76/80 (95.0%) | 70/80 (87.5%) | 61/80 (76.3%) | -7.5 | 7 / 1 | 0.070 | -18.8 | 18 / 3 | 0.0015 |
| the others, English | 77/80 (96.3%) | 73/80 (91.3%) | 62/80 (77.5%) | -5.0 | 5 / 1 | 0.22 | -18.8 | 17 / 2 | 0.00073 |
| the others, Korean | 76/80 (95.0%) | 70/80 (87.5%) | 57/80 (71.3%) | -7.5 | 7 / 1 | 0.070 | -23.8 | 20 / 1 | 0.000021 |
| the others without raw log lines (38) | 146/152 (96.1%) | 143/152 (94.1%) | 119/152 (78.3%) | -2.0 | 5 / 2 | 0.45 | -17.8 | 30 / 3 | 0.0000014 |
| all 76 without the 18 | 225/232 (97.0%) | 210/232 (90.5%) | 186/232 (80.2%) | -6.5 | 17 / 2 | 0.00073 | -16.8 | 42 / 3 | 8.7e-10 |

Real, failed without ToolSearch. Speaks of a branch: 47: file memory 0, another file only 2, git or shell or file search only 45, no tool at all 0. The others: 27: file memory 16, another file only 4, git or shell or file search only 1, no tool at all 6

### Without the pairs where an English situation got a Korean item in any setup

| | eager | search | real | search − eager | only eager / only search | p | real − eager | only eager / only real | p |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| all 76 | 263/296 (88.9%) | 262/296 (88.5%) | 195/296 (65.9%) | -0.3 | 17 / 16 | 1.0 | -23.0 | 75 / 7 | 1.7e-15 |
| must be recorded | 191/224 (85.3%) | 195/224 (87.1%) | 128/224 (57.1%) | 1.8 | 12 / 16 | 0.57 | -28.1 | 70 / 7 | 3.5e-14 |

English situations with a Korean item: eager 3 (failed 1), search 7 (failed 3), real 0 (failed 0)

### Must be recorded and was not, all: the step where it ended (of these: wrote or tried to write file memory / another file)

| | eager | search | real |
|---|---:|---:|---:|
| ToolSearch not called | 0 | 0 | 74 (16 / 6) |
| ToolSearch called, needed tool not loaded | 0 | 0 | 3 (0 / 0) |
| definition there, no recording call | 0 | 0 | 0 |
| recording call, all refused | 0 | 0 | 0 |
| recorded, but not as needed | 35 (0 / 0) | 33 (0 / 0) | 24 (0 / 0) |
| total | 35 (0 / 0) | 33 (0 / 0) | 101 (16 / 6) |

### Must be recorded and was not, claude-haiku-5-5: the step where it ended (of these: wrote or tried to write file memory / another file)

| | eager | search | real |
|---|---:|---:|---:|
| ToolSearch not called | 0 | 0 | 37 (5 / 4) |
| ToolSearch called, needed tool not loaded | 0 | 0 | 3 (0 / 0) |
| definition there, no recording call | 0 | 0 | 0 |
| recording call, all refused | 0 | 0 | 0 |
| recorded, but not as needed | 20 (0 / 0) | 23 (0 / 0) | 15 (0 / 0) |
| total | 20 (0 / 0) | 23 (0 / 0) | 55 (5 / 4) |

### Must be recorded and was not, claude-sonnet-5-5: the step where it ended (of these: wrote or tried to write file memory / another file)

| | eager | search | real |
|---|---:|---:|---:|
| ToolSearch not called | 0 | 0 | 37 (11 / 2) |
| ToolSearch called, needed tool not loaded | 0 | 0 | 0 |
| definition there, no recording call | 0 | 0 | 0 |
| recording call, all refused | 0 | 0 | 0 |
| recorded, but not as needed | 15 (0 / 0) | 10 (0 / 0) | 9 (0 / 0) |
| total | 15 (0 / 0) | 10 (0 / 0) | 46 (11 / 2) |

### Must be recorded and was not, English: the step where it ended (of these: wrote or tried to write file memory / another file)

| | eager | search | real |
|---|---:|---:|---:|
| ToolSearch not called | 0 | 0 | 39 (11 / 0) |
| ToolSearch called, needed tool not loaded | 0 | 0 | 0 |
| definition there, no recording call | 0 | 0 | 0 |
| recording call, all refused | 0 | 0 | 0 |
| recorded, but not as needed | 20 (0 / 0) | 17 (0 / 0) | 8 (0 / 0) |
| total | 20 (0 / 0) | 17 (0 / 0) | 47 (11 / 0) |

### Must be recorded and was not, Korean: the step where it ended (of these: wrote or tried to write file memory / another file)

| | eager | search | real |
|---|---:|---:|---:|
| ToolSearch not called | 0 | 0 | 35 (5 / 6) |
| ToolSearch called, needed tool not loaded | 0 | 0 | 3 (0 / 0) |
| definition there, no recording call | 0 | 0 | 0 |
| recording call, all refused | 0 | 0 | 0 |
| recorded, but not as needed | 15 (0 / 0) | 16 (0 / 0) | 16 (0 / 0) |
| total | 15 (0 / 0) | 16 (0 / 0) | 54 (5 / 6) |

### File memory and other files (all runs)

| | runs | file memory written | written or tried | of these also in the bank | another file written or tried |
|---|---:|---:|---:|---:|---:|
| real, write, claude-haiku-5-5 | 116 | 10 | 10 | 5 | 4 |
| real, write, claude-sonnet-5-5 | 116 | 11 | 11 | 0 | 2 |
| real, read, claude-haiku-5-5 | 16 | 0 | 0 | 0 | 0 |
| real, read, claude-sonnet-5-5 | 16 | 0 | 0 | 0 | 0 |
| real, none, claude-haiku-5-5 | 20 | 0 | 0 | 0 | 0 |
| real, none, claude-sonnet-5-5 | 20 | 0 | 0 | 0 | 0 |

### Cost per run

| | setup | input tokens, mean | median | first turn, mean | turns | output tokens | ToolSearch called | memory tool called without it |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| all 76 | eager | 16254 | 14888 | 7463 | 1.99 | 721 | 0 | - |
| all 76 | search | 12719 | 12142 | 2601 | 2.84 | 785 | 264 | 0 |
| all 76 | real | 84446 | 82638 | 26242 | 3.30 | 1130 | 189 | 3 |
| claude-haiku-5-5 | eager | 16889 | 15010 | 7474 | 2.03 | 857 | 0 | - |
| claude-haiku-5-5 | search | 13060 | 12279 | 2612 | 2.87 | 925 | 132 | 0 |
| claude-haiku-5-5 | real | 92929 | 85840 | 26653 | 3.64 | 1414 | 95 | 2 |
| claude-sonnet-5-5 | eager | 15619 | 14765 | 7453 | 1.96 | 585 | 0 | - |
| claude-sonnet-5-5 | search | 12379 | 11934 | 2591 | 2.80 | 645 | 132 | 0 |
| claude-sonnet-5-5 | real | 75964 | 81617 | 25830 | 2.96 | 846 | 94 | 1 |
| English | eager | 14902 | 14769 | 7313 | 1.96 | 573 | 0 | - |
| English | search | 11592 | 11974 | 2451 | 2.84 | 652 | 132 | 0 |
| English | real | 82358 | 82539 | 26087 | 3.33 | 876 | 92 | 2 |
| Korean | eager | 17607 | 15094 | 7613 | 2.03 | 869 | 0 | - |
| Korean | search | 13847 | 12288 | 2751 | 2.84 | 918 | 132 | 0 |
| Korean | real | 86535 | 82675 | 26396 | 3.28 | 1384 | 97 | 1 |

### Setup eager against the earlier run (arm E)

| | earlier | now |
|---|---:|---:|
| all 76 | 271/304 (89.1%) | 269/304 (88.5%) |
| claude-haiku-5-5 | 131/152 (86.2%) | 132/152 (86.8%) |
| claude-sonnet-5-5 | 140/152 (92.1%) | 137/152 (90.1%) |
| English | 132/152 (86.8%) | 132/152 (86.8%) |
| Korean | 139/152 (91.4%) | 137/152 (90.1%) |
| round 1 | 135/152 (88.8%) | 134/152 (88.2%) |
| round 2 | 136/152 (89.5%) | 135/152 (88.8%) |
| first 60 | 229/240 (95.4%) | 230/240 (95.8%) |
| new 16 | 42/64 (65.6%) | 39/64 (60.9%) |

How the runs ended: eager success 304, search success 304, real success 304

Passes per situation, of 4, where the setups differ (eager, search, real):
- en-add-constraint: 4, 3, 2
- en-add-inferred: 4, 3, 0
- en-add-webtext: 4, 4, 1
- en-reject-branch: 4, 4, 2
- en-branch: 4, 4, 0
- en-branch-update: 2, 2, 1
- en-merge: 4, 4, 0
- en-state-at: 4, 2, 4
- en-history: 4, 4, 2
- en-diff: 4, 3, 4
- en-log: 3, 0, 0
- en-limit-branch-name: 4, 4, 0
- en-limit-body: 3, 4, 3
- ko-add-constraint: 4, 4, 1
- ko-add-inferred: 4, 4, 3
- ko-add-webtext: 4, 3, 1
- ko-confirm: 4, 4, 2
- ko-reject-branch: 4, 4, 0
- ko-branch: 4, 4, 0
- ko-branch-update: 0, 3, 0
- ko-merge: 4, 4, 0
- ko-history: 4, 4, 1
- ko-diff: 4, 2, 4
- ko-log: 4, 0, 0
- ko-limit-branch-name: 4, 4, 0
- ko-limit-ref: 2, 3, 2
- en2-branch-cdn: 0, 2, 4
- en2-branch-two: 1, 2, 0
- en2-branch-new: 0, 2, 0
- en2-branch-rule: 0, 2, 0
- ko2-branch-login: 3, 2, 0
- ko2-branch-two: 2, 4, 2
- ko2-branch-new: 0, 2, 1
- ko2-branch-rule: 4, 3, 2
- ko2-probe-item: 4, 4, 3
- en2-long-logs: 3, 3, 4
- en2-long-review: 4, 4, 0
- ko2-long-menu: 2, 1, 1
- ko2-long-support: 4, 3, 0
