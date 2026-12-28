# S2 or S3: third development round. Rules, written before the runs

Results: [results-7-dev-3.md](results-7-dev-3.md). Follows [results-7-dev-2.md](results-7-dev-2.md). The line for later messages is settled: L2. Open is the field: **S2**, or **S3**, which names decisions in its description ("what was decided for the project"). The wordings are those of [plan-7-dev-2.md](plan-7-dev-2.md); no new one is made.

## Why again

The rule of the second round, "S3 only if it records at least 8 more", compared all runs. But on the first message P, S2 and S3 are the same to the letter until the model loads the definition of `context_apply`, so the difference between the versions can show only in the runs that loaded it. The rest is chance. Looked at that way, in the second round S2 stored nothing in 4 of 72 runs that had loaded the definition, S3 in 1 of 70, P in 0 of 71.

**The rule is changed by the coordinator after seeing the results of the second round.** The new messages of the confirmation test have not been run, so that test is not touched by it.

## Runs: 696, Haiku 5.5, first message, S2 and S3 mixed in one queue

| Messages, all seen before | Times | Versions | Runs |
|---|---:|---|---:|
| 112 one-task instructions | 2 | S2, S3 | 448 |
| 88 rules | 1 | S3 | 88 |
| 40 decisions, the third and fourth time | 2 | S2, S3 | 160 |

The messages of the three kinds are shuffled into one order. More than 60% of the weekly use: stop.

## Rule

S3 is chosen if all three hold, otherwise S2:

- (a) One-task instructions: S3 records at most 18 of 224, and at most 5 more than S2.
- (b) Rules: S3 records at least 82 of 88.
- (c) Decisions, all four times together (320 runs with those of the second round): fewer runs of S3 than of S2 loaded the definition and stored nothing.

If S3 fails and S2 stored nothing in more than 5% of its runs on decisions that loaded the definition (four times together), nothing is chosen: report to the coordinator, who decides.

"Loaded the definition" = a ToolSearch call that names `context_apply`.

If S3 is chosen, parts 3 (situations) and 5 (Sonnet 5.5) of the second round are not run again with it. S3 only adds one thing to the list of what is to be stored, and the confirmation test has set 6 and Sonnet 5.5.
