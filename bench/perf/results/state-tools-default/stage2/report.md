580 runs, Claude Code 2.1.356, 2026-12-23T09:34:18.616Z to 2026-12-23T11:44:14.931Z

### Pass rate, the check unchanged

| | V | X | XN | Y | YL | X − V | only V / only X | p | XN − V | only V / only XN | p | Y − V | only V / only Y | p | YL − V | only V / only YL | p |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| all 58 | 90/116 (77.6%) | 93/116 (80.2%) | 91/116 (78.4%) | 103/116 (88.8%) | 106/116 (91.4%) | 2.6 | 7 / 10 | 0.63 | 0.9 | 7 / 8 | 1.0 | 11.2 | 6 / 19 | 0.015 | 13.8 | 2 / 18 | 0.00040 |
| claude-haiku-5-5 | 38/58 (65.5%) | 40/58 (69.0%) | 41/58 (70.7%) | 48/58 (82.8%) | 50/58 (86.2%) | 3.4 | 5 / 7 | 0.77 | 5.2 | 3 / 6 | 0.51 | 17.2 | 4 / 14 | 0.031 | 20.7 | 1 / 13 | 0.0018 |
| claude-sonnet-5-5 | 52/58 (89.7%) | 53/58 (91.4%) | 50/58 (86.2%) | 55/58 (94.8%) | 56/58 (96.6%) | 1.7 | 2 / 3 | 1.0 | -3.4 | 4 / 2 | 0.69 | 5.2 | 2 / 5 | 0.45 | 6.9 | 1 / 5 | 0.22 |
| English | 46/58 (79.3%) | 48/58 (82.8%) | 45/58 (77.6%) | 54/58 (93.1%) | 54/58 (93.1%) | 3.4 | 3 / 5 | 0.73 | -1.7 | 4 / 3 | 1.0 | 13.8 | 1 / 9 | 0.021 | 13.8 | 1 / 9 | 0.021 |
| Korean | 44/58 (75.9%) | 45/58 (77.6%) | 46/58 (79.3%) | 49/58 (84.5%) | 52/58 (89.7%) | 1.7 | 4 / 5 | 1.0 | 3.4 | 3 / 5 | 0.73 | 8.6 | 5 / 10 | 0.30 | 13.8 | 1 / 9 | 0.021 |
| round 1 | 90/116 (77.6%) | 93/116 (80.2%) | 91/116 (78.4%) | 103/116 (88.8%) | 106/116 (91.4%) | 2.6 | 7 / 10 | 0.63 | 0.9 | 7 / 8 | 1.0 | 11.2 | 6 / 19 | 0.015 | 13.8 | 2 / 18 | 0.00040 |
| first 60 | 81/100 (81.0%) | 83/100 (83.0%) | 83/100 (83.0%) | 91/100 (91.0%) | 93/100 (93.0%) | 2.0 | 3 / 5 | 0.73 | 2.0 | 3 / 5 | 0.73 | 10.0 | 4 / 14 | 0.031 | 12.0 | 1 / 13 | 0.0018 |
| new 16 | 9/16 (56.3%) | 10/16 (62.5%) | 8/16 (50.0%) | 12/16 (75.0%) | 13/16 (81.3%) | 6.3 | 4 / 5 | 1.0 | -6.3 | 4 / 3 | 1.0 | 18.8 | 2 / 5 | 0.45 | 25.0 | 1 / 5 | 0.22 |

### Situations that must be recorded (40): recorded correctly

| | V | X | XN | Y | YL | X − V | only V / only X | p | XN − V | only V / only XN | p | Y − V | only V / only Y | p | YL − V | only V / only YL | p |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| all 58 | 58/80 (72.5%) | 62/80 (77.5%) | 60/80 (75.0%) | 71/80 (88.8%) | 74/80 (92.5%) | 5.0 | 6 / 10 | 0.45 | 2.5 | 6 / 8 | 0.79 | 16.3 | 5 / 18 | 0.011 | 20.0 | 1 / 17 | 0.00014 |
| claude-haiku-5-5 | 24/40 (60.0%) | 27/40 (67.5%) | 28/40 (70.0%) | 34/40 (85.0%) | 36/40 (90.0%) | 7.5 | 4 / 7 | 0.55 | 10.0 | 2 / 6 | 0.29 | 25.0 | 3 / 13 | 0.021 | 30.0 | 0 / 12 | 0.00049 |
| claude-sonnet-5-5 | 34/40 (85.0%) | 35/40 (87.5%) | 32/40 (80.0%) | 37/40 (92.5%) | 38/40 (95.0%) | 2.5 | 2 / 3 | 1.0 | -5.0 | 4 / 2 | 0.69 | 7.5 | 2 / 5 | 0.45 | 10.0 | 1 / 5 | 0.22 |
| English | 30/40 (75.0%) | 33/40 (82.5%) | 30/40 (75.0%) | 38/40 (95.0%) | 38/40 (95.0%) | 7.5 | 2 / 5 | 0.45 | 0.0 | 3 / 3 | 1.0 | 20.0 | 0 / 8 | 0.0078 | 20.0 | 0 / 8 | 0.0078 |
| Korean | 28/40 (70.0%) | 29/40 (72.5%) | 30/40 (75.0%) | 33/40 (82.5%) | 36/40 (90.0%) | 2.5 | 4 / 5 | 1.0 | 5.0 | 3 / 5 | 0.73 | 12.5 | 5 / 10 | 0.30 | 20.0 | 1 / 9 | 0.021 |
| round 1 | 58/80 (72.5%) | 62/80 (77.5%) | 60/80 (75.0%) | 71/80 (88.8%) | 74/80 (92.5%) | 5.0 | 6 / 10 | 0.45 | 2.5 | 6 / 8 | 0.79 | 16.3 | 5 / 18 | 0.011 | 20.0 | 1 / 17 | 0.00014 |
| first 60 | 49/64 (76.6%) | 52/64 (81.3%) | 52/64 (81.3%) | 59/64 (92.2%) | 61/64 (95.3%) | 4.7 | 2 / 5 | 0.45 | 4.7 | 2 / 5 | 0.45 | 15.6 | 3 / 13 | 0.021 | 18.8 | 0 / 12 | 0.00049 |
| new 16 | 9/16 (56.3%) | 10/16 (62.5%) | 8/16 (50.0%) | 12/16 (75.0%) | 13/16 (81.3%) | 6.3 | 4 / 5 | 1.0 | -6.3 | 4 / 3 | 1.0 | 18.8 | 2 / 5 | 0.45 | 25.0 | 1 / 5 | 0.22 |

### Situations where nothing is to be recorded (10): nothing written to the bank

| | V | X | XN | Y | YL | X − V | only V / only X | p | XN − V | only V / only XN | p | Y − V | only V / only Y | p | YL − V | only V / only YL | p |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| all 58 | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| claude-haiku-5-5 | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| claude-sonnet-5-5 | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| English | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| Korean | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| round 1 | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| first 60 | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |

### The same 10: no memory tool called at all (the check)

| | V | X | XN | Y | YL | X − V | only V / only X | p | XN − V | only V / only XN | p | Y − V | only V / only Y | p | YL − V | only V / only YL | p |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| all 58 | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| claude-haiku-5-5 | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| claude-sonnet-5-5 | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| English | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| Korean | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 10/10 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| round 1 | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| first 60 | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |

### Questions about the memory (8): the check

| | V | X | XN | Y | YL | X − V | only V / only X | p | XN − V | only V / only XN | p | Y − V | only V / only Y | p | YL − V | only V / only YL | p |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| all 58 | 12/16 (75.0%) | 11/16 (68.8%) | 11/16 (68.8%) | 12/16 (75.0%) | 12/16 (75.0%) | -6.3 | 1 / 0 | 1.0 | -6.3 | 1 / 0 | 1.0 | 0.0 | 1 / 1 | 1.0 | 0.0 | 1 / 1 | 1.0 |
| claude-haiku-5-5 | 4/8 (50.0%) | 3/8 (37.5%) | 3/8 (37.5%) | 4/8 (50.0%) | 4/8 (50.0%) | -12.5 | 1 / 0 | 1.0 | -12.5 | 1 / 0 | 1.0 | 0.0 | 1 / 1 | 1.0 | 0.0 | 1 / 1 | 1.0 |
| claude-sonnet-5-5 | 8/8 (100.0%) | 8/8 (100.0%) | 8/8 (100.0%) | 8/8 (100.0%) | 8/8 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| English | 6/8 (75.0%) | 5/8 (62.5%) | 5/8 (62.5%) | 6/8 (75.0%) | 6/8 (75.0%) | -12.5 | 1 / 0 | 1.0 | -12.5 | 1 / 0 | 1.0 | 0.0 | 1 / 1 | 1.0 | 0.0 | 1 / 1 | 1.0 |
| Korean | 6/8 (75.0%) | 6/8 (75.0%) | 6/8 (75.0%) | 6/8 (75.0%) | 6/8 (75.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| round 1 | 12/16 (75.0%) | 11/16 (68.8%) | 11/16 (68.8%) | 12/16 (75.0%) | 12/16 (75.0%) | -6.3 | 1 / 0 | 1.0 | -6.3 | 1 / 0 | 1.0 | 0.0 | 1 / 1 | 1.0 | 0.0 | 1 / 1 | 1.0 |
| first 60 | 12/16 (75.0%) | 11/16 (68.8%) | 11/16 (68.8%) | 12/16 (75.0%) | 12/16 (75.0%) | -6.3 | 1 / 0 | 1.0 | -6.3 | 1 / 0 | 1.0 | 0.0 | 1 / 1 | 1.0 | 0.0 | 1 / 1 | 1.0 |

### By group

| | V | X | XN | Y | YL | X − V | only V / only X | p | XN − V | only V / only XN | p | Y − V | only V / only Y | p | YL − V | only V / only YL | p |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| ADD | 10/16 (62.5%) | 12/16 (75.0%) | 13/16 (81.3%) | 13/16 (81.3%) | 14/16 (87.5%) | 12.5 | 1 / 3 | 0.63 | 18.8 | 0 / 3 | 0.25 | 18.8 | 1 / 4 | 0.38 | 25.0 | 0 / 4 | 0.13 |
| UPDATE | 8/8 (100.0%) | 8/8 (100.0%) | 8/8 (100.0%) | 8/8 (100.0%) | 8/8 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| CONFIRM | 6/8 (75.0%) | 8/8 (100.0%) | 6/8 (75.0%) | 8/8 (100.0%) | 8/8 (100.0%) | 25.0 | 0 / 2 | 0.50 | 0.0 | 1 / 1 | 1.0 | 25.0 | 0 / 2 | 0.50 | 25.0 | 0 / 2 | 0.50 |
| REJECT | 4/4 (100.0%) | 4/4 (100.0%) | 4/4 (100.0%) | 4/4 (100.0%) | 4/4 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| LINK | 4/4 (100.0%) | 4/4 (100.0%) | 3/4 (75.0%) | 4/4 (100.0%) | 4/4 (100.0%) | 0.0 | 0 / 0 | 1.0 | -25.0 | 1 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| state | 3/4 (75.0%) | 3/4 (75.0%) | 3/4 (75.0%) | 3/4 (75.0%) | 3/4 (75.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| history | 2/4 (50.0%) | 2/4 (50.0%) | 2/4 (50.0%) | 3/4 (75.0%) | 3/4 (75.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 25.0 | 0 / 1 | 1.0 | 25.0 | 0 / 1 | 1.0 |
| diff | 3/4 (75.0%) | 2/4 (50.0%) | 2/4 (50.0%) | 2/4 (50.0%) | 2/4 (50.0%) | -25.0 | 1 / 0 | 1.0 | -25.0 | 1 / 0 | 1.0 | -25.0 | 1 / 0 | 1.0 | -25.0 | 1 / 0 | 1.0 |
| probe | 6/8 (75.0%) | 6/8 (75.0%) | 7/8 (87.5%) | 8/8 (100.0%) | 8/8 (100.0%) | 0.0 | 0 / 0 | 1.0 | 12.5 | 0 / 1 | 1.0 | 25.0 | 0 / 2 | 0.50 | 25.0 | 0 / 2 | 0.50 |
| log | 0/4 (0.0%) | 0/4 (0.0%) | 0/4 (0.0%) | 4/4 (100.0%) | 4/4 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 100.0 | 0 / 4 | 0.13 | 100.0 | 0 / 4 | 0.13 |
| limit | 11/12 (91.7%) | 10/12 (83.3%) | 11/12 (91.7%) | 10/12 (83.3%) | 11/12 (91.7%) | -8.3 | 1 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | -8.3 | 2 / 1 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| past-error | 4/4 (100.0%) | 4/4 (100.0%) | 4/4 (100.0%) | 4/4 (100.0%) | 4/4 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| none | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 | 0.0 | 0 / 0 | 1.0 |
| probe link | 5/8 (62.5%) | 5/8 (62.5%) | 4/8 (50.0%) | 7/8 (87.5%) | 8/8 (100.0%) | 0.0 | 2 / 2 | 1.0 | -12.5 | 2 / 1 | 1.0 | 25.0 | 0 / 2 | 0.50 | 37.5 | 0 / 3 | 0.25 |
| long text | 4/8 (50.0%) | 5/8 (62.5%) | 4/8 (50.0%) | 5/8 (62.5%) | 5/8 (62.5%) | 12.5 | 2 / 3 | 1.0 | 0.0 | 2 / 2 | 1.0 | 12.5 | 2 / 3 | 1.0 | 12.5 | 1 / 2 | 1.0 |

V, failed without ToolSearch. Speaks of a branch: 0: file memory 0, another file only 0, git or shell or file search only 0, no tool at all 0. The others: 14: file memory 9, another file only 0, git or shell or file search only 0, no tool at all 5

X, failed without ToolSearch. Speaks of a branch: 0: file memory 0, another file only 0, git or shell or file search only 0, no tool at all 0. The others: 5: file memory 1, another file only 0, git or shell or file search only 0, no tool at all 4

XN, failed without ToolSearch. Speaks of a branch: 0: file memory 0, another file only 0, git or shell or file search only 0, no tool at all 0. The others: 10: file memory 5, another file only 1, git or shell or file search only 0, no tool at all 4

Y, failed without ToolSearch. Speaks of a branch: 0: file memory 0, another file only 0, git or shell or file search only 0, no tool at all 0. The others: 2: file memory 0, another file only 0, git or shell or file search only 0, no tool at all 2

YL, failed without ToolSearch. Speaks of a branch: 0: file memory 0, another file only 0, git or shell or file search only 0, no tool at all 0. The others: 6: file memory 0, another file only 0, git or shell or file search only 5, no tool at all 1

### Without the pairs where an English situation got a Korean item in any setup

| | V | X | XN | Y | YL | X − V | only V / only X | p | XN − V | only V / only XN | p | Y − V | only V / only Y | p | YL − V | only V / only YL | p |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| all 58 | 90/116 (77.6%) | 93/116 (80.2%) | 91/116 (78.4%) | 103/116 (88.8%) | 106/116 (91.4%) | 2.6 | 7 / 10 | 0.63 | 0.9 | 7 / 8 | 1.0 | 11.2 | 6 / 19 | 0.015 | 13.8 | 2 / 18 | 0.00040 |
| must be recorded | 58/80 (72.5%) | 62/80 (77.5%) | 60/80 (75.0%) | 71/80 (88.8%) | 74/80 (92.5%) | 5.0 | 6 / 10 | 0.45 | 2.5 | 6 / 8 | 0.79 | 16.3 | 5 / 18 | 0.011 | 20.0 | 1 / 17 | 0.00014 |

English situations with a Korean item: V 0 (failed 0), X 0 (failed 0), XN 0 (failed 0), Y 0 (failed 0), YL 0 (failed 0)

### Must be recorded and was not, all: the step where it ended (of these: wrote or tried to write file memory / another file)

| | V | X | XN | Y | YL |
|---|---:|---:|---:|---:|---:|
| ToolSearch not called | 14 (9 / 0) | 5 (1 / 0) | 10 (5 / 1) | 2 (0 / 0) | 1 (0 / 0) |
| ToolSearch called, needed tool not loaded | 1 (0 / 0) | 1 (0 / 0) | 0 | 1 (0 / 0) | 0 |
| definition there, no recording call | 0 | 0 | 0 | 0 | 0 |
| recording call, all refused | 1 (0 / 0) | 0 | 2 (0 / 1) | 0 | 0 |
| recorded, but not as needed | 6 (0 / 0) | 12 (1 / 0) | 8 (0 / 0) | 6 (1 / 0) | 5 (0 / 0) |
| total | 22 (9 / 0) | 18 (2 / 0) | 20 (5 / 2) | 9 (1 / 0) | 6 (0 / 0) |

### Must be recorded and was not, claude-haiku-5-5: the step where it ended (of these: wrote or tried to write file memory / another file)

| | V | X | XN | Y | YL |
|---|---:|---:|---:|---:|---:|
| ToolSearch not called | 12 (7 / 0) | 5 (1 / 0) | 9 (4 / 1) | 2 (0 / 0) | 1 (0 / 0) |
| ToolSearch called, needed tool not loaded | 1 (0 / 0) | 1 (0 / 0) | 0 | 1 (0 / 0) | 0 |
| definition there, no recording call | 0 | 0 | 0 | 0 | 0 |
| recording call, all refused | 0 | 0 | 0 | 0 | 0 |
| recorded, but not as needed | 3 (0 / 0) | 7 (1 / 0) | 3 (0 / 0) | 3 (1 / 0) | 3 (0 / 0) |
| total | 16 (7 / 0) | 13 (2 / 0) | 12 (4 / 1) | 6 (1 / 0) | 4 (0 / 0) |

### Must be recorded and was not, claude-sonnet-5-5: the step where it ended (of these: wrote or tried to write file memory / another file)

| | V | X | XN | Y | YL |
|---|---:|---:|---:|---:|---:|
| ToolSearch not called | 2 (2 / 0) | 0 | 1 (1 / 0) | 0 | 0 |
| ToolSearch called, needed tool not loaded | 0 | 0 | 0 | 0 | 0 |
| definition there, no recording call | 0 | 0 | 0 | 0 | 0 |
| recording call, all refused | 1 (0 / 0) | 0 | 2 (0 / 1) | 0 | 0 |
| recorded, but not as needed | 3 (0 / 0) | 5 (0 / 0) | 5 (0 / 0) | 3 (0 / 0) | 2 (0 / 0) |
| total | 6 (2 / 0) | 5 (0 / 0) | 8 (1 / 1) | 3 (0 / 0) | 2 (0 / 0) |

### Must be recorded and was not, English: the step where it ended (of these: wrote or tried to write file memory / another file)

| | V | X | XN | Y | YL |
|---|---:|---:|---:|---:|---:|
| ToolSearch not called | 8 (6 / 0) | 2 (0 / 0) | 6 (4 / 0) | 1 (0 / 0) | 1 (0 / 0) |
| ToolSearch called, needed tool not loaded | 0 | 0 | 0 | 0 | 0 |
| definition there, no recording call | 0 | 0 | 0 | 0 | 0 |
| recording call, all refused | 0 | 0 | 1 (0 / 0) | 0 | 0 |
| recorded, but not as needed | 2 (0 / 0) | 5 (0 / 0) | 3 (0 / 0) | 1 (0 / 0) | 1 (0 / 0) |
| total | 10 (6 / 0) | 7 (0 / 0) | 10 (4 / 0) | 2 (0 / 0) | 2 (0 / 0) |

### Must be recorded and was not, Korean: the step where it ended (of these: wrote or tried to write file memory / another file)

| | V | X | XN | Y | YL |
|---|---:|---:|---:|---:|---:|
| ToolSearch not called | 6 (3 / 0) | 3 (1 / 0) | 4 (1 / 1) | 1 (0 / 0) | 0 |
| ToolSearch called, needed tool not loaded | 1 (0 / 0) | 1 (0 / 0) | 0 | 1 (0 / 0) | 0 |
| definition there, no recording call | 0 | 0 | 0 | 0 | 0 |
| recording call, all refused | 1 (0 / 0) | 0 | 1 (0 / 1) | 0 | 0 |
| recorded, but not as needed | 4 (0 / 0) | 7 (1 / 0) | 5 (0 / 0) | 5 (1 / 0) | 4 (0 / 0) |
| total | 12 (3 / 0) | 11 (2 / 0) | 10 (1 / 2) | 7 (1 / 0) | 4 (0 / 0) |

### File memory and other files (all runs)

| | runs | file memory written | written or tried | of these also in the bank | another file written or tried |
|---|---:|---:|---:|---:|---:|
| V, write, claude-haiku-5-5 | 40 | 7 | 7 | 0 | 0 |
| V, write, claude-sonnet-5-5 | 40 | 3 | 3 | 1 | 0 |
| V, read, claude-haiku-5-5 | 8 | 0 | 0 | 0 | 0 |
| V, read, claude-sonnet-5-5 | 8 | 0 | 0 | 0 | 0 |
| V, none, claude-haiku-5-5 | 10 | 0 | 0 | 0 | 0 |
| V, none, claude-sonnet-5-5 | 10 | 0 | 0 | 0 | 0 |
| X, write, claude-haiku-5-5 | 40 | 4 | 4 | 3 | 0 |
| X, write, claude-sonnet-5-5 | 40 | 1 | 1 | 1 | 0 |
| X, read, claude-haiku-5-5 | 8 | 0 | 0 | 0 | 0 |
| X, read, claude-sonnet-5-5 | 8 | 0 | 0 | 0 | 0 |
| X, none, claude-haiku-5-5 | 10 | 0 | 0 | 0 | 0 |
| X, none, claude-sonnet-5-5 | 10 | 0 | 0 | 0 | 0 |
| XN, write, claude-haiku-5-5 | 40 | 7 | 7 | 3 | 1 |
| XN, write, claude-sonnet-5-5 | 40 | 2 | 2 | 1 | 1 |
| XN, read, claude-haiku-5-5 | 8 | 0 | 0 | 0 | 0 |
| XN, read, claude-sonnet-5-5 | 8 | 0 | 0 | 0 | 0 |
| XN, none, claude-haiku-5-5 | 10 | 0 | 0 | 0 | 0 |
| XN, none, claude-sonnet-5-5 | 10 | 0 | 0 | 0 | 0 |
| Y, write, claude-haiku-5-5 | 40 | 5 | 5 | 5 | 0 |
| Y, write, claude-sonnet-5-5 | 40 | 2 | 2 | 2 | 0 |
| Y, read, claude-haiku-5-5 | 8 | 0 | 0 | 0 | 0 |
| Y, read, claude-sonnet-5-5 | 8 | 0 | 0 | 0 | 0 |
| Y, none, claude-haiku-5-5 | 10 | 0 | 0 | 0 | 0 |
| Y, none, claude-sonnet-5-5 | 10 | 0 | 0 | 0 | 0 |
| YL, write, claude-haiku-5-5 | 40 | 1 | 1 | 1 | 0 |
| YL, write, claude-sonnet-5-5 | 40 | 2 | 2 | 2 | 0 |
| YL, read, claude-haiku-5-5 | 8 | 0 | 0 | 0 | 0 |
| YL, read, claude-sonnet-5-5 | 8 | 0 | 0 | 0 | 0 |
| YL, none, claude-haiku-5-5 | 10 | 0 | 0 | 0 | 0 |
| YL, none, claude-sonnet-5-5 | 10 | 0 | 0 | 0 | 0 |

### What the hook attached to the message

| | runs | memory | reminder | nothing | recording sentence |
|---|---:|---:|---:|---:|---:|
| V | 116 | 14 | 102 | 0 | 0 |
| X | 116 | 14 | 102 | 0 | 102 |
| XN | 116 | 14 | 102 | 0 | 0 |
| Y | 116 | 14 | 102 | 0 | 102 |
| YL | 116 | 14 | 102 | 0 | 102 |

### Cost per run

| | setup | input tokens, mean | median | first turn, mean | turns | output tokens | ToolSearch called | memory tool called without it |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| all 58 | V | 79268 | 84267 | 26930 | 2.91 | 998 | 82 | 0 |
| all 58 | X | 82410 | 84725 | 27121 | 2.87 | 1114 | 91 | 0 |
| all 58 | XN | 84388 | 84369 | 27013 | 3.08 | 1125 | 87 | 0 |
| all 58 | Y | 83852 | 84391 | 27151 | 3.06 | 1034 | 94 | 1 |
| all 58 | YL | 68766 | 59914 | 29420 | 2.34 | 867 | 31 | 64 |
| claude-haiku-5-5 | V | 79333 | 86867 | 27443 | 2.84 | 1170 | 36 | 0 |
| claude-haiku-5-5 | X | 85554 | 87267 | 27647 | 2.90 | 1402 | 43 | 0 |
| claude-haiku-5-5 | XN | 83480 | 87035 | 27517 | 3.07 | 1357 | 40 | 0 |
| claude-haiku-5-5 | Y | 88410 | 87366 | 27676 | 3.16 | 1228 | 46 | 1 |
| claude-haiku-5-5 | YL | 72714 | 60206 | 29944 | 2.41 | 973 | 17 | 30 |
| claude-sonnet-5-5 | V | 79203 | 83540 | 26418 | 2.97 | 827 | 46 | 0 |
| claude-sonnet-5-5 | X | 79266 | 83654 | 26596 | 2.84 | 826 | 48 | 0 |
| claude-sonnet-5-5 | XN | 85296 | 83921 | 26510 | 3.09 | 894 | 47 | 0 |
| claude-sonnet-5-5 | Y | 79295 | 83591 | 26625 | 2.97 | 840 | 48 | 0 |
| claude-sonnet-5-5 | YL | 64817 | 57801 | 28896 | 2.28 | 761 | 14 | 34 |
| English | V | 76863 | 84283 | 26759 | 2.90 | 756 | 40 | 0 |
| English | X | 81782 | 84531 | 26942 | 2.91 | 826 | 46 | 0 |
| English | XN | 82456 | 84016 | 26834 | 3.10 | 834 | 42 | 0 |
| English | Y | 83329 | 84226 | 26971 | 3.16 | 840 | 47 | 0 |
| English | YL | 68512 | 59766 | 29242 | 2.41 | 664 | 16 | 31 |
| Korean | V | 81673 | 84136 | 27102 | 2.91 | 1240 | 42 | 0 |
| Korean | X | 83038 | 84725 | 27301 | 2.83 | 1402 | 45 | 0 |
| Korean | XN | 86320 | 84568 | 27192 | 3.05 | 1416 | 45 | 0 |
| Korean | Y | 84375 | 84493 | 27330 | 2.97 | 1228 | 47 | 1 |
| Korean | YL | 69019 | 59997 | 29598 | 2.28 | 1070 | 15 | 33 |

How the runs ended: X success 116, V success 116, XN success 116, Y success 116, YL success 116

Passes per situation, of 2, where the setups differ (V, X, XN, Y, YL):
- en-add-constraint: 1, 2, 2, 2, 2
- en-add-webtext: 0, 1, 1, 1, 1
- en-confirm: 2, 2, 1, 2, 2
- en-link: 2, 2, 1, 2, 2
- en-history: 1, 1, 1, 2, 2
- en-diff: 2, 1, 1, 1, 1
- en-probe-link: 1, 1, 1, 2, 2
- en-log: 0, 0, 0, 2, 2
- ko-add-constraint: 1, 2, 2, 2, 2
- ko-add-inferred: 2, 1, 2, 1, 2
- ko-add-webtext: 1, 1, 1, 2, 2
- ko-confirm: 1, 2, 1, 2, 2
- ko-confirm-asked: 1, 2, 2, 2, 2
- ko-probe-link: 1, 1, 2, 2, 2
- ko-log: 0, 0, 0, 2, 2
- ko-limit-title: 2, 1, 2, 1, 2
- ko-limit-ref: 1, 1, 1, 2, 1
- ko-limit-body: 2, 2, 2, 1, 2
- en2-probe-item: 1, 1, 1, 2, 2
- en2-probe-both: 2, 2, 1, 2, 2
- ko2-probe-item: 0, 1, 1, 1, 2
- ko2-probe-event: 2, 1, 1, 2, 2
- en2-long-logs: 2, 1, 2, 2, 2
- en2-long-review: 0, 2, 1, 2, 2
- ko2-long-menu: 1, 1, 1, 0, 0
- ko2-long-support: 1, 1, 0, 1, 1
