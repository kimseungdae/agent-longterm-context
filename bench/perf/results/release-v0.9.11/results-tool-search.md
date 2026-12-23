# v0.9.11 candidate with tool definitions loaded on demand: result (2026-12-23)

**All four registered criteria pass.** With Claude Code's default way of loading MCP definitions, the candidate reads **10.2% fewer input tokens** per answer than v0.9.10 (95%
interval −14.2 to −6.1%), at the same accuracy. The first comparison, which sent every definition from the start, missed its 15% criterion with −14.7% ([README.md](README.md)); that result stands.

Criteria and set-up, committed before the first run (d8d3ed1): [plan-tool-search.md](plan-tool-search.md). A = v0.9.10, R = candidate (`B` in file names). No question failed, no run was interrupted.

| # | Criterion | Needed | Measured | Result |
|---|---|---|---|---|
| 1 | Input tokens per answer | not over +3% | 21,205 → 19,046, **−10.2%** (−14.2 to −6.1); r1 −10.4%, r2 −10.0% | pass |
| 2 | Accuracy (1,000 pairs) | ≥ −1.0 point, A not better in a run with p < 0.05 | 867 → 866, −0.1 (p 1.000); r1 86.8 → 85.8% (p 0.583), r2 86.6 → 87.4% (p 0.652) | pass |
| 3 | Evidence reached (470 questions, two runs) | ≥ −1.0 point | 870 → 868 of 940, −0.2 (p 0.851) | pass |
| 4 | Questions with no answer (180 pairs) | ≥ −5 points, A not better with p < 0.05 | 162 → 157, −2.8 (p 0.383) | pass |

## Where the saving comes from

Not from the shorter definitions: `context_recall` and `context_read`, the only tools allowed here, have the same text in both versions. On the 479 pairs that took one turn in both arms the
difference is −0.8 tokens. Resume pages are less than half as long (10,548 characters against 22,556) and were asked for about as often (365 and 377 calls). The median answer calls no tool and does not change (6,397 and 6,362).

| Answers of 1,000 | v0.9.10 | candidate | p |
|---|---:|---:|---:|
| used a memory tool | 470 | 454 | 0.167 |
| made a new search | 154 | 146 | 0.512 |
| read the rest of the ledger first, then searched | 64 | 65 | 1.000 |
| called a memory tool without ToolSearch before | 17 | 14 | 0.690 |

The extra searching of the first comparison (199 → 232 answers, p 0.005) does not show here.

## By question type (both full runs)

| Type | n / run | A acc | R acc | A reach | R reach | A tokens | R tokens |
|---|---:|---:|---:|---:|---:|---:|---:|
| multi-session | 133 | 75.2 | 75.6 | 86.0 | 84.7 | 29,365 | 25,552 |
| temporal-reasoning | 133 | 90.2 | 88.0 | 92.9 | 92.5 | 18,494 | 16,603 |
| knowledge-update | 78 | 94.9 | 94.2 | 94.4 | 96.5 | 23,826 | 20,962 |
| single-session-user | 70 | 92.1 | 95.0 | 97.7 | 97.7 | 16,561 | 15,017 |
| single-session-assistant | 56 | 93.8 | 97.3 | 100.0 | 100.0 | 9,827 | 10,290 |
| single-session-preference | 30 | 75.0 | 70.0 | 88.3 | 86.7 | 22,315 | 21,791 |

Tables: [report.md](paid-tool-search/report.md), [no-answer.md](paid-tool-search/no-answer.md), [preference.md](paid-tool-search/preference.md); every answer: [paid-tool-search/](paid-tool-search/).

## Unfavourable results and limits

- Questions with no answer: 5 fewer correct of 180. The criterion allows it and the difference is not significant, but the test cannot exclude a loss of a few points.
- Preference questions: 45 → 42 of 60 (−5.0 points, p 0.678), the same direction and size as in the first comparison.
- Run 1 alone is exactly 1.0 point lower in accuracy.
- The saving shows only on answers that read the rest of a cut ledger. A prompt whose answer calls no memory tool saves nothing.
- The prompt here holds a short system text and the ledger. In a real session the same tokens are a smaller share.
- The two comparisons ran at different hours, so their accuracies are not compared with each other.
- Repeated runs of a question are not independent; the pooled p-values are somewhat too small.
