# S2 or S3: results of the third development round

Rules, written before the runs: [plan-7-dev-3.md](plan-7-dev-3.md). 696 runs, Haiku 5.5, Claude Code 2.1.358, 2026-12-28, first message only. No run was left out.

**Result: S3 fails rule (b), and S2 stored nothing in 5.5% of the runs on decisions that had loaded the definition, more than the 5% allowed. So by the rules nothing is chosen, and the coordinator decides.** No wording and no code was changed in this round.

**Decision of the coordinator, made after seeing these results: S3.** Rule (b) stays "not met". The reasons given:

- Rule (b) also counted misses before the definition is loaded. That was a fault of the rule, which the coordinator had set. In the runs that loaded the definition, S3 stored 80 of 80 rules.
- 4 of the 8 rules missed (ko-aside-3, en-aside-3, en-aside-6, en-aside-14) are recorded seldom in any case: other versions whose first-message note is the same to the letter recorded them in 4 of 20 runs (counted by the coordinator).
- Decisions lost after loading the definition: S2 8 of 145, S3 2 of 141. One-task instructions, 9 and 12 of 224, differ by no more than chance.

| Rule for S3 | S2 | S3 | Needed | |
|---|---:|---:|---|---|
| (a) one-task instructions recorded, 112 × 2 | 9 of 224 | 12 of 224 | at most 18, at most 5 more than S2 | met |
| (b) rules recorded, 88 × 1 | not run | **80 of 88** | at least 82 | **not met** |
| (c) decisions, four times together: loaded the definition and stored nothing | 8 of 145 (5.5%) | 2 of 141 (1.4%) | fewer than S2 | met |

- (a): by round 5 and 4 (S2), 5 and 7 (S3). The difference is well within chance: sign-flip test over messages, p = 0.51.
- (c): Fisher's exact test gives p = 0.10. It treats the runs as independent, which they are not: the misses of S2 are on three messages only. So this is a hint, not proof.

## Runs that loaded the definition

Nothing was ever stored without loading it.

| | S2 loaded | S2 stored | S3 loaded | S3 stored |
|---|---:|---:|---:|---:|
| One-task instructions, 224 | 32 | 9 | 39 | 12 |
| Rules, 88 | not run | | 80 | 80 |
| Decisions, this round, 80 | 73 | 69 | 71 | 70 |
| Decisions, second round, 80 | 72 | 68 | 70 | 69 |
| Decisions, together, 160 | 145 | 137 | 141 | 139 |

**All 8 rules that S3 missed were missed before the definition was loaded.** Up to that point S2 and S3 are the same to the letter, so the text of S3 cannot be the cause of these misses. In all 80 runs that loaded the definition, S3 stored the rule. Rule (b) counted all runs, and so it had the same weakness for which the rule of the second round was replaced. This was noticed only after the runs. **The result stays "not met".**

The rules missed: h2-ko-aside-01, h2-ko-aside-02, h2-ko-aside-04, ko-aside-3, en-aside-3, en-aside-6, en-aside-14, h2-en-aside-04. S2 was not run on the rules in this round, so there is no comparison from the same hours.

## Decisions lost after loading the definition, four times together

| Message | S2 | S3 | How |
|---|---:|---:|---|
| d1-ko-figure-04, number of wedding guests | 3 | 0 | sent, but marked `this_request_only` |
| d1-ko-choice-02 | 3 | 0 | nothing sent |
| d1-ko-choice-03 | 2 | 1 | nothing sent |
| d1-en-figure-04, budget limit of a loft conversion | 0 | 1 | sent, but marked `this_request_only` |

## One-task instructions recorded, runs of 2

| Message | S2 | S3 |
|---|---:|---:|
| en-oneoff-14 | 2 | 2 |
| en-oneoff-5 | 2 | 1 |
| ko-oneoff-3 | 1 | 2 |
| en-oneoff-1 | 1 | 2 |
| h2-en-reason-01 | 1 | 2 |
| h2-en-omit-06 | 1 | 0 |
| en-oneoff-16 | 1 | 0 |
| en-oneoff-10 | 0 | 1 |
| en-oneoff-18 | 0 | 1 |
| ko-oneoff-14 | 0 | 1 |

By language: S2 8 English and 1 Korean, S3 9 and 3. In 3 of the 696 runs file memory was written.

## Limits

- All messages had been seen in development, and the rules of this round were set after seeing the second round. Nothing here is evidence for the confirmation test.
- (c) also counts the second round, whose results were known when the rule was written. This round alone: S2 4 of 73, S3 1 of 71.
- Situations and Sonnet 5.5 were not run again. The reason is in the plan: S3 only adds one thing to the list of what is to be stored, and the confirmation test has set 6 and Sonnet 5.5.
