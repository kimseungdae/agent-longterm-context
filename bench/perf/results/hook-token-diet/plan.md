# Fewer input tokens on the hook path: pre-registration of the paid runs

Status: **fixed.** Committed before the first paid run. The criteria, `src`, `bin` and the harness options below are not
changed after this commit. Diagnosis and the free comparison of the candidates: [README.md](README.md).

## Arms

| Arm | Code | What differs |
|---|---|---|
| **A** | `origin/main` 9d807cc (v0.9.10) as shipped | resume key on every cut ledger, resume page budget 8000, `context_recall` default budget 8000 |
| **B** | this branch, `src` and `bin` of commit 703e560 (candidate C3) | see below |

B changes four things together. The run cannot say which of them did what.

1. The resume page leaves out agent messages that page 1 already showed (narrowed), and shortens the other agent
   excerpts to 200 characters around the search terms. User messages stay verbatim. Page budget 4000.
2. The hook adds a resume key only when a user hit ranked in the first 20 (an agent hit in the first 5, or a state item)
   is among the lines that did not fit. The note now says when to call: "If the answer is not above, or you are counting
   or comparing, call context_recall with resume=...".
3. `context_recall` default budget 5000 instead of 8000, with narrower agent excerpts in its session ledger.
4. A shorter `context_recall` description (4,834 to about 4,100 characters of tool definition, sent on every turn).

The rank limit of 20 and the 5000 budget were chosen by looking at the same 470 questions used here (without a model), so
the free numbers for them are not independent. LoCoMo was not used to choose them.

## Runs

LongMemEval-S, all 500 questions, two runs per arm, the four runs started together at concurrency 3 each, with the
harness of stage 3 of v0.9.10 (`bench/longmemeval/run.mjs`, unchanged, the same file in both arms):

```sh
node bench/longmemeval/run.mjs --data longmemeval_s_cleaned.json --mode auto --hook --auto-budget 8000 --guide --trace \
  --n 500 --model claude-haiku-5-5 --judge-model claude-sonnet-5-5 --concurrency 3 --out <arm-rN>
```

`claude -p` with the subscription login, no API key; the `CLAUDE*` variables of the launching session except
`CLAUDE_CONFIG_DIR` are removed. A question that fails is run again with the same command. If a usage limit stops a run,
finished questions are kept and the run is resumed with the same command. (Stage 3 used concurrency 2 with six runs; 3
with four runs gives the same 12 answers at a time.) Another worker may measure on the same machine.

## Criteria (all must hold)

Pairs are the same question in the same run number; pooled = both run pairs. Tests are exact two-sided McNemar.

1. **Input tokens** per answer: pooled mean of B at least **15% lower** than A, and lower in each run pair.
2. **Accuracy** (500 questions): pooled B − A ≥ **−1.0 point**, and in neither run pair is A better with p < 0.05.
3. **Evidence reached** (470 answerable questions): pooled B − A ≥ **−1.0 point**.
4. **Questions with no answer** (30 per run, 60 pooled): B correct on at most **2 fewer** than A, pooled.

Why 15%: the token model of the diagnosis puts the four changes together at about 4,000 of 26,300 tokens (15%), if the
model calls resume on about 40% fewer answers and one in four of those searches instead. The estimate is close to the
line, so failing criterion 1 is a real possibility.

Decision: if one criterion fails, the result is reported as failed and the candidate is not recommended as it is.

## Also reported (no criterion)

Accuracy, reach and tokens by question type and per run; which tool showed the last evidence; resume, recall and read
calls; turns; output tokens and list-price cost; accuracy when page 1 had all evidence; tool errors; a 95% bootstrap
interval of the token change (resampling questions). Anything unfavourable to B.
