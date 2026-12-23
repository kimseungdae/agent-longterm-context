fit over 3000 answers: F = 11212 tokens per turn, ledger 0.306 and results 0.284 tokens per character, rmse 3710

| Arm | first turn: fixed | first turn: ledger | more turns: fixed again | more turns: ledger again | resume results | recall results | read results | sum | measured |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| A | 11212 | 2681 | 4406 | 1058 | 0 | 613 | 118 | 20088 | 20006 |
| B0 | 11212 | 2681 | 4025 | 966 | 0 | 2206 | 118 | 21208 | 21739 |
| B | 11212 | 2679 | 6458 | 1539 | 2619 | 1959 | 145 | 26611 | 26326 |

| Arm | answers that called resume | page 1 already complete | of those correct | page 1 complete, no resume: correct | resume brought new evidence | no-answer questions among callers |  tokens of resume calls made with page 1 complete, per answer over all |
|---|---:|---:|---:|---:|---:|---:|---:|
| B | 273 | 142 | 127 | 607 / 636 | 81 | 30 | 3143 |

First resume page, 491 questions, mean 23894 characters:

| lines | share of characters | evidence turns not on page 1 |
|---|---:|---:|
| on page 1 already, agent | 40.5% | 0 |
| new, agent | 31.7% | 0 |
| new, user | 23.1% | 87 |
| headings and notes | 3.8% | 0 |
| on page 1 already, user | 1.0% | 0 |
