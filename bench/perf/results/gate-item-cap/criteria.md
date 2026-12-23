# At most k state items on a first prompt: criteria for choosing k (registered 2026-12-23, before the measurement)

Later prompts attach at most three state items in full (`LATER_BODY_ITEMS`); first prompts have no limit. **Rule:** on a first prompt only the first k of the state items that the gate
leaves are attached in full, the others are named in the hint line. Freed space is not refilled; sessions and work traces do not change.
This is the last attempt at a precision rule.

**Data for choosing:** the 120 prompts of [gate-default](../gate-default/criteria-as-of.md), same replay (nothing later than the prompt) and same judgments. The prompts have been used often, so they
choose the rule but do not confirm it. The cap is applied to the units v0.9.11 printed.

**Two orders:** *printed* = the order of today's output; *strong first* = items that reach the gate's bar before weak ones that only the confirmed-item protection or the latest-value rule kept, otherwise in printed order.

1. **Is the front better?** Relevant share by position, first prompts. An order is dropped unless, on prompts with four or more printed items, items at positions 1-3 are relevant more often
   than items from position 4 on. If both orders are dropped, stop.
2. **k = 2, 3, 4, 5, 6, 8** with the two orders: 12 variants. No others.
3. **Pass:** unit precision over all 120 prompts at least 2.0 points above v0.9.11, and at most 3% of the relevant units that v0.9.11 printed are lost. Several pass: fewest lost, then highest precision.
   None passes: stop, no rule.

Only if one passes, it is built and confirmed on 60 unused first prompts (all 11 of 601-2,000 characters, 49 of the 78 longer ones by a fixed seed). The criteria for that are registered in a separate file before that measurement.
