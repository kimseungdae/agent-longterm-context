# Resume, stage 3: evidence reached and accuracy with a real model — pre-registration

Status: **fixed.** Committed before the first run of this stage. The criteria below, `src` and the harness options used
here are not changed after this commit. Stage 2 step 0 ([stage2-step0.md](stage2-step0.md)) failed its call-rate
criterion and stays as it is. This stage replaces "does the model call resume" with "did the model see the evidence
before answering" and "did it answer correctly", as decided after step 0.

## Arms (all started together, same time window)

| Arm | Code | Hook | `context_recall` default budget | Resume |
|---|---|---|---|---|
| **A** | `origin/main` 49ad5e6 (v0.9.9 + precision gate #47 + #48), as shipped | gate on | 1500 | none |
| **B0** | this branch, `config.json` `{"recall":{"resume":false}}` in every question home | gate on, no note | 8000 | off (hook and tool) |
| **B** | this branch | gate on, note line when the ledger is cut | 8000 | on |

- A − B0 is the tool's new default budget (1500 → 8000) plus the fix that lets `context_recall` run with `queries`
  alone. The hook output of A and B0 is the same (checked on 10 questions: same length, no key).
- B − B0 is the resume note and `context_recall` `resume`. B also keeps 120 characters free for the note when it cuts,
  so its page 1 is slightly shorter than B0's. That is part of the feature and is measured with it.
- All three arms use the same harness: `bench/longmemeval/` and `bench/locomo/` of this branch (commit 5dcc641) are
  copied over A's tree. A's `src` and `bin` are untouched.
- The answer prompt (`--guide`) is not changed: nothing tells the model about resume except the note line and the tool
  description, as a real user's agent would see.

## Runs

LongMemEval-S, all 500 questions, two runs per arm (r1, r2), six runs started together at concurrency 2 each:

```sh
node bench/longmemeval/run.mjs --data longmemeval_s_cleaned.json --mode auto --hook --auto-budget 8000 --guide --trace \
  --n 500 --model claude-haiku-5-5 --judge-model claude-sonnet-5-5 --concurrency 2 --out <arm-rN>
# B0 adds: --alc-config '{"recall":{"resume":false}}'
```

LoCoMo category 5 (446 questions, no answer in the data), one run per arm, after the S500 runs, the three arms together:

```sh
node bench/locomo/run.mjs --data locomo10.json --out <arm>-cat5 --conditions every --category5 \
  --sessions-per-conv 99 --turns 10 --seed 1 --concurrency 2   # B0 adds the same --alc-config
```

All calls use `claude -p` with the subscription login and no API key. The `CLAUDE*` variables of the launching session
(except `CLAUDE_CONFIG_DIR`) are removed from the environment. A question that fails (CLI error, judge reply that is
neither yes nor no) is run again with the same command; when a usage limit stops a run, finished questions are kept and
the run is resumed with the same command.

## Evidence reached (`--trace`)

Per answerable question (470 per run), the answering call is streamed and every tool result is read. **Reached** = every
evidence turn of the question (`has_answer`) appears as a message line (`▶ ev#N` / `- ev#N`) in the hook output or in a
tool result before the final answer. `reach_by` is the source of the last evidence turn to appear: `hook`, `resume`,
`recall` or `read`. A turn shown only as a cut excerpt counts as shown; this is the same test as stage 1.

## Criteria

Pairs are the same question in the same run number (A-r1 with B-r1, and so on). "Pooled" adds both run pairs (940 pairs
for the 470 answerable questions, 1,000 for all 500); a question appears twice, so pooled p values treat the two runs as
independent, and per-run results are reported next to them. Tests are exact two-sided McNemar on the discordant pairs.

Primary (all must hold):

1. **Reach, B against A**: pooled B − A ≥ **+3.0 points** with p < 0.05, and B ≥ A in each run pair.
2. **Reach, B against B0**: pooled B − B0 ≥ **+2.0 points** with p < 0.05, and B ≥ B0 in each run pair.
3. **Accuracy, B against A (no loss)**: pooled B − A ≥ **−1.0 point** over all 500 questions, and in neither run pair is A
   better with p < 0.05.

Regressions (must not happen):

4. **Questions with no answer** (the 30 `_abs` questions): B pooled ≥ A pooled − 2 questions (of 60).
5. **LoCoMo category 5**: B ≥ A − 2.0 points (of 446). Before comparing, the judgements of arm B are checked by hand on
   20 answers (10 judged correct, 10 judged wrong, the first 10 of each in file order). If the hand check disagrees with
   the judge on more than 2 of the 20, criterion 5 is reported as **not decided**, not as passed.

Why these numbers: in stage 1 (no model) the hook alone showed all evidence for 381 of 470 questions and hook + one
resume page for 428 (+10 points). A real model also searches by itself: in step 0, 13 of the 18 questions that did not
call resume searched with their own words, and 10 of the 11 such searches in the diagnostic run reached all evidence.
So the gain left for resume over a model that searches with an 8000 budget is expected to be much smaller than 10 points;
+3 (against A, budget 1500) and +2 (against B0, budget 8000) are the smallest gains we would act on.

## Also reported (no criterion)

- Reach and accuracy per arm and run, B − B0 accuracy, and tables by question type.
- `reach_by` counts per arm; resume call rate among questions whose hook output had a key; calls per question.
- Accuracy on questions whose evidence was complete in the hook output (page 1) in each arm (should not drop in B).
- Input/output tokens and cost per answer (CLI list-price figures), mean per arm and paired difference per question.
- Tool errors (for example `context_recall` without a query), turns, gave-ups, wall time.
- Anything unfavourable to B, including any criterion that fails.

## Load

Another worker may measure on the same machine. The six S500 runs (12 concurrent `claude -p` answers at most) and later
the three LoCoMo runs are the only measurements started from this workspace.
