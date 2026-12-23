# The gates under default settings on real Korean prompts: criteria (registered 2026-12-23, before the measurement)

Both earlier Korean runs had the confirmed-item and previous-session blocks off. That also switched off the gate's protection of confirmed
items on first prompts ([gate-items](../gate-items/README.md)). This run uses the default settings. No rule is designed or changed; the
arms are fixed.

**Arms:** gate off · current gate (v0.9.10) · keep-latest (`src/` and `bin/` of d7c60f0). `config.json` is empty for all three.

**Prompts:** the two earlier samples, 120 prompts (60 first, 60 later), rebuilt from their seeds.

**Replay.** Every arm sees only what the bank held just before the prompt: recall takes an upper time limit; confirmed items are read as of that
time; the previous-session block sees only events up to that time, and a session that went on later counts as last active at its last
event before the prompt, without its file and command summary. The project and folder are those recorded for the prompt's session.
For a later prompt the session's first prompt is replayed first.

**Judgment.** Same instruction and model as [before](../gate-items/judge-prompt.md): `claude-sonnet-5-5`, one call per prompt, units in random order,
up to 1,200 characters each, no mention of gates. All units that any arm printed are judged anew. Units are state items, session blocks and
work traces in the recall part. Lines in the confirmed-item and previous-session blocks are not units, because the gate does not handle them.
Units from the prompt's own session are left out. A malformed answer is asked for once more. The judgments are saved before the arms are compared.
A login or limit error stops the run.

**Lost** = relevant units of the gate-off output that the arm does not print. **Precision** = relevant / printed units of the arm.

| decision | passes when, over all 120 prompts |
|---|---|
| 1. ship keep-latest | it loses no more relevant units than the current gate, and its precision is at most 1.0 point below the current gate's |
| 2. keep the gate on by default | keep-latest's precision is not below gate off, and it loses at most 10% of gate off's relevant units |

Reported only: first and later prompts, each sample, characters, 95% intervals of the precision differences (prompts resampled), and how many
of the lost relevant units are still named in the hint line.

Known before the run: the unit counts and totals of both earlier runs. The first sample's old judgments came from the rule's author, so the numbers
are not compared with the earlier ones.
