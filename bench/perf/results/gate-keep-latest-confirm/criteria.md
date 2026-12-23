# The keep-latest gate on unseen data: criteria (registered 2026-12-23, before the measurement)

The relative gate of [gate-precision](../gate-precision/README.md) was not adopted and its code is reverted, so this branch has the
gate of [gate-keep-latest](../gate-keep-latest/README.md) again (`src/` identical to d7c60f0). Its rules were fixed before BEAM or
the reworded questions were opened for the gate, so both can confirm it. The two criteria it narrowly missed there stay as recorded.

What is known before this run: gate off and current gate (`origin/main` 9d807cc) on both sets, and totals of the relative gate, from
gate-precision. The keep-latest gate itself has not been run on either set.

Data, session definition and measures are those of [gate-precision/criteria.md](../gate-precision/criteria.md): BEAM batches
(`--unit anchor`, 1,720 questions) and 430 reworded LongMemEval-S questions. One run each. The rule is not changed afterwards.

For BEAM and for the reworded questions, each:

| # | measure | pass when |
|---|---|---|
| 1 | questions with every evidence turn | ≥ current gate |
| 2 | printed evidence turns, total | ≥ current gate |
| 3 | questions with the latest value | ≥ current gate |
| 4 | session precision | not more than 0.5 points below the current gate |

The purpose of this gate is to get evidence back, so higher precision is not required. Also reported: how many questions get a
different body than with the current gate (resume line left aside).
