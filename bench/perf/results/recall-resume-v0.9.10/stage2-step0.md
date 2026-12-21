# Stage 2, step 0: does the model call resume? (2026-12-21)

**Result: both criteria of [stage2-plan.md](stage2-plan.md) failed. The full S500 runs and LoCoMo category 5 were not run.**

| Criterion | Needed | Measured |
|---|---|---|
| 0a: resume called on the 47 cut questions | ≥ 38 (80%) | **29 (62%), fail** |
| 0b: no resume call on the 3 questions without a hook key | 0 | **1, fail as written** |

Arm B at commit 065ca6f, Haiku 5.5 answers, Sonnet 5.5 judge, `claude -p` with the subscription login. One question
(`46a3abf7`) failed in the judge call (the reply did not start with yes/no) and was run again with the same command, as
`run.mjs` asks; 0a fails with or without it. Data: [stage2-step0-results.jsonl](stage2-step0-results.jsonl).

## By question type (the 47)

| Type | Questions | Called resume | Correct |
|---|---|---|---|
| multi-session | 27 | 21 | 22 |
| temporal-reasoning | 11 | 6 | 9 |
| single-session-preference | 5 | 0 | 2 |
| knowledge-update | 4 | 2 | 4 |
| all | 47 | 29 | 37 |

## What the model did instead (18 questions without a resume call)

| Instead of resume | Questions | Correct |
|---|---|---|
| `context_recall` with its own keywords | 13 | 9 |
| `context_read` only | 2 | 1 |
| no tool call, answered from the hook output | 3 | 1 |

For comparison, 26 of the 29 that called resume were correct. The groups were formed by what the model did, so this
does not show that calling resume caused the difference.

To see the calls, the 18 questions and the 0b question were run once more with the same code and wording, recording tool
calls ([stage2-step0-diagnostic-calls.json](stage2-step0-diagnostic-calls.json)). **This run is not counted in any
criterion.** What it showed:

- The key line was at the end of the ledger for all 18, so a missing line is not the cause.
- 4 of the 18 called resume this time: the choice varies from run to run.
- 11 of the 18 searched with their own keywords (3 of them also called resume). In 10 of the 11 all evidence turns had
  been shown by the end: the own search completed it in 7, resume in 2, `context_read` in 1. The exception is `gpt4_d12ceb0e`.
- 4 made no call (3 in the counted run). All 4 had evidence missing from the hook output.
- 2 calls failed with `needs query`: the model sent only `queries`. **This branch made that easier**: `query` is no longer
  `required` in the tool schema, because `resume` works without it. Both retried with `query`.

## Likely causes

1. **The benchmark's system prompt names other actions.** `run.mjs` says that when a session was left out the model should
   "call context_read with the ev ids … or context_recall with other keywords now". 13 + 2 of the 18 did exactly that.
   The note line competes with this instruction. Not proven: no run without that sentence was made.
2. **A new search is a reasonable alternative.** With the tool default budget now 8000, it often returns the missing
   evidence itself. 0a counts resume calls, not whether the evidence was reached.
3. **The model answers from the hook output although lines are missing** (3 questions; 1 of the 3 was correct).

For 0b (`5d3d2817`): the hook output had no key and also lacked the evidence. The model searched, and a search result that
overflows ends with its own resume key; the diagnostic run shows such a key for this question. The call was therefore
probably made with a valid key, but the counted run did not record arguments, so this is an inference. The criterion did
not foresee this path. It is still reported as failed.

## Tokens and cost, and what this does not show

- On the 47, B averaged 39,923 input tokens and $0.0036 per answer (list-price equivalent reported by the CLI). The v0.9.9
  same-day runs averaged 27,541 / 28,578 tokens and $0.0018 / $0.0027 on the same questions.
- Those runs had 20 and 26 of the 47 correct; B had 37. **This is not an accuracy result**: the 47 were chosen because
  resume can help them, B ran once, and the runs did not share a time window. Any gain also belongs to the resume note and
  the new default budget together (B0 was not run).
- Not measured: overall accuracy, questions whose evidence was complete in page 1, `_abs` questions, LoCoMo category 5.
