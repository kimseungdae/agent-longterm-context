# Why long form prompts attach unrelated state items: definitions (registered 2026-12-23, before the replay and the judgment)

A diagnosis only. No rule is designed or changed here. The 120 prompts are the two samples of [gate-default](../gate-default/README.md); they
have been used several times, so they may show a cause or help choose a rule, but not confirm its effect.

**Replay and judgment** as in [gate-default](../gate-default/criteria.md): default settings, memory up to the prompt, same units, same instruction
([judge-prompt.md](../gate-items/judge-prompt.md)) and model (`claude-sonnet-5-5`), all units of all arms judged anew in one run, saved before the arms are compared.
The sample is taken to be the same as before when the gate-off, v0.9.10 and keep-latest arms give 645 units and gate off 699,874 characters.

**Ticket prompts** are the prompts that start with the fixed session notice of a ticket session (16 in the second sample).

**Form text** (decided from the whole bank, later prompts included, so better than any rule could know at the time): relay header lines, the labels and state
values of the board, and every line that also stands in user messages of at least two other tickets, digits aside. The rest is **body**. The ticket number
is counted apart: it stands in form lines but names the subject.

**Why an item was printed** (one reason each, in this order): *strong* = reaches the gate's support bar; *protected* = weak, but a confirmed item on a first prompt;
*latest value* = weak, kept by the latest-value rule.

**Arms**

| arm | |
|---|---|
| gate off, v0.9.10, keep-latest | only to check that the sample is the same |
| v0.9.11 | the released default |
| v0.9.11, templates as of the prompt | the replay's bank holds later messages too, so the template rule sees more repeats than it could at the time; this arm shows it only earlier ones |
| (a) form text removed | ticket prompts are searched with their body and ticket number only |
| (b) weak confirmed items as titles | the first-prompt protection is off, nothing else |
| (a) + (b) | both |

**Decision.** If (a) + (b) raises unit precision over all 120 prompts by less than 2.0 points against v0.9.11, no rule is worth making and the report says to stop.
Relevant units lost are counted against v0.9.11.

**Unused prompts** are only counted (number and length). The hook is not run on them and their content is not analysed.
