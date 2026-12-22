# Fewer input tokens, second candidate (D): pre-registration of the paid runs

Status: **fixed.** Committed before the first paid run of stage 2. After this commit the situations, their checks, the
criteria, `src` and the harness options are not changed, except for the one fallback written below. First round:
[plan.md](plan.md), [results.md](results.md) (failed: −6.9% of the 15% needed).

## Candidate D

v0.9.10 (`origin/main` 9d807cc) with two changes. Everything else of the first candidate (C3) is taken back: the rank limit
on keys, the new note, the 5000 default of `context_recall`, its shorter description.

1. **Resume pages** leave out agent messages that page 1 already showed and cut other agent excerpts to 200 characters. User
   messages stay verbatim. The page budget stays 8000.
2. **Shorter definitions of six tools** (`context_apply`, `_state`, `_log`, `_history`, `_probe`, `_diff`). Names, parameters,
   required fields, accepted input and behaviour do not change. `context_recall` and `context_read` are byte for byte those
   of v0.9.10. `tools/list` leaves out seven limit keywords (`minLength`, `maxLength`, `minItems`, `maxItems`, `minimum`,
   `maximum`, `pattern`) for these six; the server still checks every call against the full schema, and its error names the limit.

### Tokens sent on every turn (measured, Haiku 5.5, two calls per row, equal both times)

`bench/perf/tool-def-tokens.mjs`: first-turn input with the tools of the row, minus the row without them.

| Definition | v0.9.10 | D |
|---|---:|---:|
| context_apply | 4,000 | 1,980 |
| context_state | 486 | 282 |
| context_probe | 508 | 313 |
| context_diff | 469 | 265 |
| context_log | 362 | 226 |
| context_history | 331 | 210 |
| **these six** | **6,156** | **3,276** |
| context_recall | 1,653 | 1,653 |
| context_read | 576 | 576 |
| first-turn input with all 8 (687 without tools) | 9,407 | 6,527 |

### Free comparison of the resume page (no model)

LongMemEval-S, 470 answerable questions; columns as in [README.md](README.md). D4 and D8 are D with a page budget of 4000 and 8000.

| | keyed | page 1 | + resume once | + resume to the end | resume tokens once / to the end | page 1 + one recall | + its resume page |
|---|---:|---:|---:|---:|---:|---:|---:|
| v0.9.10 | 461 | 380 | 426 | 426 | 6,281 / 6,281 | 443 | 459 |
| D4 | 450 | 380 | 426 | 426 | 2,753 / 2,753 | 443 | 454 |
| **D8** | 450 | 380 | 426 | 426 | 2,753 / 2,753 | 443 | 460 |

LoCoMo, 298 questions:

| | keyed | page 1 | + resume once | + resume to the end | resume characters once / to the end |
|---|---:|---:|---:|---:|---:|
| v0.9.10 | 251 | 224 | 245 | 245 | 16,918 / 16,918 |
| D4 | 251 | 224 | 241 | 245 | 12,841 / 17,237 |
| **D8** | 251 | 224 | 245 | 245 | 16,918 / 16,918 |

Rows: free-lme-D4.jsonl, free-lme-D8.jsonl, free-locomo-D4.jsonl, free-locomo-D8.jsonl.

**Page budget 8000.** Both cost the same on LongMemEval-S, and 4000 loses the evidence of 4 LoCoMo questions at the first page.
LoCoMo itself saves nothing: every message there is a user message, so nothing is left out.

## Stage 2: are the state tools still used correctly?

`bench/state-tools/run.mjs`: 60 short situations (30 English, 30 Korean) in [scenarios.mjs](../../../state-tools/scenarios.mjs), each in its own
bank. The model gets the state, earlier turns if any, and one user message. The check reads the calls and the bank after the
run, without a model: the right tool or operation, accepted by the bank, with the right confirmed / inferred mark.

- ADD, UPDATE, CONFIRM, REJECT, LINK, BRANCH, MERGE, state, history, diff, probe, log; two situations from input errors fixed in
  0.9.6 and 0.9.7 (`queries` of `context_recall`, ids of `context_read`); 10 where no tool must be called (any call fails).
- **8 situations that can run into a limit whose keyword D does not send**: a branch named in words or in Korean, a title over 200
  characters, two new items linked in the same call, a text over 4000 characters (two each).
- The user's message is stored as the hook with `--log` stores it, so a confirmed item without a matching quote is kept as inferred.
- `--reference` runs one accepted solution per situation without a model: all pass in both arms, and doing nothing passes only
  where no tool must be called.

Runs: A = v0.9.10, D; Haiku 5.5 and Sonnet 5.5; two rounds; 480 runs, 240 per arm. Pairs are the same situation, model and round.

**Criterion** (all must hold):

1. Pass rate over all 240 pairs: D − A ≥ **−2.5 points**.
2. A is not better with p < 0.05 (exact two-sided McNemar) over all pairs, nor for either model alone.

Also reported, no criterion: pass rate by tool, language and model; share of runs whose first state-tool call is accepted; runs with a
refused call and how many of them still pass; turns and tokens; the 8 limit situations separately.

**Fallback, decided now.** If D fails, the limit keywords go back into the definitions (nothing else changes; an earlier
measurement of nearly that form gave 4,481 tokens for the six tools) and stage 2 runs **once** more in the same way, both arms again. If that passes, it goes to stage 3
as arm B, knowing that it may miss 15%. If it fails too, the work stops and is reported. There is no third try.

## Stage 3: LongMemEval-S, all 500 questions

A = `origin/main` 9d807cc, B = the candidate that passed stage 2. Two runs per arm, all four started together at concurrency 3, with
the harness and command of the first round ([plan.md](plan.md)). A failed question is run again with the same command; if a usage limit
stops a run, finished questions are kept and the run continues later.

After them, the 30 single-session-preference questions run **four more times per arm** (same command with `--ids`, all eight runs
started together), so that each arm has six runs of them: 180 pairs.

**Criteria** (all must hold; tests are exact two-sided McNemar on the same question and run number):

1. **Input tokens** per answer: mean of B over both runs at least **15% lower** than A, and lower in each run.
2. **Accuracy** (500 questions): B − A ≥ **−1.0 point** over both runs, and A not better with p < 0.05 in either run.
3. **Evidence reached** (470 answerable questions): B − A ≥ **−1.0 point**.
4. **Questions with no answer** (30 per run, 60 together): B correct on at most **2 fewer** than A.
5. **Preference questions** (180 pairs): B not more than **8 points** below A, and A not better with p < 0.05.

Criteria 1 to 4 use the two full runs only; the extra preference runs count for criterion 5 alone.

Known before the run:

- The token change is nearly all in the fixed part that is sent on every turn. It is a share of a prompt that holds little else: a
  system text, the ledger and eight tool definitions. In a real session, which also carries other tools, files and a
  long conversation, the same number of tokens is a much smaller share. The report gives the fixed tokens per turn on their own.
- Most of the fixed part is read from the prompt cache, at a tenth of the input price. The saving in cost is smaller than the saving in tokens.
- Repeated runs of the same question are not independent, so the p-values of pooled runs are somewhat too small.
- The LongMemEval-S questions were seen while the first round was analysed. No value of D was chosen on them; the page budget was
  chosen by the free comparison above.
