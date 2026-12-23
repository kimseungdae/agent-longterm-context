# Fewer input tokens, second candidate (D): paid results (2026-12-22 and 23)

Pre-registration: [plan-r2.md](plan-r2.md) (commit 6a3f29e, before the first paid run). D = v0.9.10 with shorter resume pages and
shorter definitions of six tools (commit 8b0d0d6). First round: [results.md](results.md).

**D passes every registered criterion.** Input tokens per answer fell by 18.2%. Two margins are thin: the state-tool test
(−2.1 points, limit −2.5) and the no-answer questions (2 fewer, limit 2). Nearly all of the saving comes from the tool definitions.

## Stage 3: LongMemEval-S (A = v0.9.10, B = D)

Four runs of 500 questions started together, 08:59 to about 10:20 on 12-23, then eight runs of the 30 preference questions. No failed question.
Haiku 5.5 answers, Sonnet 5.5 judges, `claude -p` with the subscription login.

| # | Criterion | Needed | Measured | Result |
|---|---|---|---|---|
| 1 | Input tokens per answer | ≤ −15%, lower in each run | 26,138 → 21,383, **−18.2%** (95% interval −21.9 to −14.2); r1 −20.5%, r2 −15.8% | pass |
| 2 | Accuracy (500) | ≥ −1.0 point, A not better in a run with p < 0.05 | +0.2 (883 / 881 of 1,000, p 0.914); r1 −0.2 (p 1.000), r2 +0.6 (p 0.749) | pass |
| 3 | Evidence reached (470) | ≥ −1.0 point | +1.1 (875 / 865 of 940, p 0.154) | pass |
| 4 | No-answer questions correct (60) | at most 2 fewer | B 48, A 50 (B only 2, A only 4) | pass, at the limit |
| 5 | Preference questions (180 pairs) | not over 8 points below, A not better with p < 0.05 | +2.2 (132 / 128, p 0.678) | pass |

| Type | n / run | A acc | B acc | A reach | B reach | A tokens | B tokens |
|---|---:|---:|---:|---:|---:|---:|---:|
| multi-session | 133 | 79.7 | 78.6 | 84.3 | 85.1 | 34,026 | 27,453 |
| temporal-reasoning | 133 | 87.2 | 89.8 | 91.7 | 94.5 | 25,292 | 20,110 |
| knowledge-update | 78 | 94.2 | 94.2 | 95.1 | 95.8 | 25,977 | 22,250 |
| single-session-user | 70 | 95.7 | 94.3 | 98.4 | 97.7 | 19,592 | 16,110 |
| single-session-assistant | 56 | 99.1 | 96.4 | 100.0 | 100.0 | 16,622 | 14,315 |
| single-session-preference | 30 | 75.0 | 80.0 | 88.3 | 90.0 | 28,362 | 23,364 |

Preference questions by run (correct of 30, A / B): 20 / 23, 25 / 25, 22 / 23, 23 / 20, 22 / 22, 16 / 19. Single runs differ by up to 10 points in
either direction, so the drop seen in the first round (60 pairs, a different candidate) says little about D.

Tables: [paid-r2/report.md](paid-r2/report.md), [paid-r2/preference.md](paid-r2/preference.md); rows in [paid-r2/](paid-r2/).

## Fixed tokens per turn, and cost

| | v0.9.10 | D | change |
|---|---:|---:|---:|
| the six shortened tools | 6,156 | 3,276 | −2,880 |
| all eight tool definitions | 8,720 | 5,840 | −2,880 (−33%) |
| whole first-turn input of an S500 answer (mean of the one-turn answers) | 13,835 | 10,942 | −21% |
| API-equivalent cost per 1,000 answers (as `claude -p` reports it) | $1.87 | $1.68 | −10% |
| same, run 1 / run 2 | $1.64 / $2.11 | $1.89 / $1.46 | **+16%** / −31% |

- On answers that took one turn in both arms the difference is −2,881 tokens in both runs: exactly the definitions.
- The fixed part is mostly read from the prompt cache at a lower price, so cost falls less than tokens. **The cost change is not reliable**: it has
  opposite signs in the two runs, because it depends on how much each run found in the cache.
- The 18.2% belongs to this benchmark, whose prompt is little more than these definitions and the ledger. A session with other tools, files and a
  long conversation saves the same 2,880 tokens per turn, which is a smaller share there.

## Where the saving comes from

B took 1.64 turns per answer. With the old definitions its mean would be 21,383 + 2,880 × 1.636 = 26,095, against 26,138 for A. So
**about 4,710 of the 4,754 tokens saved are the definitions, and the shorter resume pages saved almost nothing net**:

| Per 1,000 answers | A | B |
|---|---:|---:|
| resume calls, mean characters | 263, 22,587 | 248, 10,373 |
| recall calls, mean characters | 241, 18,304 | 317, 16,498 |
| read calls | 64 | 71 |
| turns per answer | 1.57 | 1.64 |

Resume text fell by more than half (5,940 to 2,573 characters per answer), but the model searched again more often (+32% recall calls), and each
search is one more turn. This was not tested on its own; the two changes ran together.

## Stage 2: state tools

60 situations, two models, two rounds, 240 pairs. [paid-r2-state-tools/report.md](paid-r2-state-tools/report.md) has every table and each refused call.

| | v0.9.10 | D | D − A | only A / only D | p |
|---|---:|---:|---:|---:|---:|
| **all** (needed ≥ −2.5, p ≥ 0.05) | 227 / 240 (94.6%) | 222 / 240 (92.5%) | **−2.1** | 9 / 4 | 0.267 |
| Haiku 5.5 | 111 / 120 | 111 / 120 | 0.0 | 3 / 3 | 1.000 |
| Sonnet 5.5 | 116 / 120 | 111 / 120 | −4.2 | 6 / 1 | 0.125 |
| English | 115 / 120 | 113 / 120 | −1.7 | 3 / 1 | 0.625 |
| Korean | 112 / 120 | 109 / 120 | −2.5 | 6 / 3 | 0.508 |
| the 8 limit situations | 26 / 32 | 25 / 32 | −3.1 | 3 / 2 | 1.000 |

By tool or operation (v0.9.10 / D): ADD 32 / 30 of 32, UPDATE 16 / 16, CONFIRM 16 / 16, REJECT 16 / 16, LINK 8 / 8, **BRANCH 11 / 8 of 16**, MERGE 8 / 8,
state 8 / 8, history 6 / 8 of 8, diff 8 / 8, probe 16 / 16, log 8 / 7 of 8, past input errors 8 / 8, no tool wanted 40 / 40.

| | arm | first state-tool call accepted | runs with a refused call | of those, still passed | turns | input tokens |
|---|---|---:|---:|---:|---:|---:|
| all | v0.9.10 | 176 / 192 (91.7%) | 16 | 15 (93.8%) | 1.94 | 20,844 |
| all | D | 169 / 192 (88.0%) | 23 | 19 (82.6%) | 2.01 | 17,361 |
| limit situations | v0.9.10 | 21 / 32 (65.6%) | 11 | 10 (90.9%) | 2.34 | 33,036 |
| limit situations | D | 17 / 32 (53.1%) | 15 | 11 (73.3%) | 2.69 | 40,899 |

**The run was interrupted.** The login of the account expired on 12-22 at 18:29 after 220 of 480 runs. The failed calls were not recorded as wrong
answers; the rest ran on 12-23 from 08:50 with the same command. The 220 were 110 complete pairs, no pair is split by the stop, and the two runs of a pair
finished at most 28 records apart, so both arms of every pair ran in the same period.

## Unfavourable results

- **State tools: the point estimate is worse, close to the limit.** One more failure in D (−2.5) would still have passed, two more would not. All of the
  difference is in Sonnet 5.5. The test cannot exclude a real loss of a few points.
- **Replacing a main item inside a branch got worse with Sonnet 5.5**: with v0.9.10 it used UPDATE with `branch` in 3 of 4 runs, with D in none. It adds a new item to the
  branch instead, which leaves two contradicting items there. Haiku 5.5 does that in both arms (0 of 4 each). The shortened UPDATE text may be the cause; 3 pairs
  are too few to tell (p 0.25).
- **Without the limit keywords, long input costs a retry.** In the limit situations D needs 24% more tokens than v0.9.10, is refused more often, and recovers less
  often. A text over 4,000 characters was refused 7 times in D and never in v0.9.10. A title over 200 characters is refused in both (8 and 7 calls), although D says the limit in words.
- **`context_probe` with an existing id**: the model repeats the question, which is refused. Sonnet 5.5 does so in every run of both arms; Haiku 5.5 in all 4 runs with D and in
  none with v0.9.10. All of them recovered, at the cost of a turn.
- No-answer questions: at the limit of the criterion, all of the loss in run 1 (21 / 24; run 2 27 / 26).
- The lower end of the token saving is 14.2%, below 15%.
- Some failed checks are strict about wording rather than behaviour (for example a constraint recorded in the other language). They were fixed before the
  runs, count the same for both arms and were not changed afterwards.
- Repeated runs of a question are not independent; the pooled p-values are somewhat too small.

## Correction (2026-12-23)

This document says that a session with other tools, files and a long conversation "saves the same 2,880 tokens per turn". That is wrong for the default setting of Claude Code. Claude Code does not send MCP tool definitions on every turn by default: it sends the names and loads a definition through ToolSearch when the model asks for it. The
runs above used `--tools ''`, which also turns ToolSearch off. Measured with Claude Code 2.1.356, the default setting saves 0 tokens on a turn that loads no definition, 0 after loading
`context_recall` and `context_read` (their text did not change), and the full amount only when all eight are loaded or with `ENABLE_TOOL_SEARCH=false`
([measurement](../release-v0.9.11/loading/), [comparison under that setting](../release-v0.9.11/results-tool-search.md)).
The text above is left as it was written.
