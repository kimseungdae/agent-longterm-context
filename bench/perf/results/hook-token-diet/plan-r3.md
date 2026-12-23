# Wording fixes for candidate D: pre-registration of the retest

Status: **fixed.** Committed before the first paid run. The situations, checks, criteria and `src` do not change after this commit. If a criterion
fails, the wording is not edited again; the work stops and is reported.

D passed ([results-r2.md](results-r2.md)) and is the base of the next version. Its results named three weak spots, and four descriptions are
changed for them. This candidate is called **E**.

| Weak spot (v0.9.10 → D) | Field | D | E |
|---|---|---|---|
| Sonnet adds a second item instead of replacing a main item inside a branch (3 of 4 right → 0) | `UPDATE` | With branch, a main item is replaced only inside that branch | To change a main item only inside a branch, UPDATE it with branch; do not ADD a second item there |
| Haiku repeats the question when it links to an existing probe (refused 0 → 4 of 4) | `context_probe` `id` | Existing probe, to add links to | Existing probe, to add links to: send only items and events with it, not question or note |
| | `context_probe` `question` | Required for a new probe | For a new probe only (required); leave out with id |
| Text over 4,000 characters sent and refused (0 → 7) | `body` | One or two sentences with conditions, reasons and exceptions | ... , at most 4000 characters. Shorten longer text; the full text goes in event |

Nothing else in `src` or `bin` differs from 8b0d0d6: the definitions of `context_recall` and `context_read`, the hook output and the input check are the
same bytes. LongMemEval-S is therefore not run again.

Definition tokens (Haiku 5.5, `bench/perf/tool-def-tokens.mjs`): the six tools **3,335**, D 3,276, v0.9.10 6,156 (`context_apply` 2,019, `context_probe`
333, the others as in D). The limit for this change was +100; it is +59.

## Runs

`bench/state-tools/run.mjs`, A = v0.9.10 and E, Haiku 5.5 and Sonnet 5.5, two rounds, the two arms of a pair one after the other in the same queue; 76
situations, 608 runs.

- the 60 situations of stage 2, unchanged. They were used to find the weak spots, so a gain on them proves little.
- 16 new ones ([scenarios-2.mjs](../../../state-tools/scenarios-2.mjs), half English, half Korean): 8 replace a main item inside a branch (two of them open the branch
  first), 4 add links to an existing probe, 4 record a text of 4,400 to 5,900 characters. The branch check is stricter than in stage 2: main must be untouched, the branch
  must hold one confirmed new version of the item, and no second new item there may say the same.

A login or limit error is not recorded; the run stops and continues later with the same command.

## Criteria (all must hold)

1. **First 60** (240 pairs): pass rate E − A ≥ **−2.5 points**, and A not better with p < 0.05 (exact two-sided McNemar) over all pairs.
2. **Branch situations** (32 runs per arm): E passes at most **3 fewer** than A.
3. **Probe situations** and **long texts** (16 runs per arm each): runs with a refused state-tool call in E at most **2 more** than in A, in each group.

Reported without a criterion: pass rates by model and language, first call accepted, recovery, turns, tokens, and D's own numbers from stage 2.

## Expected Glama score (reported only)

Glama publishes its rubric, the Tool Definition Quality Score 1.2, with the exact prompts (`tdqs` 0.1.0 on PyPI). All eight definitions of v0.9.10 and E are
scored three times each with those prompts and Sonnet 5.5, thinking off, through `claude -p`. Glama uses another model, so the v0.9.10 scores are compared with the ones
Glama shows (scored 2026-12-21; seven of the eight descriptions are those of v0.9.10, `context_recall` was changed afterwards). Nothing is sent to Glama.
