Tool scores (1-5), 3 runs each with claude-sonnet-5-5

| tool | shown by Glama | A runs | A mean | E runs | E mean | E − A |
|---|---:|---|---:|---|---:|---:|
| context_apply | 4.4 | 4.1, 4.1, 4.1 | 4.10 | 3.7, 3.7, 3.7 | 3.70 | -0.40 |
| context_diff | 3.8 | 3.1, 3.1, 3.1 | 3.10 | 3.3, 3.3, 3.3 | 3.30 | 0.20 |
| context_history | 4.0 | 3.8, 3.6, 3.7 | 3.70 | 3.7, 3.7, 3.7 | 3.70 | 0.00 |
| context_log | 4.4 | 3.7, 3.9, 4.0 | 3.87 | 3.7, 3.7, 3.7 | 3.70 | -0.17 |
| context_probe | 4.4 | 3.7, 3.6, 3.6 | 3.63 | 3.6, 3.4, 3.6 | 3.53 | -0.10 |
| context_read | 4.5 | 4.6, 4.6, 4.6 | 4.60 | 4.6, 4.3, 4.6 | 4.50 | -0.10 |
| context_recall | 4.8 | 4.1, 4.5, 4.7 | 4.43 | 4.5, 4.4, 4.6 | 4.50 | 0.07 |
| context_state | 4.1 | 3.4, 3.8, 3.4 | 3.53 | 3.7, 3.5, 3.5 | 3.57 | 0.03 |

Server score

| | description quality | coherence | overall |
|---|---:|---:|---:|
| Glama, from its shown points | 4.1 | 4.3 | 4.2 |
| A run 1 | 3.5 | 4.5 | 3.8 |
| A run 2 | 3.6 | 4.3 | 3.8 |
| A run 3 | 3.6 | 4.5 | 3.9 |
| E run 1 | 3.6 | 4.5 | 3.9 |
| E run 2 | 3.6 | 4.5 | 3.9 |
| E run 3 | 3.6 | 4.5 | 3.9 |

Points by dimension: mean over the runs, Glama / A / E

| tool | purpose_clarity | usage_guidelines | behavioral_transparency | parameter_semantics | conciseness_structure | contextual_completeness |
|---|---|---|---|---|---|---|
| context_apply | 4 / 4.0 / 3.0 | 5 / 4.0 / 4.0 | 5 / 5.0 / 4.0 | 4 / 4.0 / 4.0 | 4 / 3.0 / 4.0 | 4 / 4.0 / 3.0 |
| context_diff | 4 / 4.0 / 4.0 | 3 / 2.0 / 2.0 | 4 / 3.0 / 3.0 | 3 / 3.0 / 3.0 | 5 / 3.0 / 5.0 | 4 / 3.0 / 3.0 |
| context_history | 5 / 4.0 / 4.0 | 4 / 3.7 / 4.0 | 3 / 3.0 / 3.0 | 3 / 3.0 / 3.0 | 5 / 5.0 / 5.0 | 4 / 3.7 / 3.0 |
| context_log | 5 / 4.0 / 4.0 | 5 / 4.0 / 4.0 | 4 / 3.7 / 3.0 | 3 / 3.0 / 3.0 | 5 / 5.0 / 5.0 | 4 / 3.3 / 3.0 |
| context_probe | 5 / 4.0 / 4.0 | 5 / 4.0 / 3.0 | 4 / 3.0 / 3.0 | 3 / 3.3 / 3.7 | 5 / 4.0 / 4.7 | 4 / 3.0 / 3.0 |
| context_read | 5 / 5.0 / 5.0 | 5 / 5.0 / 4.7 | 4 / 4.0 / 4.0 | 3 / 4.0 / 4.0 | 5 / 5.0 / 4.7 | 5 / 4.0 / 4.0 |
| context_recall | 5 / 4.7 / 4.7 | 5 / 4.7 / 4.7 | 5 / 4.7 / 4.3 | 4 / 4.0 / 4.7 | 4 / 3.0 / 3.0 | 5 / 4.7 / 5.0 |
| context_state | 4 / 4.0 / 4.0 | 4 / 3.3 / 3.3 | 4 / 3.3 / 3.0 | 3 / 3.0 / 3.0 | 5 / 4.0 / 5.0 | 5 / 3.0 / 3.0 |
| **mean** | 4.63 / 4.21 / 4.08 | 4.50 / 3.83 / 3.71 | 4.13 / 3.71 / 3.42 | 3.25 / 3.42 / 3.54 | 4.75 / 4.00 / 4.54 | 4.38 / 3.58 / 3.38 |

Server points: disambiguation 4 / 4,4,4 / 4,4,4; naming_consistency 4 / 5,4,5 / 5,5,5; tool_count_appropriateness 5 / 5,5,5 / 5,5,5; completeness 4 / 4,4,4 / 4,4,4

A against Glama on the 7 tools with the same description: mean difference per tool score -0.44, mean absolute 0.47; single points equal 62 of 126, off by one 58, more 6
