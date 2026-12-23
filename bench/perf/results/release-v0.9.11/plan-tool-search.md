# v0.9.11 candidate with tool definitions loaded on demand: pre-registration

Status: **fixed.** Committed before the first run that counts. Until the runs end, `src`, `bin`, the harness and the criteria do not change.

## Why a second comparison

The first comparison ([README.md](README.md)) ran with `--tools ''`, which also turns off ToolSearch, so every tool definition was sent on every turn. Claude Code does not
do that by default: it sends the names of MCP tools and loads a definition only when the model asks for it. There the shorter definitions save nothing on a
turn that loads none ([loading/](loading/)), while the extra searching seen in both earlier runs may remain. The result of the first comparison stands as it is
(criterion 1 missed) and is not run again.

Input tokens, Claude Code 2.1.356, Haiku 5.5, two calls each with equal counts (`tool-def-tokens.mjs --loading`; Opus 5.6 shows the same differences):

| condition | v0.9.10 | candidate | difference |
|---|---:|---:|---:|
| default, no tool called | 29,055 | 29,055 | 0 |
| default, turn after loading context_recall and context_read | 31,449 | 31,449 | 0 |
| default, turn after loading context_state and context_apply | 33,706 | 31,521 | −2,185 |
| default, turn after loading all 8 | 37,743 | 34,922 | −2,821 |
| `ENABLE_TOOL_SEARCH=false` | 52,872 | 50,051 | −2,821 |
| first comparison (`--tools ''`) | 9,420 | 6,599 | −2,821 |
| this comparison (`--tools ToolSearch`) | 1,737 | 1,737 | 0 |

## Arms and harness

- **A** = tag v0.9.10 (db1759f); **R** = this branch at b04e6e2 (`B` in file names). `src` and `bin` of R are those of the first comparison.
- `bench/longmemeval/run.mjs` has a new option `--tool-search`: the answering call gets `--tools ToolSearch` instead of `--tools ''`, and every row records
  `tool_search`, the loaded definitions and the input of the first turn. Without the option nothing changes. The judge calls are the same as before.
- **The checkout of A holds this newer `run.mjs`, copied over its own; its `src` and `bin` are those of the tag.**

Checked on 10 questions, which are not part of the result: on answers without a tool call both arms read the same number of tokens when the hook text has the same length (for
example 4,228, 6,277, 6,178), so no definition is sent. Most answers that use a memory tool call ToolSearch first. Sometimes the model calls `context_recall` directly, from the
name and the instructions alone, and Claude Code runs it although its definition was never loaded; 2 of 12 further answers to two of these questions did.
That is the client's own behaviour, open to both arms. The number of such answers is reported.

## Runs

LongMemEval-S, 500 questions, two runs per arm started together, then the 30 questions with no answer four more times per arm, all eight started together; models, judge and command as in
[plan.md](plan.md) plus `--tool-search`. Technical failures and login or limit errors are handled as written there.

## Criteria (all must hold; exact two-sided McNemar on the same question and run number)

| # | Criterion | Needed |
|---|---|---|
| 1 | Input tokens per answer, mean of the two full runs | R not more than 3% higher than A |
| 2 | Accuracy (1,000 pairs) | R not more than 1.0 point lower, and A not better with p < 0.05 in either run |
| 3 | Evidence reached (470 answerable questions, two runs) | R not more than 1.0 point lower |
| 4 | Questions with no answer (6 runs, 180 pairs) | R not more than 5 points lower, and A not better with p < 0.05 |

If a criterion fails, the code is not changed; the work stops and is reported.

Also reported, no criterion: answers that used a memory tool; answers with a new search; answers whose first memory call reads the rest of the ledger (resume) and whose next one is a
new search (ToolSearch calls are skipped when counting); preference questions. A saving of tokens under this condition is claimed only if the 95% bootstrap interval excludes 0; otherwise the text
says that no difference was found.
