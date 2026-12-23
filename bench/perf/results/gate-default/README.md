# The gates under default settings on real Korean prompts: result (2026-12-23)

**Both registered decisions pass: ship keep-latest, and leave the gate on by default.** On 120 real prompts keep-latest loses 11 of 156
relevant units (7.1%) and has a precision of 26.3%; the current gate loses 16 (10.3%) at 26.1%, and gate off has 24.4%. The gain in
precision is small, and on later prompts keep-latest still loses 4 of 24 relevant units.

Registered first: [criteria.md](criteria.md). Current gate = v0.9.10, keep-latest = d7c60f0. Totals only; prompts, memory and judgments are not published.

| decision | condition | result | |
|---|---|---|---|
| 1. ship keep-latest | loses no more relevant units than the current gate | 11 against 16 | pass |
| | precision at most 1.0 point below the current gate | +0.2 points | pass |
| 2. gate on by default | keep-latest's precision not below gate off | 26.3% against 24.4% | pass |
| | loses at most 10% of gate off's relevant units | 7.1% | pass |

## 120 prompts

645 units judged, 158 relevant. 42 prompts had no unit in any arm. The previous-session block was printed on 38 prompts and the
confirmed-item block on 39, the same text in every arm.

| | gate off | current gate | keep-latest |
|---|---:|---:|---:|
| **precision** (relevant / printed) | 156/640 = 24.4% | 142/545 = 26.1% | **147/560 = 26.3%** |
| **relevant units lost** (of 156) | – | 16 (10.3%) | **11 (7.1%)** |
| of these, still named in the hint line | – | 13 | 10 |
| prompts that lost every relevant unit | – | 4 | 2 |
| unrelated units removed (of 484) | – | 84 | 74 |
| characters | 699,874 | 648,812 (-7.3%) | 657,288 (-6.1%) |
| state items: relevant / printed, lost | 49/276 | 45/241, 5 | 45/241, 5 |
| sessions: relevant / printed, lost | 105/351 | 96/296, 10 | 101/311, 5 |
| work traces: relevant / printed, lost | 2/13 | 1/8, 1 | 1/8, 1 |

Both gated arms print 5 units, 2-3 of them relevant, that gate off does not (it had already shown them on the session's first prompt). So
relevant printed and lost do not add up to 156.

| group | gate off | current gate | lost | keep-latest | lost |
|---|---:|---:|---:|---:|---:|
| first prompts (60) | 132/520 = 25.4% | 122/447 = 27.3% | 10/132 | 125/458 = 27.3% | 7/132 |
| later prompts (60) | 24/120 = 20.0% | 20/98 = 20.4% | 6/24 | 22/102 = 21.6% | 4/24 |
| first sample (60) | 85/330 = 25.8% | 75/266 = 28.2% | 11/85 | 79/280 = 28.2% | 7/85 |
| second sample (60) | 71/310 = 22.9% | 67/279 = 24.0% | 5/71 | 68/280 = 24.3% | 4/71 |

| characters | gate off | current gate | keep-latest |
|---|---:|---:|---:|
| first prompts | 518,454 | 476,152 | 485,783 |
| later prompts | 181,420 | 172,660 | 171,505 |
| first sample | 349,975 | 315,357 | 323,570 |
| second sample | 349,899 | 333,455 | 333,718 |

95% intervals of the precision difference in points (prompts resampled, 4,000 draws):

| | all | first | later |
|---|---:|---:|---:|
| keep-latest - current gate | +0.2 (-0.3 to 0.8) | 0.0 (-0.4 to 0.5) | +1.2 (-0.9 to 4.1) |
| keep-latest - gate off | +1.9 (0.7 to 3.0) | +1.9 (0.9 to 3.0) | +1.6 (-2.2 to 5.2) |
| current gate - gate off | +1.7 (0.4 to 3.0) | +1.9 (0.7 to 3.2) | +0.4 (-4.2 to 4.3) |

## Unfavourable results

- On later prompts keep-latest loses 4 of 24 (16.7%), above the 10% that was set for all prompts together. In the second sample it is 4 of 11, 3 of
  them state items; all 4 are named in the hint line. The numbers are small, and the precision gain there is not distinguishable from zero.
- Keep-latest is better than the current gate because it loses fewer sessions (5 against 10). For state items the two are equal.
- Three of four attached units are still unrelated with every arm. The gate does not change that.

## Limits

- One bank and one user. The prompts are the two samples that were used before, so this compares fixed arms; it is not new data. Keep-latest was
  chosen on LongMemEval-S and LoCoMo, not on these prompts.
- Judge: `claude-sonnet-5-5`, 78 calls, no retry, no failure (the CLI also reports a small helper model, `claude-haiku-5-5`). No second judge this time; in
  [gate-items](../gate-items/README.md) the same instruction agreed with the rule's author on 37 of 40 units.
- An item's shown state (current or replaced) is today's. The recorded project was used, and 8 prompts have none, so they get no
  previous-session block. For later prompts only the first prompt of the session was replayed.
