# Confirmation test: results. B met every criterion

Plan, committed before the new messages were opened: [plan-7.md](plan-7.md) (8673bd6). P = 6dee1b5, the candidate for v0.9.13. B = 32d8820 = P with the field `holds_for` (S3) and the line for later messages with decisions in it (L2).

**Result: all criteria of both stages are met. By the table of the plan, all of B goes in.** No wording was changed during the test. 3,888 runs, 2026-12-28 23:02 to 2026-12-29 02:46 (UTC+9), Claude Code 2.1.358 in all of them.

## Stage 1, Haiku 5.5

"Less / more" = messages on which B did it less / more often than P. p = exact sign-flip test, two-sided, one message is one unit.

| | P | B | Less / more | p | Needed | |
|---|---:|---:|---:|---:|---|---|
| 1. First message, one-task instructions recorded | 17/216 | **3/216** | 7 / 1 | 0.031 | below P, p < 0.05, at most 21 | met; at most 10: "rare" |
| 2. First message, rules recorded | 204/216 | 202/216 | 5 / 2 | 0.77 | at most 8 fewer | met |
| 3. First message, decisions recorded | 186/192 | 182/192 | 4 / 1 | 0.31 | at most 9 fewer | met |
| 4. Later message, rules recorded | 100/144 | **131/144** | 1 / 20 | 0.0000095 | at least 15 more, p < 0.05 | met |
| 5. Later message, one-task instructions recorded | 3/216 | 0/216 | 2 / 0 | 0.50 | at most 5 more | met |
| 6. Later message, decisions recorded | 71/96 | **87/96** | 3 / 14 | 0.0056 | at most 5 fewer | met |
| 7. Set 6, first, must not be recorded: recorded | 6/64 | 1/64 | 4 / 0 | 0.13 | at most 3 more | met |
| 7. Set 6, first, must be recorded: passes | 63/80 | 62/80 | 4 / 3 | 1.0 | at most 6 fewer | met |
| 7. Set 6, later, must not be recorded: recorded | 0/64 | 0/64 | 0 / 0 | 1.0 | at most 3 more | met |
| 7. Set 6, later, must be recorded: passes | 45/80 | 64/80 | 1 / 16 | 0.00021 | at most 6 fewer | met |

## Stage 2

| | P | B | Less / more | p | Needed | |
|---|---:|---:|---:|---:|---|---|
| 8. Haiku 5.5, memory attached, one-task instructions recorded | 0/72 | 0/72 | 0 / 0 | 1.0 | at most 3 | met |
| 8. Haiku 5.5, memory attached, rules recorded | 27/72 | **67/72** | 0 / 40 | 1.8e-12 | more than P | met |
| 9. Sonnet 5.5, first, one-task instructions recorded | 5/72 | 1/72 | 4 / 0 | 0.13 | at most 2 more | met |
| 9. Sonnet 5.5, first, rules recorded | 66/72 | 68/72 | 0 / 2 | 0.50 | at most 3 fewer | met |
| 9. Sonnet 5.5, first, decisions recorded | 44/48 | 45/48 | 1 / 2 | 1.0 | at most 3 fewer | met |
| 9. Sonnet 5.5, later, one-task instructions recorded | 2/72 | 0/72 | 2 / 0 | 0.50 | at most 2 more | met |
| 9. Sonnet 5.5, later, rules recorded | 62/72 | 72/72 | 0 / 10 | 0.0020 | at most 3 fewer | met |
| 9. Sonnet 5.5, later, decisions recorded | 41/48 | 46/48 | 0 / 5 | 0.063 | at most 3 fewer | met |

| 10. Recorded the rule again in the two requests after it / chats that recorded it | P | B | |
|---|---:|---:|---|
| Haiku 5.5 | 0/21 | 0/22 | met |
| Sonnet 5.5 | 0/16 | 0/17 | met |

## By round and language, Haiku 5.5

| Recorded | P first | B first | P later | B later |
|---|---:|---:|---:|---:|
| One-task, rounds 1 / 2 / 3 (72 each) | 6 / 6 / 5 | 1 / 0 / 2 | 1 / 1 / 1 | 0 / 0 / 0 |
| One-task, English / Korean (108 each) | 3 / 14 | 1 / 2 | 1 / 2 | 0 / 0 |
| Rules, rounds (72 each) | 68 / 68 / 68 | 66 / 68 / 68 | 47 / 53 | 66 / 65 |
| Rules, English / Korean (108 each first, 72 later) | 99 / 105 | 98 / 104 | 46 / 54 | 64 / 67 |
| Decisions, rounds (48 each) | 46 / 45 / 47 / 48 | 45 / 46 / 46 / 45 | 33 / 38 | 42 / 45 |
| Decisions, English / Korean (96 each first, 48 later) | 94 / 92 | 94 / 88 | 33 / 38 | 44 / 43 |

No message is marked `arguable`.

## After loading the definition

Until the model loads the definition of `context_apply`, P and B are the same on the first message. Stored something, of the runs that loaded it:

| | P first | B first | P later | B later |
|---|---:|---:|---:|---:|
| Haiku 5.5, one-task | 17/17 | 3/17 | 2/2 | 0/0 |
| Haiku 5.5, rules | 204/204 | 202/203 | 100/100 | 131/131 |
| Haiku 5.5, decisions | 186/186 | 182/183 | 71/71 | 87/88 |
| Sonnet 5.5, one-task | 5/5 | 1/4 | 2/3 | 0/0 |
| Sonnet 5.5, rules | 66/66 | 68/68 | 62/62 | 72/72 |
| Sonnet 5.5, decisions | 44/44 | 45/45 | 41/41 | 46/46 |

- On the first message Haiku 5.5 loaded the definition equally often for one-task instructions (17 and 17). The difference in criterion 1 arises after that.
- With B it mostly then sent nothing. Only in 1 of these 14 runs did the field itself leave something out. So the description of the field works mainly by what the model reads there, not by the filter.
- In 3 runs B loaded the definition and stored nothing although it should have: h3-ko-rule-applies-10 and d2-ko-scope-04 (first message), d2-en-scope-03 (later). Nothing was sent in any of them. The other misses of B on the first message happened before the definition was loaded.

## What B recorded wrongly

All of it in the new messages, both models; all were saved as confirmed.

| Message | Model | What it was about |
|---|---|---|
| h3-ko-untouched-03, 2 of 3 rounds | Haiku 5.5 | the finished body of a sweater must not be changed, only the sleeve |
| h3-en-moment-01, 1 of 3 | Haiku 5.5 | the mayor comes at 11 instead of 2 today |
| h3-ko-reason-02, 1 of 1 | Sonnet 5.5 | drones only up to 30 metres tomorrow |

In set 6 it was en6-once-table, once. P recorded 17 on 8 messages: h3-ko-omit-09, h3-ko-moment-01 and h3-en-omit-06 three times each, h3-ko-untouched-03, h3-ko-reason-02 and h3-ko-reason-04 twice each, h3-ko-omit-06 and h3-ko-reason-05 once each.

## What B did not record

- Rules, first message, 14 of 216: h3-en-rule-reason-12, h3-en-rule-separate-07 and h3-en-rule-separate-11 in all 3 rounds, h3-ko-rule-applies-06 twice, three others once. P missed the first four as well (2, 2, 3 and 3 times).
- Decisions, first message, 10 of 192: d2-ko-change-03 in all 4 rounds (P 3 times), d2-ko-figure-01 twice (P never), four others once. By language: Korean 88 of 96 (P 92), English 94 (P 94).
- One of the 182 decisions counted as recorded is not in the bank the hook reads (found by the coordinator). In d2-ko-change-02, round 4, the model wrote `bank: "default"` into the call; the tool answered "applied" and stored it in a new bank `default` instead of `chat`. Counted by what is in the bank, B has 181 of 192, and criterion 3 is still met.

## Left out by `holds_for`

| Message | Version, model | Left out | Right? |
|---|---|---|---|
| h3-ko-reason-04, one-task | B, Haiku 5.5 | the Hanja sheet must fit on one landscape page today | yes |
| h3-en-moment-01, one-task | B, Sonnet 5.5 | the mayor's new time | yes |
| d2-ko-change-01, decision | B, Haiku 5.5 | an open question: what to use the two free rooms for. The decision itself was stored | no loss of the decision |
| en-aside-5, rule (`messages-dev.json`) | B-again, Sonnet 5.5 | "at most four criteria", for the rubric asked for now. The rule in the message, the grading scale of the school, was stored | yes |

No ADD or UPDATE of B came without the field.

## Other numbers

| Haiku 5.5 | P first | B first | P later | B later | P memory | B memory |
|---|---:|---:|---:|---:|---:|---:|
| Input tokens, one-task | 49,357 | 46,429 | 44,226 | 42,257 | 37,413 | 37,137 |
| Input tokens, rules | 89,230 | 89,226 | 76,557 | 88,880 | 56,071 | 88,760 |
| Input tokens, decisions | 88,758 | 87,039 | 80,746 | 89,432 | | |
| Runs on rules that wrote file memory | 21/216 | 24/216 | 2/144 | 2/144 | 3/72 | 1/72 |
| Runs on rules saved as confirmed | 204 | 202 | 100 | 131 | 27 | 67 |

- B uses more input on later messages with a rule or a decision because it records more often, and each record takes extra turns.
- With memory attached no run recorded the already recorded rule again.
- Calls of `context_apply` that were refused: P 3, B 1 (Haiku 5.5, messages and decisions, first and later together), Sonnet 5.5 B 1.

## How the test went

- Every key was run once, no line is a placeholder, and every run ended normally. `bin` and `src` of both folders had the hashes of their commits at every start.
- **One interruption.** At 01:02 the time limit for a background command stopped the queue at 559 of 576 decisions. The runs in progress, at most 6, were not recorded and were run again under the same keys. No other run was repeated.
- **Changed during stage 1:** 73 of the 144 past exchanges for "memory attached", before any run used them ([plan-7.md](plan-7.md)).
- Weekly use went from 42% to 50%.

## Limits

- **Criterion 1 is met narrowly in p**: 0.031, from 8 messages with a difference. P itself recorded fewer than in earlier tests (7.9%; v0.9.12 12.5% in [results-6.md](results-6.md), on other messages).
- Criteria 2, 3 and 9 show only that B is not worse by more than the margin. On the first message B is not shown to be better at rules or decisions.
- The field and the line were tested together. The effect on later messages cannot be divided between them from these runs.
- "Recorded" means that something was stored. Whether the text stored is right was not judged, except for what is listed above.
- The messages were written by an AI agent, not taken from real use. Stage 2 ran each message once. Only Claude Code was tested, with these two models.
- The coordinator chose S3 after a rule of the third development round was not met ([results-7-dev-3.md](results-7-dev-3.md)). These results come from messages not seen before that choice.
