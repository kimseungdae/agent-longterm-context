# Korean prompts again, with nothing later than the prompt: criteria (registered 2026-12-23, before the measurement)

The replay behind [README.md](README.md) let the template rule see messages written after the prompt: `stripTemplateLines` reads the whole bank and had no upper
time limit in the replay ([found here](../gate-form-lines/README.md)). The numbers were published in v0.9.11. They are measured again.

- **Same:** the 120 prompts, default settings, units, judge instruction, judge model, and the two decisions of [criteria.md](criteria.md) with their limits.
- **Changed:** the template rule sees only messages up to just before the prompt, both where it cleans the search text and where it folds repeated lines in the attached text.
  The rule that drops lines quoted from the session's own answers gets the same limit. This holds for every arm, and for the first prompt replayed before a later prompt.
- **Arms:** gate off (v0.9.10 with the gate off) · v0.9.10 · v0.9.11 (as keep-latest).
- All units are judged anew in one run and saved before the arms are compared. If a decision turns over, that is reported first.
- **Known before the run:** a run of v0.9.11 with only the search text limited gave 595 units, 148 relevant (24.9%). Gate off and v0.9.10 have not been measured this way.
- **Still not as of the prompt:** word frequencies and the number of passages (the gate's bar) come from the whole bank, and an item's shown state is today's.
