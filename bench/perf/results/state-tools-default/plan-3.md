# Confirmation tests of the next version: recording texts, conflict notice, accuracy. Plan

Status: **fixed.** Committed before the first run that counts. Replaces the earlier version of this file (9e6db16), written when only the recording texts were to be tested; the coordinator accepted its
two parts for test 1. Background: [plan-2.md](plan-2.md), [results-2.md](results-2.md), [the notice](../state-conflict-notice/results.md).

- **V** = tag v0.9.11. **Y** = 3101f1c, V with the recording texts. **C** = 75eb4eb, Y with the notice. `src` and `bin` of C are V plus the two changes and nothing else (checked with `git diff` in both directions).
- They are frozen from here on. Later commits hold only results, bench code and documents, except for the removal of the notice described under test 2.
- All tests of the merged code: 331, 327 passed, 0 failed, 4 skipped. The reference calls of the 188 situations of sets 1 to 5 pass on C.
- Claude Code 2.1.356 with its default settings, subscription login. No pass rate is looked at before both test 1 and test 2 are complete; [holdout-report.mjs](../../../state-tools/holdout-report.mjs) prints only a count until then. It was tried on made-up records.
- The two tests are judged apart. Set 3 has no situation about a branch, so the notice, which appears only after an `ADD` in a branch, can hardly act in test 1. **The result of one test does not change the verdict of the other.**

## Test 1: the texts about recording

V and C, the 60 situations of set 3 (36 must be recorded, 24 must not), Haiku 5.5 and Sonnet 5.5, once as a first message (`real`) and once as a later message (`real+later`): 480 runs. Criteria, all must hold:

1. Must be recorded (144 pairs): pass rate of C at least 10 points above V, and exact McNemar p < 0.05.
2. Must not be recorded: C has at most 1 more run that writes to the bank than V.
3. All tests pass.

Without a threshold: results by model, language, part and kind of situation; input tokens and turns; runs that wrote file memory; a sign test over situations, because the pairs of one situation are not independent.

**If it fails**, the wording is not changed again. The work stops and is reported.

## Test 2: the notice

V, Y and C, the 28 situations of set 5, both models, `real`, two rounds: 336 runs. Criteria, all must hold:

1. The 20 situations that change a decision in a branch (80 pairs): the share of runs in which the old and the new decision are both left (`twoLeft` of `scenarios-5.mjs`) is in C at most half of that in Y, and exact McNemar p < 0.05.
2. The same 20: the share in which only the new decision is left (the check of the situation) is higher in C than in V, p < 0.05.
3. The 8 in which both decisions hold (32 pairs): at most 1 run that Y passes and C fails.

**The primary outcome is not that of the first confirmation, which failed.** There it was "only the new decision is left in at least 80% of the runs, p < 0.05", and the result was 79.7%, p 0.070. Runs that recorded nothing were part of
that share, and a notice that follows an `ADD` cannot act on them. The notice was then narrowed to branches, and is tested here on new situations with the outcome it can act on.

**If it fails**, the notice is dropped: a new commit takes its code out, that commit is the final candidate, and test 1 is not run again. The records stay.

## Test 3: accuracy does not get worse

Runs only if test 1 passes. **F** = the final candidate (C, or C without the notice). LongMemEval-S, 500 questions, V against F, set up as in [plan-tool-search.md](../release-v0.9.11/plan-tool-search.md): `--tool-search`,
two full runs per arm started together, then the 30 questions with no answer four more times per arm, Haiku 5.5 answers, Sonnet 5.5 judges.

```sh
node <checkout>/bench/longmemeval/run.mjs --data longmemeval_s_cleaned.json --mode auto --hook --auto-budget 8000 --guide --trace --tool-search --all-tools \
  --n 500 --model claude-haiku-5-5 --judge-model claude-sonnet-5-5 --concurrency 3 --out <V-r1 | V-r2 | F-r1 | F-r2>
```

The runner changes in two ways, the same for both arms (both use the same `run.mjs`; `src` and `bin` are their own):

- `--all-tools` allows all eight memory tools. Before, a call that wanted to record was refused, which does not happen in real use.
- The runner puts the hook output inside a `<memory ledger>` tag of its own. The new line about recording now stands after that tag, as it stands after the closing tag in Claude Code. V has no such line, and its prompt is the same as before.

A record cannot reach another answer: every question of every run has its own bank, made before the answer and deleted after it. Tried on 3 questions and one made-up question that asks for a record: both arms recorded it, and nothing was left. These runs do not count.

Criteria, all must hold (McNemar on the same question and run number):

| # | Criterion | Needed |
|---|---|---|
| 1 | Input tokens per answer, mean of the two full runs | F not more than 3% higher than V |
| 2 | Accuracy (1,000 pairs) | F not more than 1.0 point lower, and V not better with p < 0.05 in either run |
| 3 | Evidence reached (470 answerable questions, two runs) | F not more than 1.0 point lower |
| 4 | Questions with no answer (6 runs, 180 pairs) | F not more than 5 points lower, and V not better with p < 0.05 |

Also reported, no criterion: answers that called `context_apply`, `context_log` or `context_probe` (a question gives no reason to record), answers that used a memory tool, preference questions. **If a criterion fails**, the code is not changed; it is reported.

## Rules for all three

A run that ends with an error of the client, the network, the login or a usage limit is not recorded and is repeated under the same key; every other run counts. If the check of a situation turns out to be wrong after the runs, it is not
corrected; the result with the original check stands and the fault is described beside it.
