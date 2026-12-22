# Fewer input tokens on the hook path: diagnosis and candidates (no model)

2026-12-22, Node 24.24.0, Windows 11. Base: `origin/main` 9d807cc (v0.9.10). v0.9.10 raised input tokens per answer from
20,006 to 26,326 (+32%) on LongMemEval-S ([stage 3](../recall-resume-v0.9.10/stage3-results.md)). This page says where
they come from and compares three candidates; the paid runs are pre-registered in [plan.md](plan.md).

## Where the tokens go

Full output: [diagnosis.md](diagnosis.md) (`bench/perf/hook-token-diag.mjs` on the stage 3 rows). The split is a fitted
model (every tool call is one more turn, and each turn sends the system text, tool definitions and ledger again); its
sum is within 3% of the measured mean per arm, but single answers are off by 3,700 tokens (rmse).

Tokens per answer, B (v0.9.10) against A (before) and B0 (bigger tool budget, no resume):

| Part | A | B0 | B | B − A |
|---|---:|---:|---:|---:|
| first turn: system text, guide, tool definitions | 11,212 | 11,212 | 11,212 | 0 |
| first turn: hook ledger (the note line is about 40 tokens of it) | 2,681 | 2,681 | 2,679 | −2 |
| later turns: fixed part sent again | 4,406 | 4,025 | 6,458 | +2,052 |
| later turns: ledger sent again | 1,058 | 966 | 1,539 | +481 |
| resume results | 0 | 0 | 2,619 | +2,619 |
| `context_recall` results (budget 1500 → 8000) | 613 | 2,206 | 1,959 | +1,346 |
| `context_read` results | 118 | 118 | 145 | +27 |

- **Resume calls that were not needed.** 273 of 1,000 answers called resume; 142 of them already had every evidence turn
  on page 1. Those calls cost about 3,143 tokens per answer over all answers, half of the +6,320. Accuracy with page 1
  complete was 127 / 142 with the call and 607 / 636 without it (not a controlled comparison: harder questions call more).
- Resume brought new evidence in 81 of the 273. 30 of the callers were questions with no answer.
- **The same evidence twice.** 40.5% of a resume page is agent messages that page 1 already showed as a narrower excerpt,
  31.7% is new agent text, 23.1% new user messages. Every evidence turn that resume added (87) was a user message.
- No-answer questions cost 66,320 tokens each in B (35,830 in A): the model searches several times, up to 30,000
  characters per result.

## Candidates

- **C1**: resume pages of 4000 tokens instead of 8000, with the next key.
- **C2**: C1, and the page leaves out agent messages already on page 1 and cuts other agent excerpts to 200 characters.
- **C3**: C2, and a key only when a user hit ranked in the first 20 (agent: first 5) did not fit; `context_recall` budget 5000
  with narrower agent excerpts; a conditional note; a shorter tool description.

LongMemEval-S, 470 answerable questions (`bench/longmemeval/hook-token-diet.mjs`). Counts are questions with every
evidence turn printed; "one recall" is one `context_recall` with the question sentence on top of page 1.

| | keyed | keyed though page 1 is complete | page 1 | + resume once | + resume to the end | resume tokens once / to the end | page 1 + one recall | recall tokens | + its resume page |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| v0.9.10 | 461 | 372 | 380 | 426 | 426 | 6,281 / 6,281 | 443 | 7,549 | 459 |
| C1 | 461 | 372 | 380 | 408 | 426 | 3,803 / 6,427 | 443 | 7,549 | 454 |
| C2 | 450 | 361 | 380 | 426 | 426 | 2,767 / 2,767 | 443 | 7,548 | 454 |
| **C3** | 272 | 190 | 380 | 424 | 424 | 2,867 / 2,868 | 429 | 4,773 | 448 |

LoCoMo, the 298 questions of run.mjs's plan (`evidence_recall.mjs --resume`; not used to choose any value):

| | keyed | page 1 | + resume once | + resume to the end | resume characters once / to the end |
|---|---:|---:|---:|---:|---:|
| v0.9.10 | 251 | 224 | 245 | 245 | 16,918 / 16,918 |
| C1 | 251 | 224 | 241 | 245 | 12,841 / 17,237 |
| C2 | 250 | 224 | 241 | 245 | 12,897 / 17,359 |
| **C3** | 240 | 224 | 241 | 245 | 13,211 / 17,849 |

**Chosen: C3.** C1 loses 18 questions at the first page and costs more to read to the end. C2 keeps all evidence at 44% of
the tokens, but removes no turn, and turns are where most of the increase is.

Against C3:

- It loses the evidence of 2 of 426 questions after resume, 14 of 443 after one recall, 11 of 459 after recall and its resume.
- **LoCoMo gains almost nothing.** Every message there is a user message, so nothing is left out, and the key stays on 240
  of 251 questions. The page limit loses 4 questions unless the model follows the next key.
- The rank limit (20) and the recall budget (5000) were chosen on the same LongMemEval-S questions.
- Agent messages are cut harder in tool results. Banks where the answer is in agent text depend more on `context_read`.
- With the recommended `config.json` (`ledger: focus`, `budget: 8000`) the new `context_recall` default does not apply; only
  the resume changes, the note and the shorter description do.

A first run of this comparison was thrown away: the four variants shared one set of banks and overwrote each other's
resume records (same key), which gave 448 keyed questions for v0.9.10 instead of 461. The numbers above are from separate copies.
