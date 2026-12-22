# Fewer input tokens on the hook path: paid results (2026-12-22)

Pre-registration: [plan.md](plan.md) (commit 8b86d1d, before the first run). Tables: [paid-r1/report.md](paid-r1/report.md),
[paid-r1/token-split.md](paid-r1/token-split.md), [paid-r1/details.txt](paid-r1/details.txt); rows in [paid-r1/](paid-r1/).

**The candidate fails its main criterion.** Input tokens fell by 6.9%, not 15%. Accuracy and evidence did not get worse
overall, but single-session-preference did. By the rule of the plan, C3 is not recommended as it is.

Four runs of 500 questions (A = v0.9.10, B = C3, two each) started together at 16:14 and ended by 17:26, with no failed
question and no usage limit. Haiku 5.5 answers, Sonnet 5.5 judges, `claude -p` with the subscription login.

| # | Criterion | Needed | Measured | Result |
|---|---|---|---|---|
| 1 | Input tokens per answer | ≤ −15% pooled, lower in each run | 25,012 → 23,297, **−6.9%** (95% interval −10.3 to −3.2); r1 −7.4%, r2 −6.3% | **fail** |
| 2 | Accuracy | ≥ −1.0 point, A not better in a run with p < 0.05 | +1.1 (879 / 868 of 1,000, p 0.305); r1 88.8 / 87.0 (p 0.233), r2 87.0 / 86.6 (p 0.888) | pass |
| 3 | Evidence reached | ≥ −1.0 point | +1.0 (869 / 860 of 940, p 0.222); r1 +1.5, r2 +0.4 | pass |
| 4 | No-answer questions correct (60) | at most 2 fewer | B 54, A 48 (B only 8, A only 2) | pass |

## By question type (both runs)

| Type | n / run | A acc | B acc | p (B only / A only) | A reach | B reach | A tokens | B tokens |
|---|---:|---:|---:|---|---:|---:|---:|---:|
| multi-session | 133 | 77.4 | 78.9 | 0.557 (15 / 11) | 84.3 | 84.7 | 31,851 | 29,562 |
| temporal-reasoning | 133 | 87.2 | 89.8 | 0.230 (16 / 9) | 91.3 | 92.1 | 23,740 | 23,146 |
| knowledge-update | 78 | 94.2 | 96.2 | 0.581 (8 / 5) | 93.8 | 97.2 | 25,796 | 21,547 |
| single-session-user | 70 | 93.6 | 96.4 | 0.219 (5 / 1) | 98.4 | 98.4 | 20,281 | 18,701 |
| single-session-assistant | 56 | 96.4 | 100.0 | 0.125 (4 / 0) | 100.0 | 100.0 | 16,401 | 16,520 |
| **single-session-preference** | 30 | 73.3 | **55.0** | **0.027** (5 / 16) | 85.0 | 86.7 | 25,405 | 24,119 |

## Why the tokens did not fall as estimated

| Per 1,000 answers | A | B |
|---|---:|---:|
| resume calls, mean characters | 285, 22,921 | 222, 10,593 |
| recall calls, mean characters | 191, 18,740 | 237, 14,261 |
| read calls | 42 | 53 |
| turns per answer | 1.52 | 1.51 |
| resume results, tokens per answer (fitted) | 2,534 | 963 |
| fixed part and ledger sent again in later turns (fitted) | 7,073 | 6,990 |

- Smaller resume pages worked: about −1,570 tokens per answer, nearly all of the −1,715.
- **Removing the key hardly removed turns.** On the 400 answers where only B had no key, A called resume in 87. Answers with a
  new `context_recall` search went from 37 to 73 there, and turns from 1.37 to 1.30. The plan assumed one in four would search instead.
- Smaller recall results were cancelled by more recall calls (1,450 → 1,514 tokens per answer).
- No-answer questions cost the same (52,984 and 52,929). The most expensive 50 answers make up about 4,000 of the mean in both arms.
- About 11,700 tokens are sent on every turn whatever the ledger holds. Without fewer turns or a smaller fixed part, a 15%
  cut has to come out of about 4,000 tokens of tool results.

## Unfavourable results

- Criterion 1 failed by a wide margin; the interval does not include −15%.
- Preference questions: 44 → 33 of 60 correct, in both runs (22 → 17, 22 → 16). It is one of six types, so p 0.027 is not
  significant after a Bonferroni correction (0.16), and evidence reached is the same. But the loss is large and in the same
  direction twice, and no cause was found: of the 16 answers only A got right, 7 used no tool in either arm.
- B is better than A in reach and accuracy by about a point, but neither is significant. It is not an improvement claim.
- A repeats v0.9.10's stage 3 at 87.0 / 86.6%, below the 89.8 / 87.8% measured earlier that day with the same code;
  answers also took longer (15.7 s against 11.6 s). Only the comparison within this run is valid.
- B changes four things at once, so the runs cannot tell which one affected preference questions.
