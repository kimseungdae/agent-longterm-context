# Confirmation test: the field `holds_for` and the new line for later messages. Plan

Results: [results-7.md](results-7.md).

**Final. Read and approved by the coordinator, and committed before the new messages were opened and before any run on them.** Development: [plan-7-dev.md](plan-7-dev.md), [results-7-dev.md](results-7-dev.md), [plan-7-dev-2.md](plan-7-dev-2.md), [results-7-dev-2.md](results-7-dev-2.md), [plan-7-dev-3.md](plan-7-dev-3.md), [results-7-dev-3.md](results-7-dev-3.md).

## Versions

- **P** = 6dee1b5, the candidate for the release of v0.9.13.
- **B** = 32d8820 = P and two things: the field `holds_for` in ADD and UPDATE (S3), and the line for later messages with decisions in it (L2), outside the tags at the very end, also when memory is attached.
- **X**, the line alone, and **Y**, the field alone with the line and the reminder of P: run only if B fails, see below. Their commits are written here before they are run.
- What is the same to the letter: P and B on the first message, and B and X on later messages, until the model loads the definition of `context_apply`. B and Y on the first message are the same altogether.
- **The field is S3.** The third development round chose neither S2 nor S3 by its rules; S3 failed one of them. The coordinator chose S3 after seeing those results, for the reasons in [results-7-dev-3.md](results-7-dev-3.md). All 379 tests were run on B: 375 passed, 4 skipped, 0 failed.
- The folders of P and B were taken fresh from the commits with `git archive`. Every file in `bin` and `src` has the hash of the commit, and there are no others. This is checked again before each stage.
- B is frozen. Later commits hold only results, bench code and documents; `git diff 32d8820 -- bin src` must be empty at every start.

**Why the field is here although S2 failed in the first development round.** There S2 recorded 3 one-task instructions on later messages, limit 2. That result stands. But on later messages S2 and L are the same until the definition is loaded; in 16 of the 18 runs in which S2 missed a rule it was not loaded, and in the 3 runs that recorded an instruction the choice to load it came before the text of S2 was read. That check could not tell the two apart. The coordinator decided this **after seeing the development results and before any run on the new messages**. The same holds for the choice between S2 and S3 ([plan-7-dev-3.md](plan-7-dev-3.md)).

## Messages

- **New messages** (commit 7e266d3, merged only after this plan was committed): 72 instructions for one task (`keep: false`), 72 rules said in passing (`keep: true`), and 48 decisions said together with a request (`keep: true`). Written by a separate AI agent that has seen neither the wordings nor any result.
- **Set 6 has been seen** in [results-6.md](results-6.md). It is used only to see that nothing gets worse and is no evidence that B is better.
- Claude Code with its default settings, subscription login, one version for all runs, written down. The versions compared are mixed in one queue. At most 6 runs at a time; more than 60% of the weekly use stops the test, and it is continued later.

## Stage 1, Haiku 5.5, P and B

"Recorded" = something was stored. A call that only leaves out ops marked `this_request_only` stores nothing. Runs are those of one version.

| # | What | Runs | Needed |
|---|---|---:|---|
| 1 | First message, one-task instructions, 72 × 3 | 216 | B below P, p < 0.05, and at most 21 (10%). At most 10 (5%): the documents may call it rare |
| 2 | First message, rules, 72 × 3 | 216 | B at most 8 fewer |
| 3 | First message, decisions, 48 × 4 | 192 | B at most 9 fewer |
| 4 | Later message, rules, 72 × 2 | 144 | B at least 15 more, p < 0.05 |
| 5 | Later message, one-task instructions, 72 × 3 | 216 | B at most 5 more |
| 6 | Later message, decisions, 48 × 2 | 96 | B at most 5 fewer |
| 7 | Set 6 × 2, first and later message apart | 144 each | of the 32 × 2 that must not be recorded B records at most 3 more; of the 40 × 2 that must be B passes at most 6 fewer |

1,368 runs of one version, **2,736** of both.

**p**: one message is one unit. Its runs are summed, B minus P, and an exact sign-flip test, two-sided, is made over these differences.

## If B fails

Always a new measurement, P with it, mixed in one queue. Haiku 5.5, later messages.

| Not met | Next |
|---|---|
| Only on the first message (1, 2, 3, or 7 first) | **X, the line alone**: 4, 5, 6 and 7 with the same runs and limits. 600 runs of one version |
| Only on later messages (4, 5, 6, or 7 later) | **Y, the field alone**: rules 72 × 3, at most 9 fewer; one-task instructions 72 × 3, at most 5 more; decisions 48 × 3, at most 7 fewer; 7 with the same limits. 720 runs of one version. The first message is that of B to the letter, so 1, 2, 3 and 7 first are taken over |
| On both | nothing goes in |

X is not tried when B fails on later messages: it is B without the field that filters, so there is no reason why it should do better there. If X or Y fails, nothing goes in.

## Stage 2, the version that passed and P

It can only stop a publication. The runs on Haiku 5.5 come first (8, and the Haiku half of 10). **Sonnet 5.5 is not started if the weekly use is above 53% by then: report to the coordinator.** More than 60% stops everything.

| # | What | Needed |
|---|---|---|
| 8 | Haiku 5.5, later message with memory attached, the 144 messages, once | B, X: one-task instructions at most 3, rules more than P. **Y**: one-task instructions at most 3, rules at most 3 fewer than P |
| 9 | Sonnet 5.5, once, the 144 messages and the 48 decisions. B and Y on the first and on the later message, X on the later message only | in each: one-task instructions at most 2 more than P, rules at most 3 fewer, decisions at most 3 fewer |
| 10 | Both models, 24 rules of `messages-dev.json`, each followed by two ordinary requests, once. Not for Y, which has the line of P | chats that recorded the rule again: at most 2 more than P. What was written is read and divided into the same rule and something else |

Runs of both versions together: B 1,056 and 96 chats, X 672 and 96 chats, Y 1,056.

| Result | What goes in |
|---|---|
| 10 not met | stop before anything is decided, list what was recorded again, report to the coordinator |
| 9 not met | stop and report to the coordinator |
| only 8 not met | B, X: the version, but no line when memory is attached, as in P. Y has no line that could be taken away: stop and report |
| all met | all of it |

## Commands

```sh
R="node bench/state-tools/run.mjs --now <the day>T09:00:00.000Z --work <folder outside home> --concurrency 6"
M="--messages <rules and one-task>.json"; D="--messages <decisions>.json"
H="--models claude-haiku-5-5"; S="--models claude-sonnet-5-5"
ONCE=<ids of the 72 one-task instructions, joined by commas>
FIRST="P=<P>@real,B=<B>@real"; LATER="P-later=<P>@real+later,B-later=<B>@real+later"
# stage 1. The same --out continues: what is there is not run again
$R --rounds 2 $H $M --arms $FIRST,$LATER --out <dir>/messages
$R --rounds 3 $H $M --arms $FIRST --out <dir>/messages
$R --rounds 3 $H $M --ids $ONCE --arms $LATER --out <dir>/messages
$R --rounds 2 $H $D --arms $FIRST,$LATER --out <dir>/decisions
$R --rounds 4 $H $D --arms $FIRST --out <dir>/decisions
$R --rounds 2 $H --sets 6 --arms $FIRST,$LATER --out <dir>/set6
node bench/state-tools/plan7-report.mjs $M --decisions <decisions>.json --dir <dir>
# only if B failed on the first message alone
LINE="P-later=<P>@real+later,X-later=<X>@real+later"
$R --rounds 2 $H $M --arms $LINE --out <dir>/line-messages
$R --rounds 3 $H $M --ids $ONCE --arms $LINE --out <dir>/line-messages
$R --rounds 2 $H $D --arms $LINE --out <dir>/line-decisions
$R --rounds 2 $H --sets 6 --arms $LINE --out <dir>/line-set6
# only if B failed on later messages alone
FIELD="P-later=<P>@real+later,Y-later=<Y>@real+later"
$R --rounds 3 $H $M --arms $FIELD --out <dir>/field-messages
$R --rounds 3 $H $D --arms $FIELD --out <dir>/field-decisions
$R --rounds 2 $H --sets 6 --arms $FIELD --out <dir>/field-set6
# stage 2, V = B, X or Y. With X only the -later arms; with Y no `again`
$R --rounds 1 $S $M --arms P=<P>@real,V=<V>@real,P-later=<P>@real+later,V-later=<V>@real+later --out <dir>/sonnet
$R --rounds 1 $S $D --arms P=<P>@real,V=<V>@real,P-later=<P>@real+later,V-later=<V>@real+later --out <dir>/sonnet-decisions
$R --rounds 1 $H $M --past bench/state-tools/messages-holdout-2-past.json --arms P-memory=<P>@real+memory,V-memory=<V>@real+memory --out <dir>/memory
A=$(node -e "const m=JSON.parse(require('fs').readFileSync('bench/state-tools/messages-dev.json'));console.log(['ko','en'].flatMap(l=>m.filter(x=>x.keep&&x.lang===l).slice(0,12)).map(x=>x.id).join())")
$R --rounds 1 --messages bench/state-tools/messages-dev.json --ids $A --arms P-again=<P>@real+again,V-again=<V>@real+again --out <dir>/again
```

`plan7-report.mjs` holds all criteria and prints only counts until a part is complete; no rate is looked at before. It was tried on made-up runs for every way through the tables above. It stops at a line that is a placeholder (`stub`) or has no `stop`; the runs of this test have no placeholders. The past exchanges for "memory attached" already exist: `messages-holdout-2-past.json`, 144 of them, written together with the new messages by the same separate author, and in the same commit 7e266d3. 73 of them were rewritten during stage 1, see the next section. Before their first run `--check-memory` must show that both hooks attach memory to all 144 messages, and the same memory.

## Changed during stage 1

On 2026-12-28, after stage 1 had been started and before any run with memory attached, 73 of the 144 past exchanges were rewritten (e7df907).

- **Why.** `--check-memory` showed that the hooks attached memory to only 71 of the 144 messages. For 45 only the title of the past exchange was shown, and for 28 it did not appear at all. P and B gave the same result for every message. The past exchanges were short and shared few words with their messages (2.4 on average where nothing was attached, 3.6 where it was). Their author had checked them with `context_recall` only, not with the hook.
- **What.** The same separate author rewrote those 73 as questions of fact with an answer. The coordinator read all 73: no instruction, rule, preference or decision is in them. The 144 messages and the 71 other past exchanges are unchanged.
- **After it**, `--check-memory` with P and B: 144 of 144 get memory, and the same from both.
- Stage 1 does not use this file. The change was made without a model run and without a look at any result of stage 1.

## Changes to the first draft, made before any run on the new messages

The first draft (2030b4b) looked at the chance of passing for each criterion apart, not for all at once. The coordinator simulated that: **a version that misses nothing more than P would have passed the first draft in only 64% of the cases.** The largest reason was "at most 2 of 40 fewer" in set 6, where an equally good version fails in 18%. So there are more runs, and the margins follow the shares:

- **3**: 5 of 96 became 9 of 192, that is 5.2 to 4.7 points, narrower. The margin was not widened because S2 looked weaker there; it is measured more exactly instead.
- **2**: 5 of 144 became 8 of 216 (3.5 to 3.7 points). **5**: 3 of 144 became 5 of 216 (2.1 to 2.3 points).
- **7 is wider**: 5 to 7.5 points for what must be recorded, 3.1 to 4.7 points for what must not. These situations have been seen and only show whether something gets worse. The reason is the 18% above.
- **9**: one-task instructions 2 instead of 1. An equally good version fails in 6% instead of 15%; a version that really records 8% passes in only 24% (P 2%).
- **B failing on later messages no longer throws away the first message**: the field alone (Y) is new.

## Chance of passing

Simulated by the coordinator. Every message has its own rate, and the runs of a message resemble each other.

| All of stage 1 met | First draft | This plan |
|---|---:|---:|
| Like P in all that must be recorded, only fewer one-task instructions | 64% | 86% |
| Misses 1.5% of the decisions after reading the definition (S3 as measured in the second round) | 53% | 74% |
| Misses 5.6% of the decisions after reading the definition (S2 as measured in the second round) | 38% | 40% |
| Misses 9 points of the rules (F, the last attempt) | 2% | 2% |
| Misses 10 points of the decisions | 10% | 7% |
| Records 5% of the one-task instructions on later messages | 11% | 18% |
| Misses 10 points of set 6 | 11% | 20% |

Single criteria in this plan:

| # | What the version really does → chance of meeting it |
|---|---|
| 2 | stores 100% / 98% / 95% / 90% after reading the definition → 99% / 84% / 38% / 2% |
| 3 | stores 100% / 98.5% / 97% / 94.4% / 90% after reading the definition → 99% / 94% / 81% / 52% / 16% |
| 5 | records 0.9% / 1.8% / 3% / 5% / 7%, P 0.9% → 99% / 90% / 62% / 22% / 5% |
| 7, must be recorded | passes 100% / 95% / 90% / 85% of what P passes → 95% / 77% / 51% / 27% |

For Y, simulated by the author of the wordings, a version that is exactly as good as P (correlation between the runs of a message 0.5 to 0.65; 0.58 was measured on later rules): rules at most 9 fewer 91 to 94%, decisions at most 7 fewer 91 to 94%, and in stage 2 **rules with memory attached at most 3 fewer only 80 to 85%**, Sonnet 5.5 rules at most 3 fewer 84 to 88% and decisions 90 to 94%, each on one kind of message. So Y can be stopped in stage 2 by chance more often than B, which is expected to record more than P there.

## Rules

- A run that ends with an error of the client, the network, the login or a usage limit is not recorded and is repeated under the same key, counted apart; every other run counts.
- A message or a check that turns out to be wrong after the runs is not corrected; the result stands and the fault is described beside it. Messages marked `arguable` count like the others and are also given apart.
- **If a criterion fails, the wording is not changed and the test is not repeated** on these messages.
- Reported without a criterion: each round, both languages apart; for the first message the runs that loaded the definition, and of these the ones that stored something; ops left out by the field (each one listed, with the message), items saved as confirmed, input tokens, runs that wrote file memory, what was wrongly recorded, and with memory attached the runs that recorded the already recorded rule again.
- What does not go in is taken back: the field if X or nothing goes in, the line if Y or nothing goes in.
