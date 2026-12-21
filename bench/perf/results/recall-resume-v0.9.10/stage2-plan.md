# Resume (`context_recall` with `resume`): stage 2 with an LLM — pre-registration

Status: **fixed.** Stage 1 (no LLM) is in [README.md](README.md). This file was committed before the first run with a
model; nothing below had been measured then. The criteria and `src` are not changed after that commit.

**B0 is not run.** So B − A measures the resume note and the new tool default budget (1500 → 8000) **together**; no
result here can be credited to the resume note alone.

## Question

The hook prints at most 9,500 characters. When it cuts the ledger it now ends with
`+N more evidence lines (M sessions) did not fit: call context_recall with resume="<key>" to read them`. Stage 1 showed
that hook output + one resume call holds every evidence turn for 428 of 470 answerable LongMemEval-S questions (381 for
the hook alone). Stage 2 asks whether a real model reads the line, calls resume, and answers better.

## Arms (same day, started together)

- **A**: the integration branch `release-v0.9.9` (2a0e1ee), single hook, as shipped.
- **B**: this branch (resume note in the hook, `context_recall` `resume`, tool default budget 8000).
- Optional **B0**: this branch with `recall.resume: false` (a `config.json` in each question's home). It separates the
  resume note from the tool's new default budget (1500 → 8000), which also changes arm B's tool calls that pass no
  budget. Run it only if the budget allows; without it, B − A measures the branch as a whole.

Command for every arm (only the code directory differs; the B0 arm adds the config):

```sh
node bench/longmemeval/run.mjs --data longmemeval_s_cleaned.json --mode auto --hook --auto-budget 8000 --guide \
  --n 500 --model claude-haiku-5-5 --judge-model claude-sonnet-5-5 --concurrency 2 --out <arm-rN>
node bench/longmemeval/same-day-report.mjs --a <A-r1>/results.jsonl,<A-r2>/results.jsonl --b <B-r1>/results.jsonl,<B-r2>/results.jsonl --label-a v0.9.9 --label-b resume
```

Two runs per arm (r1, r2), all four (six with B0) started in one time window, as the v0.9.9 same-day comparison
(answer and judge models vary 3–5 points between days on this path). The answer prompt (`--guide`) is not changed:
nothing tells the model about resume except the note line and the tool description. `run.mjs` records, per question,
`hook_resume_key` (the hook output had a key) and `resume_calls` (context_recall calls with resume, from the MCP
server's telemetry).

## Step 0 (small, before the full runs): does the model call resume?

50 questions of arm B, one run: the 47 questions whose evidence was cut from the hook output but is in the first resume
page (stage 1: `hook.complete = false`, `resume1.complete = true`), plus 3 with no key. Haiku 5.5, same command with
`--ids`.

- **Criterion 0a**: resume is called on at least 38 of the 47 (80%).
- **Criterion 0b**: no resume call on the 3 questions without a key (a call there means the description misleads).

Question ids: [stage2-step0-ids.json](stage2-step0-ids.json). The 3 with no key are the first 3, in data-file order, of the
9 whose hook output has no key. The 50 are split into 4 shards run at the same time (concurrency 2 each, the same load
as the full runs); each question runs once.

If 0a fails, stop and report: changing the note wording or the tool description is a new design round with its own
criteria, not a tweak inside this one.

## Criteria for the full runs

Primary (all must hold):

1. **Accuracy**: each B run ≥ 83.0% (415 / 500).
2. **Paired against A, same run number** (exact McNemar on question ids): in each pair, wrong→right ≥ right→wrong; and
   pooled over the two pairs, B − A ≥ +1.5 points.
3. **Multi-session** (133 questions per run): B pooled ≥ A pooled + 5 points.

Regressions (must not happen):

4. **Questions with no answer** (the 30 `_abs` questions): B pooled ≥ A pooled − 2 questions (out of 60). More text in
   context must not turn "not in memory" into invented answers.
5. **LoCoMo category 5** (adversarial, no answer in the data; 446 questions in locomo10): B ≥ A − 2 points, same
   condition (`every`, first prompt of each simulated session). `bench/locomo/run.mjs` leaves category 5 out today, so an
   option to include it (scored as correct when the answer says the information is not available) must be added and
   committed before this step, with its scoring checked by hand on 20 answers.

Also reported (no criterion): resume call rate among keyed questions, calls per question, answer tokens and cost per
question for A and B, accuracy on questions whose evidence was complete in page 1 (should not drop), and wall time.

## Load on the shared machine

All calls use `claude -p` with the subscription login, no API key. The `CLAUDE*` variables of the launching agent session
(except `CLAUDE_CONFIG_DIR`) are removed from the environment for every arm.

One arm-pair at a time if another worker is measuring; otherwise all arms together at concurrency 2 each, as the
v0.9.9 same-day runs did. No other heavy measurement on the machine during the runs.

## Cost estimate

From the v0.9.9 same-day runs, one S500 hook run is one Haiku answer and one Sonnet judgement per question; arm B adds
one tool call with up to about 28,000 characters of resume output on about 460 of 500 questions when the model follows
the note. Step 0 is 50 answers. The full design is four S500 runs (six with B0) plus the LoCoMo category-5 runs.
