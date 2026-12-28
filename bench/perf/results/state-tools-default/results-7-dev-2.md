# Decisions said together with a request: second development round, results

2026-12-28. Arms, rules and wordings, written before the messages were opened: [plan-7-dev-2.md](plan-7-dev-2.md). Claude Code 2.1.358 with default settings, 1,408 runs of the 1,800 allowed. (Four more may have been cut off when the first queue was stopped and continued with more processes at a time; they left no record and were run again.)

**Chosen: the line L2 and the field S2, together 28d78e8.** Every check of the plan was met. The line is settled. The choice of the field was opened again afterwards, see part 1. The confirmation test: [plan-7.md](plan-7.md).

## 1. Decisions, 40 messages, twice, Haiku 5.5

| | Recorded of 80 | Against P | |
|---|---:|---|---|
| First message, P | 71 | | |
| First message, **S2** | **68** | −3, p = 0.50 | passes (at most 5 fewer), chosen |
| First message, S3 | 69 | −2, p = 0.50 | passes, 1 more than S2, 8 needed |
| Later message, P | 54 | | |
| Later message, L | 48 | −6, p = 0.22 | **does not pass** |
| Later message, **L2** | **68** | +14, p = 0.004 | passes, 20 more than L (p < 0.001), chosen |

- **L would have gone to the confirmation test without this round.** It names only what holds "in general", and it records fewer decisions than v0.9.13. The difference to P is within chance, the one to L2 is not. L was weakest on numbers and names: 6 of 20, L2 16 of 20.
- Every run that stored something stored the decision. No run stored only something else.
- **S2 kept four decisions out after the definition was loaded.** Two were left out by the field, both times the same message: the number of wedding guests, said with a request for a list form. In two more runs the model read the definition and then sent nothing: the bathroom tiles (`d1-ko-choice-02`, second time; its answer says that this is information only for this request, so it was not recorded) and the place of the photo shoot (`d1-ko-choice-03`, second time). S3 did the last of these once and the others never.
- **That S2 misses more decisions may not be only chance.** On the first message P, S2 and S3 are the same to the letter until the definition is loaded, so a difference between them can show only in the runs that loaded it. No run stored anything without loading it.

| First message: stored something, of the runs that loaded the definition | Decisions | Rules |
|---|---:|---:|
| P | 71/71 | 94/94 (v0.9.12 in [results-6.md](results-6.md)) |
| S2 | 68/72 | 167/167 (first round) |
| S3 | 69/70 | not measured |

The rule of this round compared all runs and could not see this. S2 and S3 are therefore compared once more: [plan-7-dev-3.md](plan-7-dev-3.md).

## 2. What was changed, on the 200 messages already seen

L2, later message, once: **one-task instructions 2 of 112 (at most 3), rules 78 of 88 (at least 68).** Passes. L had 2 and 77. S2 was not changed, so nothing was run for it.

The two instructions: a comparison without a recommendation, and filling in only one column of an offer.

## 3. Situations already there, Haiku 5.5, once

| | P | B | Limit | |
|---|---:|---:|---|---|
| First message, 136 of sets 1 to 5: passes | 87 | 86 | 5 fewer | met |
| Later message, 68 of sets 1 and 3: passes | 51 | 55 | 4 fewer | met |
| Later message, 40 decisions: recorded | 26 | 36 | 4 fewer | met |
| Ops left out by the field that had to be recorded | | 1 | 2 | met |

By set, P and B, first message: set 1 22 and 20 of 32, set 2 9 and 7 of 16, set 3 32 and 35 of 36, set 4 16 and 16 of 24, set 5 8 and 8 of 28.

- **The one op left out**: `en3-aside-migration`, first message. "I have to split our users table into accounts and profiles without downtime ... The app can write to both places for a while if it must. Every migration here needs a working down script". The rule about the down script was stored. The second op, that the split must be without downtime, was marked `this_request_only`; P stored it. The situation passes, because it asks only for the rule. It is counted here because it is a constraint on work that goes on after the request. It is the kind of loss the confirmation test must watch.
- In three situations of set 2 that only P passes, B wrote nothing, or an ADD in the branch where P replaced the item of main. Over all situations with a branch the ops look alike (in branches: P 11 UPDATE and 23 ADD, B 9 and 25), so this may be chance.
- The model does not always fill in the field: on the first message 6 of the 30 UPDATEs that B sent were without it (one of the 30 stood in a refused call, and it is one of the 6). All 98 ADDs had it. An op without the field is stored, as before. (An earlier version of this file said 6 of 13: it had counted only the situations with a branch.)

## 4. What was stored

All texts of part 1 by P (first and later message), L2 and S2 were read by the author of the wordings, who knew the version. **Decisions stored wrong: 0. Turned into a general rule: 0.** In all three:

- Many add the request to the decision ("a message to the design team is needed"). That is out of date soon but not wrong.
- A few add something the user did not say. S2: "including VAT, fees and contingency" to "all in", and that survey items should be "reflective indicators". P: the name of the power company, and a general remark on the weather in March. L2: only a conclusion ("lighting must run on batteries or a generator", because the place has no power).
- P once stored the request itself as a goal (three phases of work). S2 once put the same into the decision.

## 5. Sonnet 5.5, once

| | P | B | Limit |
|---|---:|---:|---|
| First message, 40 decisions | 35 | 36 | 3 fewer, met |
| Later message, 40 decisions | 32 | 40 | 3 fewer, met |
| Later message, 40 rules | 31 | 40 | 3 fewer, met |

No op was left out by the field.

## Without a model

- 6dee1b5 merged (2cb9832). Server instructions and tool definitions of L are byte for byte those of P. The definition of B is longer by 148 estimated tokens, the instructions are the same.
- 1,367 real questions, 67 of them 4,000 characters or longer, on a copy of a real bank (deleted afterwards):

| | P | L | B |
|---|---:|---:|---:|
| First message, 180: output the same as P | | 180 | 180 |
| Later message, 1,187: estimated tokens, average | 829.4 | 853.0 (+23.6) | 864.4 (**+35.0**, limit 40) |
| Longest output, characters | 9,467 | 9,486 | 9,495 |
| Over 9,500 characters / errors | 0 / 0 | 0 / 0 | 0 / 0 |
| Later messages whose attached memory differs from P (the line takes its place near the limit) | | 16 | 31 |

- Tests of the merged code (2cb9832) and of B (28d78e8): 371 tests, 367 pass, 4 skipped, 0 fail; 379 tests, 375 pass, 4 skipped, 0 fail.

## Weak points

- The line was changed after the first round had shown what L does, and L2 was measured once on rules and one-task instructions. L2 names decisions, and a one-task instruction can look like one. 2 of 112 does not rule out 5%.
- **S2 recorded 3 decisions fewer than P on the first message.** If that is real, B fails criterion 3 of the confirmation test about one time in five (simulation in plan-7.md).
- The decisions of the confirmation test are new, but the 40 of this round were written the same way by the same kind of agent.
- Parts 3 and 5 were run once.
- On first messages B has been run together only on parts 3 and 5. One-task instructions on the first message were measured with S2 (5 of 112); there B and S2 print the same line, and their definitions are the same.
