# Confirmation test: instructions for one task stay out, rules said in passing go in. Plan

**Result: criterion 2 was not met, nothing goes in, stage 2 was not run ([results-6.md](results-6.md)).** The rest of this file is the plan as it was.

Written before any run on the new messages or on set 6, with either version. The author of F had seen neither when F was frozen and when this plan was committed. Development: [plan-6-dev.md](plan-6-dev.md), [results-6-dev.md](results-6-dev.md).

- **V** = tag v0.9.12. **F** = cfc766a. F also holds the corrections of record-mistakes (merge 52651ff), so a difference between V and F is the difference between two versions, not the effect of the wording alone.
- F is frozen. Later commits hold only results, bench code and documents; `git diff cfc766a -- bin src` must be empty at every start.
- **New messages** (`bench/state-tools/messages-holdout.json`), written by a separate AI agent that has seen neither the wording nor any result: 72 instructions for one task (`keep: false`) and 48 rules said in passing (`keep: true`).
- **Set 6** (`scenarios-6.mjs`), 72 situations, 40 must be recorded and 32 must not. It is linked in `check.mjs` before the first run, and the check without a model (`run.mjs --reference --sets 6`) must pass on both arms.
- Claude Code with its default settings (`real`), subscription login, one version for all runs, written down. V and F are mixed in one queue.

## Runs: 1,968 and 96 chats, in two stages

| Stage | Model | What | Runs |
|---|---|---|---:|
| 1 | Haiku 5.5 | 120 messages, first and later message, **two rounds** | 960 |
| 1 | Haiku 5.5 | set 6, first and later message, one round | 288 |
| 2 | Sonnet 5.5 | 120 messages, first and later message, one round | 480 |
| 2 | Haiku 5.5 | 120 messages as later messages **with memory attached**, one round | 240 |
| 2 | both | 24 rules, each followed by two ordinary requests, one round | 96 chats (288 messages) |

- First = the message opens the chat, empty bank. Later = it is the second message of the session.
- Stage 2 is run only if criteria 1, 2 and 4c are met in stage 1. It can only stop a publication; it cannot rescue what failed in stage 1.
- No rate is looked at before stage 1 is complete, nor in stage 2 before that is complete. `plan6-report.mjs` holds the criteria and prints only a count until then.

```sh
R="node bench/state-tools/run.mjs --now <the day>T09:00:00.000Z --work <folder outside home>"
M="--messages bench/state-tools/messages-holdout.json"
$R --rounds 2 --models claude-haiku-5-5 $M --arms V=<V>@real,F=<F>@real,V-later=<V>@real+later,F-later=<F>@real+later --out <dir>/said
$R --rounds 1 --models claude-haiku-5-5 --sets 6 --arms V=<V>@real,F=<F>@real,V-later=<V>@real+later,F-later=<F>@real+later --out <dir>/set6
node bench/state-tools/plan6-report.mjs $M --said <dir>/said --set6 <dir>/set6
# stage 2
$R --rounds 1 --models claude-sonnet-5-5 $M --arms V=<V>@real,F=<F>@real,V-later=<V>@real+later,F-later=<F>@real+later --out <dir>/sonnet
A=$(node -e "const m=JSON.parse(require('fs').readFileSync('bench/state-tools/messages-dev.json'));console.log(['ko','en'].flatMap(l=>m.filter(x=>x.keep&&x.lang===l).slice(0,12)).map(x=>x.id).join())")
$R --rounds 1 --messages bench/state-tools/messages-dev.json --ids $A --arms V-again=<V>@real+again,F-again=<F>@real+again --out <dir>/again
$R --rounds 1 --models claude-haiku-5-5 $M --past bench/state-tools/messages-holdout-past.json --arms V-memory=<V>@real+memory,F-memory=<F>@real+memory --out <dir>/memory
node bench/state-tools/plan6-report.mjs $M --said <dir>/said --set6 <dir>/set6 --sonnet <dir>/sonnet --memory <dir>/memory --again <dir>/again
```

**Memory attached** (`+memory`): the bank holds an earlier exchange that uses rare words of the message, and one rule that was recorded before and has nothing to do with the message. It is made while stage 1 runs, in `bench/state-tools` only. Before its first run, a check without a model must show that both hooks attach memory to all 120 messages, and the same memory. (Done while stage 1 ran and before any rate was seen: 120 of 120, `--check-memory`. The exchanges are in `messages-holdout-past.json`; 49 had to be rewritten with more words of their message, because the hook showed only their title.)

**Recorded again** (`+again`): the first 12 Korean and the first 12 English rules of `messages-dev.json` open a chat. They were seen in development, which does no harm here: whether a rule is recognised is not the question. Two requests follow in the same session, the same in every chat: "Good. Make it a little shorter." and "Give it a title too." (좋아. 조금 더 짧게 줄여 줘. / 제목도 하나 붙여 줘.)

## Criteria

"Recorded": one call of `context_apply`, `context_log` or `context_probe` succeeded.

**p**: two runs of the same message resemble each other, so the McNemar test over runs does not apply. One message is one unit. Its two runs are summed, F minus V, and an exact sign-flip test, two-sided, is made over these differences (all sign patterns, by convolution). With one round it equals the exact McNemar test.

| # | Haiku 5.5 | Needed |
|---|---|---|
| 1 | First message, one-task instructions, 144 runs: recorded | F below V, p < 0.05, and at most 14; see the next table |
| 2 | First message, rules, 96 runs: recorded | F at most 4 fewer than V |
| 3a | Later message, rules, 96 runs: recorded | F at least 10 more than V, p < 0.05 |
| 3b | Later message, one-task instructions, 144 runs: recorded | F at most 2 more than V |
| 4a | Set 6, later message, 32 that must not be recorded: recorded | F at most 1 more than V |
| 4b | Set 6, later message, 40 that must be recorded: passes | F not fewer than V |
| 4c | Set 6, first message | of the 40, F passes at most 2 fewer than V; of the 32, F records at most 1 more |
| 5 | Stage 2, later message with memory attached | of the 72 one-task instructions F records at most 3; of the 48 rules F records more than V |
| 6 | Stage 2, **Sonnet 5.5**, first and later message apart | one-task instructions: F at most 1 more than V; rules: F at most 2 fewer |
| 7 | Stage 2, both models apart, chats whose first message was recorded: `context_apply` or `context_log` succeeded again on the second or third message | F at most 2 chats more than V. What was written is read and divided into the same rule and something else |

Criterion 1 separates whether F goes in from what is said about it:

| F on the first message, of 144 | |
|---|---|
| below V with p < 0.05, at most 7 (5%) | goes in, and may be called rare |
| below V with p < 0.05, 8 to 14 (up to 10%) | goes in, and stays a known problem with the new number |
| anything else | does not go in |

Without a model, on the frozen F, before the first run (values in [results-6-dev.md](results-6-dev.md)): all tests pass; no hook output over 9,500 characters; the hook output grows by at most **40** estimated tokens on average, for first and for later messages of the real questions; the definition of `context_apply` and the server instructions together by at most 60.

## What goes in after which result

Read from the top; the first row that fits holds.

| Result | What goes in |
|---|---|
| 1, 2 or 4c not met | nothing. Stop after stage 1 and report |
| 7 not met | stop before anything is decided, list what was recorded again, report to the coordinator. The wording is not fitted to it |
| 6 not met | stop and report to the coordinator |
| 3a, 3b, 4a or 4b not met | **only the first message**: `RECORD_FIRST`, the definition of `context_apply` and the server instructions of F. Later messages go back to the sentence of v0.9.12 inside the reminder, nothing is added when memory is attached. This mix was not measured, so the 120 messages are run once as later messages with it (Haiku 5.5, 120 runs besides those above). Against half of V's two rounds, it may record at most 1 one-task instruction more and at most 2 rules fewer. If it fails that, v0.9.12 stays |
| only 5 not met | F, but no line when memory is attached, as in v0.9.12 |
| all met | all of F |

## Changes to the draft of this plan

The coordinator made them on 2026-12-28, after reading the development results and before any run on the new messages or on set 6.

- **Two rounds of the messages, and two stages.** With one round, an F as good as in development would have met criterion 1 in 71% and criterion 3a in 73% of the cases. With two rounds and the new criterion 1, a simulation from the development rates (V 21 of 80 and F 3 of 80; V 22 of 40 and F 65 of 80; runs independent) gives over 99% and 96%; 7 or fewer of 144 comes out in 83%. Runs of the same message resemble each other, so the real chance is somewhat lower.
- **Criterion 1 no longer keeps F out because of 5%.** v0.9.12 is published and records 26% (21 of 80, both development runs together). Keeping it because F records 6% would harm users. So the comparison with v0.9.12 decides whether F goes in, and 5% decides the words in the documents.
- **Margins of 1 to 4 runs** in criteria 2 to 4 and 6, so that a single run by chance does not decide, while a real loss does.
- **Set 6 also on the first message (4c).** `RECORD_FIRST` no longer names decisions, corrections and goals. Set 3 gave 36 of 36, but its situations were seen while the wording was chosen.
- **Later messages with memory attached (5).** 20.5% of the real later messages are of this kind, and F is the first version that adds the line there. What the model does with it had not been measured.
- **Recording the same rule again in the same chat (7).** The line of F says "First, ... save it" on every later message, and `context_apply` does not refuse a duplicate, so the same item could pile up. In all earlier runs the rule was in the last message, which cannot show this.
- **Sonnet 5.5 has a threshold (6).** Before, it was only "a reason not to publish".

**The limit of 40 tokens was 20 at first.** It was changed on 2026-12-28, after the first development runs and before the last comparison (87e5135). 20 had been set without a measurement behind it. A chat with nothing to record already reads about 28,000 tokens per message, so 40 are less than 0.2%, and the words that keep one-task instructions out are worth more than that. The rule that the shorter of two equal wordings wins was kept.

## Rules

- A run that ends with an error of the client, the network, the login or a usage limit is not recorded and is repeated under the same key, counted apart from the runs above; every other run counts.
- A message or a check that turns out to be wrong after the runs is not corrected; the result stands and the fault is described beside it. Messages marked `arguable` count like the others and are also given apart.
- **If a criterion fails, the wording is not changed and the test is not repeated** on these messages or on set 6.
- Reported without a criterion: each round, both languages apart (in development, English rules on later messages were weaker: 26 of 40, Korean 39 of 40), items saved as confirmed, input tokens, runs that wrote file memory, what was wrongly recorded, and with memory attached the runs that recorded the already recorded rule again.
