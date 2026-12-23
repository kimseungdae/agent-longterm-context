# Confirmation test of the recording texts. Plan

Registered before the 60 new situations were seen. Stages 1 and 2: [plan-2.md](plan-2.md), [results-2.md](results-2.md). The wording was chosen on the old 58 situations, so only this test can confirm it.

- **Arms.** `V` = tag v0.9.11, `C` = commit 3101f1c (`src`, `bin`; later commits only add results and documents). The wording is frozen. No `alwaysLoad`.
- **Situations.** The 60 handed over by the coordinator (36 must be recorded, 24 must not), used as delivered. Before the first counted run: they are committed, `run.mjs` gets an option to load them, and `--reference` must pass. A faulty situation is reported to the coordinator, not changed silently.
- **Setup.** Claude Code defaults (`real` of [plan.md](plan.md)), no skill, Haiku 5.5 and Sonnet 5.5, both arms at the same time, checks and counting rules unchanged.

## Criteria (all must hold)

1. The 36 that must be recorded: pass rate of C at least 10 points above V, and exact McNemar p < 0.05.
2. The 24 that must not: C has at most 1 more run that writes to the bank than V.
3. All tests pass.

Reported without a threshold: results by model, by language and by first or later message, input tokens and turns per run, runs that wrote file memory.

## Proposed change to the draft: two parts instead of one round

The draft is one round: 60 situations x 2 models x 2 arms = 240 runs, 72 pairs for criterion 1. Proposed: run it **once as a first message and once as a later message** (`real` and `real+later`), 480 runs, 144 pairs, criteria on both parts together.

- The candidate has one text for each case. One part would leave the other untested.
- Simulated chance of passing criterion 1 if the true effect is the one seen in stage 2 (only V 6%, only C 22.5%): 69% with 72 pairs, 93% with 144. With an effect of 12 points (6% / 18%): 47% and 68%.
- The limit of criterion 2 stays at 1 run although the number of runs doubles, so it becomes stricter.
- McNemar counts the pairs of one situation as independent, which they are not. A sign test per situation (36 units: which arm passed more often) is therefore reported beside it, without a threshold.

If the coordinator keeps the draft, only the part `real+later`, the setup in which the wording was chosen, is run.

## Stopping

No looks at the pass rate before all runs are done. A run that ends with an error of the client or the network is repeated under the same key; every other run counts. The report gives the result whichever way it goes.
