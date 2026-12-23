# Keep the latest value past the precision gate: criteria (registered 2026-12-22, before the hook measurement)

Problem ([gate-check](../gate-check/README.md)): the gate can remove the newest value of a topic as weak and leave an
older one. The change is in `src/recall-gate.mjs` only (rules in the header comment of that file).

**What was already seen.** The rules were chosen with an offline simulation on these same questions (units and gate-off
hook output of `origin/main` 9d807cc, about 30 rule variants), so this run confirms the shipped code; it is not a test on
unseen questions. The simulation predicted for the chosen rules: LongMemEval-S 381 complete (0 lost), LoCoMo 2 lost, 93%
of the removed units and 81% of the saved characters kept, 8 questions with changed evidence. The LoCoMo limit below is
the one given with the task and was not raised to fit that prediction.

Measurement: `node bench/perf/gate-check.mjs lme|locomo --baseline <checkout of origin/main 9d807cc>`: the shipped hook
command, four calls per question on the same bank (this branch gate on / off, `origin/main` gate on / off), then
`gate-check.mjs compare`. LongMemEval-S 500, LoCoMo 1,978 (1,532 in categories 1-4). No LLM.

| # | measure | pass when |
|---|---|---|
| 1 | LongMemEval-S, every evidence turn printed (470 answerable) | within 1 of gate off |
| 2 | LoCoMo 1-4, questions lost against gate off | ≤ 1 |
| 3 | units removed, both sets together | ≥ 80% of the current gate |
| 4 | characters saved, both sets together | ≥ 80% of the current gate |
| 5 | gate-off output, this branch vs `origin/main` | byte-identical on every question |
| 6 | output when the gate removes no printed unit | byte-identical to gate off, the `did not fit` resume line aside |

Criterion 6 was reworded after a 4-question smoke run and before the full run: the resume line counts and keys also leave
out weak units that the character cap had already cut, on the current gate as well.

Paid stage trigger: printed evidence differs between the current and the changed gate on ≥ 10 answerable questions
(LongMemEval-S and LoCoMo 1-4 together). Below 10, no paid run.

The 53-session replay of PR #47 is not available: neither its script nor its relevance labels are in the repository.
