fit over 2000 answers: F = 11667 tokens per turn, ledger 0.227 and results 0.296 tokens per character, rmse 3841

| Arm | first turn: fixed | first turn: ledger | more turns: fixed again | more turns: ledger again | resume results | recall results | read results | sum | measured |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| A | 11667 | 1990 | 6044 | 1029 | 2534 | 1450 | 89 | 24803 | 25012 |
| B | 11667 | 1975 | 5974 | 1016 | 963 | 1514 | 107 | 23216 | 23297 |

| Arm | answers that called resume | page 1 already complete | of those correct | page 1 complete, no resume: correct | resume brought new evidence | no-answer questions among callers |  tokens of resume calls made with page 1 complete, per answer over all |
|---|---:|---:|---:|---:|---:|---:|---:|
| A | 276 | 139 | 123 | 605 / 639 | 88 | 31 | 3049 |
| B | 215 | 73 | 66 | 668 / 705 | 91 | 31 | 1339 |
