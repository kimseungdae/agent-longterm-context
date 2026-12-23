# v0.9.11 release candidate: pre-registration of the paid comparison

Status: **fixed.** Committed before the first paid run. From here until the runs end, `src`, `bin`, the harness and the criteria do not change.

- **A** = tag v0.9.10 (db1759f), a fresh checkout.
- **R** = this branch: v0.9.10 + `hook-token-diet` (5c87447: shorter definitions of six tools, resume pages without what page 1 already showed) +
  `gate-keep-latest` (ba09181: the precision gate keeps the newest unit on a topic). Folders of R are named `B-*`, because the report scripts call the second arm B.
- The two changes were measured apart before ([hook-token-diet](../hook-token-diet/results-r2.md), [gate-keep-latest](../gate-keep-latest/README.md)). The
  numbers of the release come from this run only.

## Checked before the run, free

| Check | Result |
|---|---|
| Full test suite | 292 tests: 288 passed, 0 failed, 4 skipped |
| `src/tools.mjs`, `src/resume.mjs` against 5c87447; `src/recall-gate.mjs` against d7c60f0 | identical |
| Hook output of R against the gate branch, LongMemEval-S, every 5th question (100) | 100 of 100 equal except the resume note; whole output equal on 3 |
| The same, LoCoMo, 200 questions at even distance | 200 of 200 equal, note included |
| Resume pages of R against the token branch, where the gate did not change the hook output | LongMemEval-S 84 of 84, LoCoMo 162 of 162 equal |
| `run.mjs`, `data.mjs`, `results.mjs`, `sample.mjs`, `judge.mjs`, `codex-cli.mjs` of A and R | identical but for one comment line (license) in `judge.mjs` |

The resume note ("+N more evidence lines ... did not fit") differs because the token branch no longer counts agent messages that page 1 already
showed; on 3 of the 100 questions nothing is left and the note is gone. That is a change of the token branch, not a new one.

## Runs

LongMemEval-S, all 500 questions, two runs per arm, all four started together, Haiku 5.5 answers, Sonnet 5.5 judges, `claude -p` with the subscription login:

```sh
node <checkout>/bench/longmemeval/run.mjs --data longmemeval_s_cleaned.json --mode auto --hook --auto-budget 8000 --guide --trace \
  --n 500 --model claude-haiku-5-5 --judge-model claude-sonnet-5-5 --concurrency 3 --out <A-r1 | A-r2 | B-r1 | B-r2>
```

After them the 30 questions with no answer (`_abs`) run four more times per arm (same command with `--ids`; runs r3 to r6, all eight started together), so
that each arm has six runs of them. That item was at the limit of its criterion in the last measurement.

A question that fails for a technical reason has no row and is run again with the same command. A login or usage-limit error is never recorded as a wrong
answer: the runs stop there, and finished questions are kept.

## Criteria (all must hold)

Tests are exact two-sided McNemar on the same question and run number.

| # | Criterion | Needed |
|---|---|---|
| 1 | Input tokens per answer (two full runs) | lower in both runs, and at least 15% lower on average |
| 2 | Accuracy (1,000 pairs) | R not more than 1.0 point lower, and A not better with p < 0.05 in either run |
| 3 | Evidence reached (470 answerable questions, two runs) | R not more than 1.0 point lower |
| 4 | Questions with no answer (6 runs, 180 pairs) | R not more than 5 points lower, and A not better with p < 0.05 |

Criteria 1 to 3 use the two full runs only. Preference questions are reported without a criterion (they passed with 180 pairs last time). If a criterion fails,
the code is not changed; the work stops and is reported.

Known before the run: repeated runs of a question are not independent, so pooled p-values are somewhat too small. The share of saved tokens belongs to this
benchmark, whose prompt holds little besides the ledger and the tool definitions.
