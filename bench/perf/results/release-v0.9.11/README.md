# v0.9.11 release candidate against v0.9.10: result (2026-12-23)

**The candidate fails one of the four registered criteria.** Input tokens per answer fell by **14.7%**; the criterion was 15%. Accuracy, evidence reached and the
questions with no answer pass. As registered, the code was not changed and the work stopped here.

This comparison sent every tool definition on every turn. A second one, with definitions loaded on demand as Claude Code does by default, passes its four criteria: [results-tool-search.md](results-tool-search.md).

Criteria, committed before the first paid run (ed98cfc): [plan.md](plan.md). A = tag v0.9.10, R = this branch at ed98cfc (`B` in file names and tables).
Haiku 5.5 answers, Sonnet 5.5 judges, `claude -p` with the subscription login. The four full runs ran together from 11:56 to 12:54, then the eight short runs. No
question failed and no run was interrupted.

| # | Criterion | Needed | Measured | Result |
|---|---|---|---|---|
| 1 | Input tokens per answer (two full runs) | lower in both runs, at least −15% on average | 25,896 → 22,101, **−14.7%** (95% interval −18.6 to −10.4); r1 −12.0%, r2 −17.2% | **miss** |
| 2 | Accuracy (1,000 pairs) | ≥ −1.0 point, A not better in a run with p < 0.05 | 882 → 884, +0.2 (p 0.913); 88.2 / 88.2% → 88.4 / 88.4%, p 1.000 in each run | pass |
| 3 | Evidence reached (470 questions, two runs) | ≥ −1.0 point | 869 → 882 of 940, +1.4 (p 0.029) | pass |
| 4 | Questions with no answer (180 pairs) | ≥ −5 points, A not better with p < 0.05 | 156 → 157, +0.6 (p 1.000) | pass |

## Why less than 15%

- The fixed saving is there in full: on the 527 pairs that took one turn in both arms, R reads **2,821 tokens less** per answer (mean and median), the size of the
  shorter tool definitions.
- R takes more turns: 1.65 per answer against 1.57. At 2,821 tokens a turn the definitions alone save about 4,640 tokens per answer; only 3,795
  remained, although the resume pages were shorter too. The extra searching therefore cost more than the difference of about 850 tokens.
- R called `context_recall` for a new search 311 times per 1,000 answers (A 252, +23%), at about the same size per result. Resume pages are less than half as long
  (10,336 characters against 22,940) and were asked for about as often (269 and 261). R has 51 answers of four or more turns, A 27.
- The median answer, which takes one turn, fell from 13,994 to 11,179 tokens (−20%).
- The earlier run of the token change alone gave −18.2% ([results-r2](../hook-token-diet/results-r2.md)), with an interval of −21.9 to −14.2. The two intervals overlap; this
  run does not tell whether the merge with the gate costs tokens or the runs just differ. More searching was seen in that run too (+32%).

## By question type (both full runs)

| Type | n / run | A acc | R acc | A reach | R reach | A tokens | R tokens |
|---|---:|---:|---:|---:|---:|---:|---:|
| multi-session | 133 | 78.2 | 78.6 | 85.1 | 86.8 | 33,252 | 30,144 |
| temporal-reasoning | 133 | 89.5 | 90.6 | 93.3 | 94.9 | 24,489 | 20,839 |
| knowledge-update | 78 | 94.9 | 95.5 | 94.4 | 95.1 | 27,207 | 20,364 |
| single-session-user | 70 | 95.7 | 94.3 | 98.4 | 100.0 | 19,955 | 17,117 |
| single-session-assistant | 56 | 96.4 | 98.2 | 100.0 | 100.0 | 16,794 | 13,817 |
| single-session-preference | 30 | 76.7 | 71.7 | 86.7 | 90.0 | 26,969 | 23,644 |

Tables: [paid/report.md](paid/report.md), [paid/no-answer.md](paid/no-answer.md), [paid/preference.md](paid/preference.md); every answer: [paid/](paid/).

## Unfavourable results

- Criterion 1 is missed, and the interval reaches down to −10.4%.
- Preference questions (reported only): 46 → 43 of 60, −5.0 points (p 0.664). The earlier test with 180 pairs gave +2.2.
- In the two full runs the questions with no answer cost R more tokens (58,872 against 56,217); over all six runs they cost slightly less (56,007 against 57,858).
- Cost as `claude -p` reports it is not a reliable saving: $1.96 → $1.40 per 1,000 answers in run 1, $1.97 → $2.11 in run 2.
- The p-value of criterion 3 pools two runs of the same questions, so it is somewhat too small; neither run alone is significant (0.238, 0.092).
- **The saving belongs to this benchmark's setting.** `--tools ''` also turns off ToolSearch, so every definition is sent on every turn. Claude Code's default loads MCP
  definitions on demand: a turn that loads none saves 0 tokens, and only the definitions actually loaded are shorter ([loading/](loading/)). An earlier version of this
  file said that a real session saves about 2,800 tokens per turn; that is wrong for the default setting. The second comparison measures that setting ([results](results-tool-search.md)).

Note on the plan: it names ba09181 as the head of the gate branch; the merged commit was bb7d32e, one documentation commit later, with the same `src` and `bin`.
