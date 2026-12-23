# A gate that never drops state items: criteria (registered 2026-12-23, before the measurement)

On 60 real Korean prompts ([korean-prompts.md](../gate-precision/korean-prompts.md)) the current gate dropped relevant and unrelated state
items at almost the same rate (60.5% and 67.7%), although items were more often relevant than sessions (30.9% and 17.4%). This change leaves
every state item in. The idea came from those 60 prompts, so it is tested on 60 others.

## The change

- State items, their history lines and their source lines are never removed. Sessions and work traces keep the keep-latest rules.
- **Items as grounds for keeping a session, decided before measuring:** a session is kept when it is the newest one sharing a topic word with
  a strong unit, or when it holds the source of a strong item. All items now stay in the text, but only items that reach the support bar
  count here. Otherwise every attached item would bring back unrelated sessions. Until now two kinds of items below the bar also counted:
  the newest item kept by the latest-value rule, and confirmed rules on a first prompt. They no longer do, so a few session verdicts can differ from
  keep-latest where the bank has items.
- A source turn already shown as a session hit is not repeated in the source section. When that session is dropped, a weak item keeps its
  line with the source number, not the text of the source.

## Arms

gate off · current gate (`origin/main` 9d807cc) · keep-latest (09a8949) · items kept (the commit that adds this file).

## Real Korean prompts: sample

Same private backup, replay and filters as before (memory up to the prompt only; for a later prompt the session's first prompt is replayed
first; confirmed-item and previous-session blocks off). 30 first and 30 later prompts, seed 20261223. The earlier 60 are rebuilt
from their seed and left out, by message and by equal text.

**One filter has to change:** the earlier sample used all 30 first prompts of 15-600 characters. The new first prompts are therefore 601-2,000
characters long (41 are left). Later prompts keep the 15-600 filter. First and later prompts are reported apart for this reason.

## Judgment

- Every unit (state item, session block, work trace) that any of the four arms printed is judged once, by `claude-sonnet-5-5` with the instruction in
  [judge-prompt.md](judge-prompt.md). A unit is shown as printed, up to 1,200 characters, taken from the first arm in the order above that has it. The message is shown up to 2,000 characters.
- Units from the prompt's own session are left out.
- An answer that is not the asked JSON is asked for once more; a second failure leaves the prompt out, and this is reported. A login or limit error
  stops the run and is not recorded as a judgment.
- The judgments are saved before the arms are compared, and not changed.
- The author of the rule judges 40 units drawn at random (seed 40) from the same excerpts, without seeing the model's judgments or the arms.
  Agreement and Cohen's kappa are reported. They do not change the result.

## Criteria

| # | measure | pass when |
|---|---|---|
| 1 | relevant units of the gate-off output that the new gate does not print | ≤ 10% |
| 2 | unit precision (relevant / printed, all judged units of the arm) | above the current gate and not below gate off |
| 3 | LongMemEval-S (500) and LoCoMo (1,978) output | byte-identical to keep-latest |
| 4 | full test suite | passes |

Reported only: characters; items and sessions apart; first and later prompts apart. If a criterion fails, the rule is not changed; the numbers
are laid out against turning the gate off by default.
