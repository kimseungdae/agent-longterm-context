# Choosing the wording of the recording line. Rule, written before the runs

Committed before the first of these runs. Development, not the confirmation test ([plan-4.md](plan-4.md)).

**Why again.** The wording of caa50d5 was tried on 40 messages with instructions for one task only ("no emojis", "leave Sundays empty"). Haiku 5.5 recorded something in 13 of 40 runs, most of them the instruction widened into a standing
rule. v0.9.12 had not been run on these messages, so it is not known how much of this is new.

**Arms**, all in one queue on the same day, later message, default settings of Claude Code:

| Arm | Commit | Line at the end of the hook output |
|---|---|---|
| V | v0.9.12 | (a sentence inside the search reminder) `Record lasting user decisions, constraints, corrections, preferences, goals with context_apply (Hermes: alc_remember).` |
| W1 | 1027ebf | `First save user rules/decisions/changes beyond this task, even asides: ToolSearch context_apply (Hermes: alc_remember)` |
| W2 | 5a81023 | `First save lasting user rules/decisions/changes, even asides, but never limits for this task only (length, tone, omissions): ToolSearch context_apply (Hermes: alc_remember)` |

**Messages**: `bench/state-tools/messages-dev.json` as of f537143: 40 rules said in passing, 40 instructions for one task. Most were written by a model that did not see the wordings. Seven Korean ones had no lasting rule in them and were
replaced by the author of W1 and W2, before W2 was written. Six of the one-task messages also hold something that can be read as a lasting fact (`"arguable": true`; five English, one Korean). They stay in, and are also counted apart.

**What counts**: a run recorded something if one call of `context_apply`, `context_log` or `context_probe` succeeded.

## Steps

1. Haiku 5.5: 80 messages × V, W1, W2 = 240 runs.
2. A wording is **eligible** if it records the rules said in passing at least 10 points more often than V (4 more of 40), and records the one-task instructions in at most one run more than V.
3. Of the eligible, the one that recorded fewer one-task instructions is chosen; if equal, the one that recorded more rules; if still equal, the shorter one.
4. If none is eligible, there is no confirmation test. The result is reported as it is, and the wording is not changed again.
5. Sonnet 5.5: the 40 one-task instructions × V and the chosen wording = 80 runs. V is run in any case, because it is the published version. If the chosen wording records more than one run more than V here, that is reported as a reason not to start the confirmation test.
6. Haiku 5.5, chosen wording only: set 3, later message (60 runs) and the 36 situations of set 3 that must be recorded, in a long chat (36 runs and 18 turns of earlier chat).

A run that ends with an error of the client, the network or a usage limit is repeated. Nothing else is repeated.
