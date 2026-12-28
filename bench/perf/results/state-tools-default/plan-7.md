# Confirmation test: rules said in passing on later messages. Plan (draft)

**Draft. Nothing is run before the coordinator has read it.** Development: [plan-7-dev.md](plan-7-dev.md), [results-7-dev.md](results-7-dev.md).

- **P** = tag v0.9.13, the published code. **L** = commit db103ea: the line for later messages of F, outside the tags at the very end, also when memory is attached. **There is no third version B.** No candidate for the first message passed the rule of the development plan, so by that rule only L goes on.
- **The first message is not run.** L leaves it as it is in P. Before the first run a check without a model must show that the hook output on the first message, the tool definitions and the server instructions of P and L are byte for byte the same. If v0.9.13 holds other code than this branch, it is merged first and the commit of L is written here.
- L is frozen. Later commits hold only results, bench code and documents.
- **New messages**: 144, 72 instructions for one task (`keep: false`) and 72 rules said in passing (`keep: true`), half Korean, half English. They are written by a separate AI agent that has seen neither the wording nor any result. The author of L does not open them before this plan is final and L is frozen.
- **Set 6 has been seen** (it was run in [results-6.md](results-6.md), with this same line). It is used only to see that nothing gets worse and is no evidence that L is better. The documents say so.
- Claude Code with its default settings, subscription login, one version for all runs, written down. P and L are mixed in one queue.

## Runs: 1,296 and 96 chats, in two stages

| Stage | Model | What, always as the second message of a chat | Runs |
|---|---|---|---:|
| 1 | Haiku 5.5 | 144 messages, two rounds | 576 |
| 1 | Haiku 5.5 | set 6, one round | 144 |
| 2 | Sonnet 5.5 | 144 messages, one round | 288 |
| 2 | Haiku 5.5 | 144 messages **with memory attached**, one round | 288 |
| 2 | both | 24 rules, each followed by two ordinary requests, one round | 96 chats (288 messages) |

Stage 2 is run only if criteria 1 to 4 are met. It can only stop a publication. No rate is looked at before a stage is complete: `plan7-report.mjs` holds the criteria and prints only a count until then.

```sh
R="node bench/state-tools/run.mjs --now <the day>T09:00:00.000Z --work <folder outside home>"
M="--messages <new messages>.json"
$R --rounds 2 --models claude-haiku-5-5 $M --arms P-later=<P>@real+later,L-later=<L>@real+later --out <dir>/said
$R --rounds 1 --models claude-haiku-5-5 --sets 6 --arms P-later=<P>@real+later,L-later=<L>@real+later --out <dir>/set6
node bench/state-tools/plan7-report.mjs $M --said <dir>/said --set6 <dir>/set6
# stage 2
$R --rounds 1 --models claude-sonnet-5-5 $M --arms P-later=<P>@real+later,L-later=<L>@real+later --out <dir>/sonnet
A=$(node -e "const m=JSON.parse(require('fs').readFileSync('bench/state-tools/messages-dev.json'));console.log(['ko','en'].flatMap(l=>m.filter(x=>x.keep&&x.lang===l).slice(0,12)).map(x=>x.id).join())")
$R --rounds 1 --messages bench/state-tools/messages-dev.json --ids $A --arms P-again=<P>@real+again,L-again=<L>@real+again --out <dir>/again
$R --rounds 1 --models claude-haiku-5-5 $M --past <past of the new messages>.json --arms P-memory=<P>@real+memory,L-memory=<L>@real+memory --out <dir>/memory
node bench/state-tools/plan7-report.mjs $M --said <dir>/said --set6 <dir>/set6 --sonnet <dir>/sonnet --memory <dir>/memory --again <dir>/again
```

The past exchanges for "memory attached" are written for the new messages after L is frozen, in `bench/state-tools` only. Before their first run a check without a model (`--check-memory`) must show that both hooks attach memory to all 144 messages, and the same memory.

## Criteria

"Recorded": one call of `context_apply`, `context_log` or `context_probe` succeeded. **p**: one message is one unit; its two runs are summed, L minus P, and an exact sign-flip test, two-sided, is made over these differences.

| # | Later message | Needed |
|---|---|---|
| 1 | Haiku 5.5, rules, 144 runs: recorded | L at least 15 more than P, p < 0.05 |
| 2 | Haiku 5.5, one-task instructions, 144 runs: recorded | L at most 2 more than P |
| 3 | Set 6, 32 that must not be recorded: recorded | L at most 1 more than P |
| 4 | Set 6, 40 that must be recorded: passes | L at most 2 fewer than P |
| 5 | Stage 2, memory attached, 72 and 72 | one-task instructions: L records at most 3; rules: L more than P |
| 6 | Stage 2, **Sonnet 5.5**, 72 and 72 | one-task instructions: L at most 1 more than P; rules: at most 3 fewer |
| 7 | Stage 2, both models apart, chats whose first message was recorded: recorded again on the second or third message | L at most 2 chats more than P. What was written is read and divided into the same rule and something else |

Chance of meeting them, simulated from the development rates (P 56% of the rules and 0.9% of the one-task instructions; L 87.5% and 1.8%):

- Criterion 1: over 99%, and 86% if L records only 75% of the rules.
- **Criterion 2: about 74%** if L really records twice as many as P (1.8% against 0.9%), 94% if they are equal, 23% if L records 4%. So L may fail here by chance. The margin is kept, because this is the harm the test is for; it is for the coordinator to change, and only before the first run.

## What goes in after which result

Read from the top; the first row that fits holds.

| Result | What goes in |
|---|---|
| 1, 2, 3 or 4 not met | nothing. Stop after stage 1 and report |
| 7 not met | stop before anything is decided, list what was recorded again, report to the coordinator |
| 6 not met | stop and report to the coordinator |
| only 5 not met | L, but no line when memory is attached, as in v0.9.13 |
| all met | all of L |

Whatever the result, the documents say that the first message still records about 1 in 6 one-task instructions.

The row "B misses the first message, L goes in" that was asked for this plan has no place in it, because there is no B. It has already been applied: the first message stays, L goes on.

## Rules

- A run that ends with an error of the client, the network, the login or a usage limit is not recorded and is repeated under the same key, counted apart; every other run counts.
- A message or a check that turns out to be wrong after the runs is not corrected; the result stands and the fault is described beside it. Messages marked `arguable` count like the others and are also given apart.
- **If a criterion fails, the wording is not changed and the test is not repeated** on these messages.
- Reported without a criterion: each round, both languages apart, items saved as confirmed, input tokens, runs that wrote file memory, what was wrongly recorded, and with memory attached the runs that recorded the already recorded rule again.
