# A more precise gate: result (2026-12-22) — not adopted

**The rule raised session precision by more than 3 points only on the data it was chosen on (LoCoMo 18.2% → 21.8%,
LongMemEval-S 18.9% → 22.1%). On data it had not seen, precision hardly moved: reworded questions 9.8% → 10.4%, BEAM
12.8% → 12.6%.** On the reworded questions it also lost evidence. Criterion 5 failed, so the rule is not adopted, the
criteria stay as registered, the rule was not adjusted afterwards, and the paid accuracy stage was not run. The code
of this change was reverted; the measuring tool stays.

Criteria and definitions, committed before the measurement: [criteria.md](criteria.md). Current gate = `origin/main` 9d807cc,
changed gate = 20f36e0. No LLM was used.

## Criteria

| # | data | needed | gate off | current gate | changed gate | |
|---|---|---|---:|---:|---:|---|
| 1 | LoCoMo session precision | ≥ 21.2% | 14.8% | 18.2% | 21.8% | pass |
| 2 | LoCoMo 1-4, questions lost against gate off | ≤ 1 | – | 5 | 1 | pass |
| 3 | LongMemEval-S, every evidence turn | ≥ 381 | 381 | 380 | 381 | pass |
| 4 | characters saved, both sets | ≥ 1,176,495 | – | 1,176,495 | 1,982,898 (169%) | pass |
| 5 | reworded: every evidence turn | ≥ 151 | 151 | 151 | 148 | **fail** |
| 5 | reworded: evidence turns printed | ≥ 344 | 345 | 344 | 341 | **fail** |
| 5 | reworded: latest value kept (of 66) | ≥ 40 | 41 | 40 | 40 | pass |
| 5 | reworded: session precision | > 9.8% | 9.6% | 9.8% | 10.4% | pass |
| 5 | BEAM batches: every evidence turn | ≥ 421 | 423 | 421 | 421 | pass |
| 5 | BEAM batches: evidence turns printed | ≥ 1,700 | 1,706 | 1,700 | 1,704 | pass |
| 5 | BEAM batches: latest value kept (of 162) | ≥ 115 | 115 | 115 | 115 | pass |
| 5 | BEAM batches: session precision | > 12.8% | 12.4% | 12.8% | 12.6% | **fail** |
| 6 | gate-off output identical to `origin/main` | all | – | – | 500 + 1,978 (+ 430 reworded) identical | pass |

Resume and gate drop tests passed (full suite: 295 tests, 291 passed, 0 failed, 4 skipped).

Characters attached over all questions, against gate off: reworded 61,558 fewer (current gate 9,065); BEAM batches 163,668
fewer (current gate 316,361, so the changed gate cuts less there). BEAM with smaller sessions (one plan topic, not a
criterion): precision 4.8% / 5.2% / 5.3%, every evidence turn 516 / 509 / 510.

## The rule that was tried

When at least one session passes the absolute threshold, each session is compared with the strongest one: weight of the topic
words matched together in one passage, times (1 + 0.3 ln(matching turns)). It stays at 0.6 of the strongest score (0.3 for
counting and listing questions), with the bar capped at twice the absolute threshold. The top 3 search results stay when they
hold a topic word. The latest-value rules of [gate-keep-latest](../gate-keep-latest/README.md) stay on top.

Offline curve on the selection data (every evidence turn lost against gate off / session precision):

| LoCoMo point | precision | lost | LongMemEval-S, every evidence turn |
|---|---:|---:|---:|
| gate off | 14.8% | 0 | 381 |
| current gate | 18.2% | 5 | 380 |
| gate-keep-latest | 18.0% | 2 | 381 |
| relative score only, 0.3 | 20.4% | 3 | 379 |
| relative score only, 0.4 | 23.8% | 6 | 372 |
| relative score only, 0.5 | 28.5% | 15 | 364 |
| relative score only, 0.6 | 35.6% | 51 | 347 |
| search rank below 5 | 25.9% | 28 | 344 |
| **chosen rule** | **21.8%** | **1** | **381** |

Dropped because they cost evidence or gave nothing: removing sessions whose words are covered by another session, scoring two
neighbouring turns, keeping sessions that add a new word, removing context lines. Refilling freed space was not tried on the
hook: of the sessions it would add, 4.3% (LoCoMo) and 2.2% (LongMemEval-S) were evidence.

## Limits

- Several thousand rule variants were compared on the selection data. The gap to the unseen data is what such a search produces.
- Both selection sets ask in the words of the conversation. When the question uses other words, the evidence session has a low
  word score, and comparing it with the strongest session removes it.
- BEAM batches hold 60-300 messages, so few sessions compete and the gate changes little (output differs from the current gate on
  77 of 1,720 questions).
- Per-question results of the two confirmation sets were not read to explain the failure, so that they can be used again.

## Real Korean prompts

Reported without a threshold: [korean-prompts.md](korean-prompts.md).

## Data

`lme-s500.jsonl`, `locomo.jsonl`, `reworded.jsonl`, `beam-batches.jsonl`, `beam-topics.jsonl`: one row per question with counts and
hashes, no question or conversation text. BEAM: Hugging Face `Mohammadta/BEAM`, licensed CC BY-SA 4.0; the rows here carry only
question numbers derived from its order and our own counts.

```sh
node bench/perf/gate-check.mjs precision --rows bench/perf/results/gate-precision/locomo.jsonl
```
