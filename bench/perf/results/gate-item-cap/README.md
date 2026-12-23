# At most k state items on a first prompt: result (2026-12-23) — not adopted

**None of the 12 variants passes, so no rule was built and the unused prompts were not touched.** Where precision rises by 2 points (k = 2 or 3), 12-17% of the relevant units are lost;
where at most 3% are lost, precision rises by at most 1.0 point. By the registered plan this was the last attempt at a precision rule.

Registered first: [criteria.md](criteria.md). Replay and judgments are those of the corrected run in [gate-default](../gate-default/README.md). Totals only.

## Is the front better? Hardly

Relevant / printed items by position, first prompts (41 of 60 print an item):

| position | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9+ |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| printed order | 6/41 | 5/39 | 4/35 | 6/33 | 5/30 | 4/24 | 2/18 | 1/10 | 1/11 |
| strong first | 6/41 | 6/39 | 5/35 | 4/33 | 5/30 | 3/24 | 2/18 | 2/10 | 1/11 |

| 33 prompts with four or more items | positions 1-3 | from position 4 |
|---|---:|---:|
| printed order | 15/99 = 15.2% | 19/126 = 15.1% |
| strong first | 17/99 = 17.2% | 17/126 = 13.5% |

Printed order passes the registered check only by 0.1 points, which is no difference. So a cap removes relevant and unrelated items at nearly the same rate.

## The 12 variants, all 120 prompts

v0.9.11: 137/581 = 23.6%. Pass = at least +2.0 points and at most 3% of the 137 relevant units lost.

| k | printed order: precision | gain | lost | strong first: precision | gain | lost | |
|---:|---:|---:|---:|---:|---:|---:|---|
| 2 | 27.1% | +3.6 | 23 (16.8%) | 27.4% | +3.8 | 22 (16.1%) | loses too much |
| 3 | 25.9% | +2.4 | 19 (13.9%) | 26.4% | +2.8 | 17 (12.4%) | loses too much |
| 4 | 25.4% | +1.8 | 13 (9.5%) | 25.4% | +1.8 | 13 (9.5%) | both missed |
| 5 | 24.9% | +1.3 | 8 (5.8%) | 24.9% | +1.3 | 8 (5.8%) | both missed |
| 6 | 24.5% | +1.0 | 4 (2.9%) | 24.4% | +0.8 | 5 (3.6%) | gain too small |
| 8 | 23.9% | +0.3 | 1 (0.7%) | 23.9% | +0.3 | 1 (0.7%) | gain too small |

## Limits

- The cap was applied to the units v0.9.11 printed, not run as code. Lost items would still be named in the hint line, which holds at most five titles.
- One bank, one user, prompts used several times, 34 relevant items on first prompts. One model judged, with no second judge.
- The 89 unused first prompts stay unused.
