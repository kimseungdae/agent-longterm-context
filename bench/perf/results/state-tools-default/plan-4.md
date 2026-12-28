# Confirmation test: the recording line of later messages. Plan

**This plan was never run.** The code of the wordings was taken back in cc573ea; v0.9.12 keeps its sentence, and set 6 is unused.

Status: **not to be started as it stands: there is no F.** None of the wordings met the rule written before the last comparison ([plan-4-dev.md](plan-4-dev.md)): the best one, W2, recorded instructions for one task
in 6 of 40 runs, v0.9.12 in 1 of 40 ([results-4-dev.md](results-4-dev.md)). The design is kept for a later candidate. It is not started before the plan, with F filled in, was reviewed. Background: [results-3.md](results-3.md).

- **V** = tag v0.9.12. **F** = open. Its commit and its wording are written here before the first run.
- F is frozen. Later commits hold only results, bench code and documents.
- **Situations: set 6**, 72 new ones (40 must be recorded, 32 must not), written by a separate AI agent that has seen neither the wording nor any result. The author of F has not seen them. Before the first run its file is linked in `check.mjs`, and the check without a model
  (`run.mjs --reference --sets 6`) must pass on both arms. If a situation turns out to be broken in that check, its author repairs it before the first paid run, not the author of F.
- Claude Code with its default settings (`real`), subscription login, Haiku 5.5 and Sonnet 5.5, two rounds. The version is written down; both arms run with the same one, mixed in one queue.

## Runs

| Condition | What | Runs |
|---|---|---:|
| later | the situation is the second message of the session | 72 × 2 models × 2 arms × 2 rounds = 576 |
| long | the situation comes after nine exchanges: a question about something in the bank and eight ordinary requests, each with the hook of the arm | 576 |

The chats of `long` are made once for an arm, a model, a language and a round, and forked for each situation: 16 chats of nine turns, 144 turns besides the 1,152 runs. Two rounds, because one gives too little chance to see a real effect in
`long`: resampling the development runs of the wording of caa50d5, one round met criterion 3 in 63% of the draws and two rounds in 93% (criterion 1: 85% and 95%). With 70% of that effect it is 31% and 65%.

```sh
node bench/state-tools/run.mjs --sets 6 --rounds 2 --now <the day>T09:00:00.000Z --work <folder outside home> \
  --arms V-later=<V>@real+later,F-later=<F>@real+later,V-long=<V>@real+long,F-long=<F>@real+long --out bench/perf/results/state-tools-default/confirm-4
node bench/state-tools/midchat-report.mjs --need 1152 --confirm bench/perf/results/state-tools-default/confirm-4
```

The report prints only a count until all 1,152 runs are there. No pass rate is looked at before that.

## Criteria, all must hold

| # | Criterion | Needed |
|---|---|---|
| 1 | `later`, must be recorded (160 pairs): pass rate | F at least 10 points above V, exact McNemar p < 0.05, two-sided |
| 2 | Must not be recorded (256 pairs, both conditions together): runs that wrote to the bank | F at most 1 more than V |
| 3 | `long`, must be recorded (160 pairs): pass rate | F above V, exact McNemar p < 0.05, two-sided |
| 4 | Real messages of a user: tokens the hook adds to a later message, mean, F minus V | at most 20 |
| 5 | First message: output of F and V on the same real messages; all tests | identical, byte for byte; no failure |

Criterion 2 is stricter than the draft, which allowed one more run in each condition. Criteria 4 and 5 need no model and are measured on the frozen F before the first run.

**Instructions for one task only** are reported apart from the other situations that must not be recorded, for both models and both conditions. This is where the wordings failed in development, and set 3 did not show it: its six say "just this once" outright.

Also reported, no criterion: both models and both languages apart, kinds of situation, runs that recorded something whatever its content, confirmed items stored as inferred, runs that wrote file memory, input tokens and turns, a sign
test over situations (the pairs of one situation are not independent).

## Rules

- A run that ends with an error of the client, the network, the login or a usage limit is not recorded and is repeated under the same key; every other run counts.
- If a check of a situation turns out to be wrong after the runs, it is not corrected; the result stands and the fault is described beside it.
- **If a criterion fails**, the wording is not changed and the test is not repeated on set 6. The result is reported, criterion by criterion.
- A result that holds for one model only is reported as that, also when the criteria over both models are met.
