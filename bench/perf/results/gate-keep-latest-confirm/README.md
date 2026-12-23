# The keep-latest gate on unseen data: result (2026-12-23)

**Every registered criterion passed on both sets, but only because almost nothing changed: evidence and latest values are equal to the
current gate, not better.** The output body differs from the current gate on 7 of 430 reworded questions and 31 of 1,720 BEAM
questions. These sets show that the gate does no harm to evidence; the gain it was made for shows only on
the sets it was chosen on ([gate-keep-latest](../gate-keep-latest/README.md)), where two criteria were narrowly missed.

Criteria, committed before the run: [criteria.md](criteria.md). Current gate = `origin/main` 9d807cc, keep-latest = 94854fc
(`src/` identical to d7c60f0). No LLM was used.

| data | measure | needed | gate off | current gate | keep-latest | |
|---|---|---|---:|---:|---:|---|
| reworded (430) | every evidence turn | ≥ 151 | 151 | 151 | 151 | pass |
| | evidence turns printed | ≥ 344 | 345 | 344 | 344 | pass |
| | latest value kept (of 66) | ≥ 40 | 41 | 40 | 40 | pass |
| | session precision | ≥ 9.3% | 9.6% | 9.8% | 9.8% | pass |
| BEAM batches (1,720) | every evidence turn | ≥ 421 | 423 | 421 | 421 | pass |
| | evidence turns printed | ≥ 1,700 | 1,706 | 1,700 | 1,700 | pass |
| | latest value kept (of 162) | ≥ 115 | 115 | 115 | 115 | pass |
| | session precision | ≥ 12.3% | 12.4% | 12.8% | 12.5% | pass |

Against the keep-latest gate: on BEAM it attaches 164,888 more characters than the current gate (it saves 151,473 against gate off; the
current gate saves 316,361) and brings back no evidence for them. BEAM questions that got only a pointer: 34 with the current gate,
14 with keep-latest. On the reworded questions it saves 11,388 characters (current gate 9,065).

Gate-off and current-gate outputs are identical to those of the gate-precision run on every row of both sets.

`reworded.jsonl` and `beam-batches.jsonl` hold counts and hashes per question, no text. BEAM: Hugging Face `Mohammadta/BEAM`,
licensed CC BY-SA 4.0. Per-question results were not read, only totals.
