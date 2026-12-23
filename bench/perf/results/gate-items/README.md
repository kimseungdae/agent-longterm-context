# A gate that never drops state items: result (2026-12-23)

This replay let the template rule see messages written after the prompt, like the first run of [gate-default](../gate-default/README.md), where the correction is.

Rules, arms and criteria were registered first ([criteria.md](criteria.md), [judge-prompt.md](judge-prompt.md)).
**The change fails criterion 2: its unit precision is 20.0%, the current gate has 24.2%.** It loses fewer relevant units (2 of 67
against 7), but it also puts back nearly every unrelated item. The rule was not changed after the measurement.
**It was not adopted:** the code is back at the keep-latest gate.

| # | criterion | result | |
|---|---|---|---|
| 1 | relevant units lost ≤ 10% of gate off | 2/67 = 3.0% | pass |
| 2 | unit precision above the current gate, not below gate off | 20.0%; current 24.2%, off 19.9% | **fail** |
| 3 | LongMemEval-S and LoCoMo output identical to keep-latest | 500/500 identical; 1,978/1,978 identical | pass |
| 4 | full test suite | 287 tests: 283 pass, 0 fail, 4 skipped | pass |

## 60 new Korean prompts

337 units were judged (68 relevant). Totals only; prompts, memory and judgments are not published.

| | gate off | current gate | keep-latest | items kept |
|---|---:|---:|---:|---:|
| units: relevant / attached | 67/336 | 61/252 | 62/256 | 65/325 |
| **unit precision** | **19.9%** | **24.2%** | **24.2%** | **20.0%** |
| **relevant units lost** (of 67) | – | 7 (10.4%) | 6 (9.0%) | 2 (3.0%) |
| unrelated units removed (of 269) | – | 78 (29.0%) | 75 (27.9%) | 9 (3.3%) |
| characters attached | 348,908 | 311,377 | 313,982 | 339,037 |
| state items: relevant / attached | 13/176 | 8/103 | 9/106 | 13/176 |
| relevant items lost (of 13) | – | 5 | 4 | 0 |
| sessions: relevant / attached | 54/152 | 53/143 | 53/144 | 52/143 |
| relevant sessions lost (of 54) | – | 2 | 2 | 2 |
| work traces: relevant / attached | 0/8 | 0/6 | 0/6 | 0/6 |
| first prompts: precision | 51/282 = 18.1% | 49/209 = 23.4% | 50/212 = 23.6% | 51/276 = 18.5% |
| first prompts: relevant lost (of 51) | – | 2 | 1 | 0 |
| first prompts: characters | 259,787 | 230,462 | 231,970 | 254,373 |
| later prompts: precision | 16/54 = 29.6% | 12/43 = 27.9% | 12/44 = 27.3% | 14/49 = 28.6% |
| later prompts: relevant lost (of 16) | – | 5 | 5 | 2 |
| later prompts: characters | 89,121 | 80,915 | 82,012 | 84,664 |

21 later prompts got only a pointer or reminder with every arm. The current gate and keep-latest each print one relevant unit that the
gate-off output does not have, so their relevant and lost counts add up to 68. "Items kept" does not print that unit.

Resampling the 60 prompts (4,000 draws, not registered) gives these 95% intervals for the precision difference: items kept - current gate
-4.2 points (-7.7 to -1.5); items kept - gate off +0.1 (-1.1 to +0.9); current gate - gate off +4.3 (+1.3 to +8.0).

## What this says about the reason for the change

- The first sample said the gate drops relevant and unrelated items equally often (60.5% and 67.7%). Here it is 5 of 13 (38%) and
  68 of 163 (42%). Item selection is again hardly better than chance, but the numbers of relevant items are small.
- What differs is how often an item is relevant at all: 7.4% here, 30.9% in the first sample. With items rarely relevant, keeping
  them all lowers precision. The samples differ in the prompts (first prompts of 601-2,000 characters) and in the judge (the rule's
  author then, a model now), and this data cannot separate the two.
- 123 of the 176 items were attached to 16 long ticket prompts that share a template. 2 of those 123 were relevant. On the other 44
  prompts it was 11 of 53.

## Against turning the gate off by default

| | gate off | current gate | keep-latest |
|---|---:|---:|---:|
| this sample: relevant kept | 67 | 60 | 61 |
| this sample: precision | 19.9% | 24.2% | 24.2% |
| this sample: characters | 348,908 | 311,377 (-10.8%) | 313,982 (-10.0%) |
| [first sample](../gate-precision/korean-prompts.md): relevant kept | 79 | 44 | 51 |
| first sample: precision | 22.8% | 21.4% | 22.4% |
| first sample: characters | 338,761 | 273,168 (-19.4%) | 285,025 (-15.9%) |

Off keeps everything and costs 10-20% more characters. The gate raises precision in this sample and lowers it slightly in the first one.
On later prompts the gate loses relevant units without a precision gain here (5 of 16 lost, 27.9% against 29.6%). The numbers are small.
"Items kept" is close to gate off in precision and in what it keeps, with 2.8% fewer characters.

## Why PR #47 lost nothing and this bank does

The contributor's bank kept 34 of 34 relevant units. Two reasons can be checked here.
(1) **Our replay switched off a protection.** In the current gate, confirmed items are never dropped from a first prompt, but only when
the confirmed-item block (`injectConfirmed`, on by default) is on. Both Korean replays had it off, wrongly assuming that the gate does not
depend on it. With it on, the current gate keeps 9 of 9 relevant items on the 30 first prompts instead of 7, and 130 of 159 items
instead of 92. Its first-prompt precision is then 49/235 = 20.9%, not 23.4%.
So both samples overstate how many items the current gate drops in real use on first prompts. Later prompts have no such protection.
(2) **Items are short.** The median item here has about 220-240 characters, a relevant session's hits about 8,800. 8 of the 13 relevant items
share at most two topic words with the prompt and 4 miss the bar; of 55 relevant sessions 2 miss it.
Bank size works the other way for the number of words: the bar is a fixed share of the largest possible weight, so one word is enough
only if it occurs in about 1.9% of passages or fewer here (4,091 passages), and in about 0.7% or fewer in a bank of 31,000.
The contributor's items were not available, so how much each reason explains there is not known.

## Judge

`claude-sonnet-5-5` judged 39 prompts (21 had no units) in one run: no retry, no failure. The CLI also reported a small helper model
(`claude-haiku-5-5`) in its usage. The rule's author judged 40 random units before seeing the model's answers:
37 of 40 agree, kappa 0.84. The model called 3 more units relevant; there was no case the other way.

## Limits

- One bank, one user, 13 relevant items. First prompts are longer than in the first sample.
- The replay had the confirmed-item and previous-session blocks off (see above). The run with the protection on was added after the
  result was known and does not count for the criteria. It uses today's list of confirmed items, so an item replaced after the prompt was
  not protected.
- Units were judged from up to 1,200 characters. An item's state (current or replaced) is today's, not the state at the time of the prompt.
- 1 unit from a prompt's own session was left out.
