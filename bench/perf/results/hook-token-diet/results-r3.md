# Wording fixes for candidate D: results of the retest (2026-12-23)

Pre-registration: [plan-r3.md](plan-r3.md) (commit 7d70792, before the first paid run). E = D with four descriptions changed. LongMemEval-S was not run
again: the hook output, `context_recall`, `context_read` and the input check are the same bytes as in the version measured in [results-r2.md](results-r2.md).

**E passes every criterion.** Two of the three weak spots are fixed. The third, replacing a main item inside a branch, is no longer worse than v0.9.10, but **both
versions get it wrong more often than right**.

608 runs, 11:03 to 11:22, no interruption, no failed call. The two runs of a pair finished at most 11 records apart. 8 at a time, Haiku 5.5 and Sonnet 5.5,
`claude -p` with the subscription login.

| # | Criterion | Needed | v0.9.10 | E | Result |
|---|---|---|---:|---:|---|
| 1 | First 60 situations (240) | ≥ −2.5 points, p ≥ 0.05 | 231 (96.3%) | 229 (95.4%) | **−0.8**, p 0.688: pass |
| 2 | New branch situations (32) | at most 3 fewer passes | 10 | 13 | +3: pass |
| 3 | New probe situations (16): runs with a refused call | at most 2 more | 4 | 1 | −3: pass |
| 3 | New long texts (16): runs with a refused call | at most 2 more | 1 | 1 | 0: pass |

## The three weak spots

| | v0.9.10 | D (stage 2) | v0.9.10, this run | E |
|---|---:|---:|---:|---:|
| the 2 old branch situations, passes of 8 | 3 | 0 | 2 | 4 |
| of these, Sonnet 5.5, of 4 | 3 | 0 | 2 | 4 |
| the 2 old probe situations, runs with a refused call, of 8 | 4 | 8 | 2 | 0 |
| calls refused for a text over 4,000 characters, first 60 | 0 | 7 | 0 | 0 |
| the same in the 4 new long texts | | | 0 | 0 |

D and E were not run side by side; the two v0.9.10 columns show how much the same version moves between the runs.

## By model, language and group

| | v0.9.10 | E | E − A | only A / only E | p |
|---|---:|---:|---:|---:|---:|
| first 60, Haiku 5.5 (120) | 114 | 111 | −2.5 | 3 / 0 | 0.250 |
| first 60, Sonnet 5.5 (120) | 117 | 118 | +0.8 | 1 / 2 | 1.000 |
| new 16 (64) | 38 | 42 | +6.3 | 3 / 7 | 0.344 |
| English, all 76 (152) | 134 | 132 | −1.3 | 5 / 3 | 0.727 |
| Korean, all 76 (152) | 135 | 139 | +2.6 | 2 / 6 | 0.289 |
| new branch (32) / probe (16) / long text (16) | 10 / 16 / 12 | 13 / 16 / 13 | | | |

First state-tool call accepted: 93.8% and 94.9% of the runs that called one. Runs with a refused call: 16 (all still passed) and 13 (10 passed). Turns 1.96 in
both; input tokens per run 21,242 and 15,705. All tables: [paid-r3/state-tools.md](paid-r3/state-tools.md); rows: [paid-r3/runs.jsonl](paid-r3/runs.jsonl).

## Tokens of the definitions

| | v0.9.10 | D | E |
|---|---:|---:|---:|
| context_apply | 4,000 | 1,980 | 2,019 |
| context_probe | 508 | 313 | 333 |
| the six shortened tools | 6,156 | 3,276 | **3,335** (+59 on D, limit +100) |
| all eight | 8,720 | 5,840 | 5,899 |

E sends 2,821 tokens less than v0.9.10 on every turn. At the 1.64 turns per answer of the LongMemEval-S run, 59 tokens more are about 100 per answer, so the measured
−18.2% of D would be about −17.8% for E. That is an estimate, not a measurement.

## Expected Glama score (not a criterion)

Method: the rubric Glama publishes (Tool Definition Quality Score 1.2, prompts of the `tdqs` 0.1.0 package), Sonnet 5.5, thinking off, three runs per definition.
Glama's own model is another one. Its public page was read for the current points; nothing was submitted.

| Tool | Glama now | v0.9.10, our runs | E, our runs | E − v0.9.10 |
|---|---:|---:|---:|---:|
| **context_apply** | 4.4 | 4.10 | 3.70 | **−0.40** |
| context_log | 4.4 | 3.87 | 3.70 | −0.17 |
| context_probe | 4.4 | 3.63 | 3.53 | −0.10 |
| context_read (same text) | 4.5 | 4.60 | 4.50 | −0.10 |
| context_history | 4.0 | 3.70 | 3.70 | 0.00 |
| context_state | 4.1 | 3.53 | 3.57 | +0.03 |
| context_recall (same text) | 4.8 | 4.43 | 4.50 | +0.07 |
| context_diff | 3.8 | 3.10 | 3.30 | +0.20 |
| **server, overall** | **4.2** (A) | 3.8, 3.8, 3.9 | 3.9, 3.9, 3.9 | about 0 |

**Expectation: the server grade stays A and its score stays near 4.2; `context_apply` probably loses some tenths.** The two tools whose text is identical moved by
0.10 and 0.07, so only the change of `context_apply` is clearly larger than the noise.

- What gets lower (mean points of all tools, v0.9.10 → E): behavioral transparency 3.71 → 3.42, contextual completeness 3.58 → 3.38, purpose clarity 4.21 → 4.08,
  usage guidelines 3.83 → 3.71. Conciseness rises 4.00 → 4.54, parameter semantics 3.42 → 3.54.
- `context_apply` loses one point each in purpose (the text no longer says plainly that it writes to the store), behavior, and completeness (the operation names and
  `$name` are explained only in the schema), and gains one in conciseness. `context_probe` loses one in usage guidelines.
- **How far to trust it.** The formula reproduces Glama's shown 4.1, 4.3 and 4.2 from its points. The points themselves do not agree well: on the seven tools whose
  text Glama scored unchanged, our v0.9.10 scores are 0.44 lower on average (0.47 absolute), and 62 of 126 single points are equal, 58 off by one, 6 by more. So the
  level cannot be predicted, only the direction and rough size of a change. `context_recall` was changed after Glama scored it (2026-12-21).
- An A needs 3.5, so the grade would survive a drop of the overall score by 0.7.

Files: [paid-r3/tdqs.md](paid-r3/tdqs.md), [paid-r3/tdqs-rows.jsonl](paid-r3/tdqs-rows.jsonl), [paid-r3/tdqs-shown.json](paid-r3/tdqs-shown.json); tools: `bench/perf/glama-tdqs/`.

## Unfavourable results

- **Replacing a main item inside a branch still fails in 19 of 32 new runs with E** (22 with v0.9.10). Haiku 5.5 passes 5 of 16, Sonnet 5.5 8 of 16. In every failure the model adds
  a new item to the branch although the text now says not to. The branch then shows both the old main item and the new one. This is an old problem that wording
  did not solve; a server-side answer (for example a hint in the result when a branch gets an item next to a similar main item) would be a separate change.
- With E, Haiku 5.5 put a line that should only be logged into an item in both runs of one situation (`en-log`; v0.9.10 got all 4 right, D missed 1 of 4). The text of `context_log`
  is the same in D and E.
- Haiku 5.5 is 2.5 points lower on the first 60, all three discordant pairs against E. The criterion was set for both models together.
- A title over 200 characters is refused about as often as before (8 calls, v0.9.10 7), although the text names the limit.
- Long texts are now shortened in the item and kept in full only in the source message. 3 of 16 runs with E (4 with v0.9.10) stored them as inferred because the quote did
  not match what the user typed.
- 32 and 16 runs are few. Criteria 2 and 3 can only show a large loss.

## Correction (2026-12-23)

This document says that E "sends 2,821 tokens less than v0.9.10 on every turn". That holds only where every definition is sent from the start. Claude Code does not send MCP tool definitions on every turn by default: it sends the names and loads a definition through ToolSearch when the model asks for it. The
runs above used `--tools ''`, which also turns ToolSearch off. Measured with Claude Code 2.1.356, the default setting saves 0 tokens on a turn that loads no definition, 0 after loading
`context_recall` and `context_read` (their text did not change), and the full amount only when all eight are loaded or with `ENABLE_TOOL_SEARCH=false`
([measurement](../release-v0.9.11/loading/), [comparison under that setting](../release-v0.9.11/results-tool-search.md)).
The text above is left as it was written.
