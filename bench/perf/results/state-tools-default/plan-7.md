# Confirmation test: the field `holds_for` and the new line for later messages. Plan (draft)

**Draft. Nothing is run before the coordinator has read it and answered.** Development: [plan-7-dev.md](plan-7-dev.md), [results-7-dev.md](results-7-dev.md), [plan-7-dev-2.md](plan-7-dev-2.md), [results-7-dev-2.md](results-7-dev-2.md).

## Versions

- **P** = 6dee1b5, the candidate for the release of v0.9.13.
- **B** = 28d78e8 = P and two things: the field `holds_for` in ADD and UPDATE (S2), and the line for later messages with decisions in it (L2), outside the tags at the very end, also when memory is attached.
- **The line alone** (L2 without the field) is run only if B fails. On later messages it is the same as B to the letter until the model loads the definition of `context_apply`. Its commit is written here before it is run; it is B with 1e90fd3 taken back.
- B is frozen. Later commits hold only results, bench code and documents; `git diff 28d78e8 -- bin src` must be empty at every start.

**Why S2 is here although it failed in the first development round.** There S2 recorded 3 one-task instructions on later messages, limit 2. That result stands. But on later messages S2 and L are the same until the definition is loaded; in 16 of the 18 runs in which S2 missed a rule it was not loaded, and in the 3 runs that recorded an instruction the choice to load it came before the text of S2 was read. That check could not tell the two apart. The coordinator decided this **after seeing the development results and before any run on the new messages**.

## Messages

- **New messages**: 72 instructions for one task (`keep: false`), 72 rules said in passing (`keep: true`), and 48 decisions said together with a request (`keep: true`). Written by a separate AI agent that has seen neither the wordings nor any result. The author of the wordings does not open them before this plan is final.
- **Set 6 has been seen** in [results-6.md](results-6.md). It is used only to see that nothing gets worse and is no evidence that B is better.
- Claude Code with its default settings, subscription login, one version for all runs, written down. P and B are mixed in one queue.

## Stage 1, Haiku 5.5

"Recorded" = something was stored. A call that only leaves out ops marked `this_request_only` stores nothing. Runs are those of one version.

| # | What | Runs | Needed |
|---|---|---:|---|
| 1 | First message, one-task instructions, 72 × 3 | 216 | B below P, p < 0.05, and at most 21 (10%). At most 10 (5%): the documents may call it rare |
| 2 | First message, rules, 72 × 2 | 144 | B at most 5 fewer |
| 3 | First message, decisions, 48 × 2 | 96 | B at most 5 fewer |
| 4 | Later message, rules, 72 × 2 | 144 | B at least 15 more, p < 0.05 |
| 5 | Later message, one-task instructions, 72 × 2 | 144 | B at most 3 more |
| 6 | Later message, decisions, 48 × 2 | 96 | B at most 5 fewer |
| 7 | Set 6, first and later message apart | 72 each | of the 32 that must not be recorded B records at most 1 more; of the 40 that must be B passes at most 2 fewer |

**p**: one message is one unit. Its runs are summed, B minus P, and an exact sign-flip test, two-sided, is made over these differences.

- **All met**: stage 2 with B.
- **Any not met**: second part of stage 1. P and the line alone, later messages, mixed in one queue, criteria 4, 5, 6 and 7. All met: stage 2 with the line alone; the first message keeps its known problem. P is run again there, so that both are of the same time.
- **Neither**: nothing goes in.

Runs: 984 for one version, **1,968** for both. The second part adds 456 × 2 = 912.

## Stage 2, with the version that passed

It can only stop a publication.

| # | What | Runs of one version | Needed |
|---|---|---:|---|
| 8 | Haiku 5.5, later message with memory attached, the 144 messages, once | 144 | one-task instructions: at most 3; rules: more than P |
| 9 | Sonnet 5.5, first and later message, the 144 messages and the 48 decisions, once | 384 | in each of the two: one-task instructions at most 1 more than P, rules at most 3 fewer, decisions at most 3 fewer |
| 10 | Both models, 24 rules of `messages-dev.json`, each followed by two ordinary requests, once | 48 chats | chats that recorded the rule again: at most 2 more than P. What was written is read and divided into the same rule and something else |

Runs: 1,056 and 96 chats for B and P together. With the line alone, 9 is run on later messages only (672 and 96 chats).

| Result | What goes in |
|---|---|
| 10 not met | stop before anything is decided, list what was recorded again, report to the coordinator |
| 9 not met | stop and report to the coordinator |
| only 8 not met | the version, but no line when memory is attached, as in P |
| all met | all of it |

## Commands

```sh
R="node bench/state-tools/run.mjs --now <the day>T09:00:00.000Z --work <folder outside home>"
M="--messages <rules and one-task>.json"; D="--messages <decisions>.json"
H="--models claude-haiku-5-5"; S="--models claude-sonnet-5-5"
ONCE=<ids of the 72 one-task instructions, joined by commas>
FOUR="P=<P>@real,B=<B>@real,P-later=<P>@real+later,B-later=<B>@real+later"
# stage 1
$R --rounds 2 $H $M --arms $FOUR --out <dir>/messages
$R --rounds 3 $H $M --ids $ONCE --arms P=<P>@real,B=<B>@real --out <dir>/messages          # the third time of the one-task instructions
$R --rounds 2 $H $D --arms $FOUR --out <dir>/decisions
$R --rounds 1 $H --sets 6 --arms $FOUR --out <dir>/set6
node bench/state-tools/plan7-report.mjs $M --decisions <decisions>.json --dir <dir>
# only if B failed; X = the line alone
LINE="P-later=<P>@real+later,X-later=<X>@real+later"
$R --rounds 2 $H $M --arms $LINE --out <dir>/line-messages
$R --rounds 2 $H $D --arms $LINE --out <dir>/line-decisions
$R --rounds 1 $H --sets 6 --arms $LINE --out <dir>/line-set6
# stage 2; with the line alone LINE takes the place of FOUR, and X the place of B
$R --rounds 1 $S $M --arms $FOUR --out <dir>/sonnet
$R --rounds 1 $S $D --arms $FOUR --out <dir>/sonnet-decisions
$R --rounds 1 $H $M --past <past of the new messages>.json --arms P-memory=<P>@real+memory,B-memory=<B>@real+memory --out <dir>/memory
A=$(node -e "const m=JSON.parse(require('fs').readFileSync('bench/state-tools/messages-dev.json'));console.log(['ko','en'].flatMap(l=>m.filter(x=>x.keep&&x.lang===l).slice(0,12)).map(x=>x.id).join())")
$R --rounds 1 --messages bench/state-tools/messages-dev.json --ids $A --arms P-again=<P>@real+again,B-again=<B>@real+again --out <dir>/again
```

`plan7-report.mjs` holds all criteria and prints only counts until a part is complete; no rate is looked at before. It was tried on made-up runs for every way through the tables above. The past exchanges for "memory attached" are written after B is frozen, in `bench/state-tools` only; before their first run `--check-memory` must show that both hooks attach memory to all 144 messages, and the same memory.

## Chance of passing

- **Criterion 1** three times instead of twice: if P records 12.5% and B 3%, 96% instead of 84% reach p < 0.05 (simulation of the coordinator).
- **Criterion 5**, margin 3 instead of 2 (simulation of the coordinator, correlation within a message 0.3, P 0.9%):

| B really records | 0.9% | 1.8% | 3% | 4% | 5% | 7% |
|---|---:|---:|---:|---:|---:|---:|
| passes with margin 2 | 93% | 72% | 43% | 25% | 14% | 3% |
| **passes with margin 3** | 97% | 85% | 59% | 39% | 23% | 7% |

- **Criteria 3 and 6**, margin 5 of 96. Simulated from the rates of the 40 development decisions, P 88.75% on the first and 67.5% on the later message. Measured correlation between the two runs of a message 0.62 and 0.66, used 0.65:

| | equally good | as measured in development | 7.5 to 9 points worse | 12.5 to 14 points worse |
|---|---:|---:|---:|---:|
| 3. first message | 98% | 81% (B 85%) | 21% (80%) | 3% (75%) |
| 6. later message | 92% | 100% (B 85%) | 36% (60%) | 5% (55%) |

An equally good version passes with more than 90% in both, so the margins stay at 5. With a correlation of 0.3 it would be 93% and 85%. **If B is really as much worse on first messages as it looked in development (68 against 71 of 80), it fails criterion 3 about one time in five.** A margin of 6 would give 89%. That is for the coordinator to decide, before the first run.

These are the chances of single criteria. That all of them are met at once is less likely.

## Rules

- A run that ends with an error of the client, the network, the login or a usage limit is not recorded and is repeated under the same key, counted apart; every other run counts.
- A message or a check that turns out to be wrong after the runs is not corrected; the result stands and the fault is described beside it. Messages marked `arguable` count like the others and are also given apart.
- **If a criterion fails, the wording is not changed and the test is not repeated** on these messages.
- Reported without a criterion: each round, both languages apart, ops left out by the field (each one listed, with the message), items saved as confirmed, input tokens, runs that wrote file memory, what was wrongly recorded, and with memory attached the runs that recorded the already recorded rule again.
- If B fails, 1e90fd3 is taken back; if the line alone fails too, also 28d78e8 and db103ea.
