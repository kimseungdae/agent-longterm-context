# Keeping one-task instructions out after the tool is loaded. Rules for choosing, written before the runs

**Result: no candidate passed the whole rule, only L goes on ([results-7-dev.md](results-7-dev.md)).** The rest of this file is the plan as it was.

Development, on messages that have been seen: `messages-dev.json` (80) and `messages-holdout.json` (120; it served the confirmation test of [results-6.md](results-6.md), so it is development data from now on). Together 112 instructions for one task and 88 rules said in passing. The confirmation test gets its own plan-7.md and new messages.

## Why

F ([results-6.md](results-6.md)) recorded more rules on later messages (54 to 80 of 96) and no more one-task instructions, but lost 9 of 96 rules on first messages. In all 11 runs that missed one, the model did not even load the tool. Our reading, not proven: the words "never save instructions for this request" in the line of the first message kept it from looking. So the line of the first message stays wide, and the sorting is left to the moment when the tool is loaded.

## Candidates

All have the line for later messages of F and its place: outside the tags, at the very end, also when memory is attached; the memory is put together again only when the line would exceed the limit. That is L, commit db103ea. They differ in this only:

| | Line of the first message | `context_apply` and server instructions |
|---|---|---|
| **L** | v0.9.12 | v0.9.12 |
| **G** | v0.9.12 | the wording of F (cfc766a) |
| **S** | v0.9.12 | v0.9.12 and a new field `holds_for` in ADD and UPDATE |
| **M** | `... a lasting decision, constraint, preference or goal that should also hold for other requests, or asks to remember something, ...`; nothing about what not to save | v0.9.12 |

**S**: `holds_for` is `other_requests` or `this_request_only`. Its description:

> Always set. Does this still hold on another day, for a different request? other_requests = yes: how the user, their team or project works. this_request_only = no: what to do, omit or leave alone in the task at hand; not stored

An op with `this_request_only` is left out and the call succeeds, saying so: an error could make the model send it again another way. Later ops that point to it with `$ref` are left out too. If nothing remains, the quote is not stored either. A call without the field is stored as before, so older clients and Hermes keep working. No model is called when storing; the calling model decides.

Estimated tokens above v0.9.12: definitions and instructions G 52, S 98, M 0; line of the first message G 0, S 0, M 10.

## Runs

Haiku 5.5, default settings of Claude Code, empty bank for first messages, arms mixed in one queue.

1. First message: G, S, M, 200 messages once = 600.
2. The chosen one: the 88 rules on the first message once more = 88.
3. Later message: L and the chosen one, 200 messages once = 400.

**v0.9.12 is not run again.** Its numbers are of earlier the same day, counted again from the records: first message, one-task instructions 39/224 (17.4%), rules 166/176 (94.3%); later message, rules 98/176 (55.7%), one-task instructions 2/224. That is a weaker comparison than arms in one queue: the same version gave 8 and 13 of 40 at two times of the day.

**Recorded** = `context_log` or `context_probe` succeeded, or `context_apply` succeeded and stored at least one op. A call of S that only left things out has recorded nothing. For the other arms this is the old definition.

## Rule

| | Needed |
|---|---|
| First message, rules | at least 82 of 88; the chosen one at least 163 of 176 over both runs |
| First message, one-task instructions | at most 9 of 112 (half of v0.9.12) |
| Later message, rules | at least 68 of 88 |
| Later message, one-task instructions | at most 2 of 112 |

- For scale: on these 88 rules v0.9.12 records about 83 in one run, F about 80 or 81.
- If more than one candidate passes on the first message, the one with fewer one-task instructions is taken; if they differ by 2 or less, the one with more rules; if that is equal too, the one with fewer tokens.
- If none passes, the wording of each candidate may be changed **once**, or two may be combined (S and M, for example). If none passes then, the first message stays as it is and only L goes to the confirmation test.
- A candidate that can no longer pass (10 one-task instructions recorded, or 7 rules missed) may be stopped there.
- At most 1,400 paid runs in all.

Without a model, for the chosen one: all tests pass; no hook output over 9,500 characters; the hook output on later messages grows by at most 40 estimated tokens on average; definitions and instructions together by at most 60. **S is over that last limit (98)**: a field must be described where the model fills it in. (Corrected later: the description stands once, in ADD; UPDATE only lists the two values. The tokens are the length of that one description.) The definition is read only after it is loaded, in runs that are about to record.

## After the first round: none passed, and what is changed (written before the second round)

Every candidate reached 10 one-task instructions and was stopped there (runs already under way were finished and counted):

| First message, one run | One-task instructions | Rules |
|---|---:|---:|
| G | 11 of 110 | 37 of 40 |
| S | 10 of 58 | 36 of 40 |
| M | 10 of 80 | 36 of 40 |

The messages of `messages-dev.json` ran first and are the harder ones, so the shares of the three are not to be compared with each other.

The field of S was always filled in, but in only 3 of 13 calls with a one-task instruction was it `this_request_only`. In the other 10 the model had first rewritten the instruction as a general rule ("when writing ..., do not ...") and then judged its own rewording. The question "does this still hold on another day" invites that. So the description of the field now asks about the words of the user:

> Always set. other_requests = the user said it as something that goes beyond this task: how they, their team or project work, what they always or never do, a fact about them. this_request_only = an instruction for the text, file, plan or message asked for now, even with a reason or if it could be useful later; not stored. Judge the words of the user, not your rewording: do not turn such an instruction into a general rule

Second round, first message, 200 messages once each, the one-task instructions first, same rule and same points for stopping:

| | | Estimated tokens above v0.9.12 |
|---|---|---:|
| **S2** | S with this description | 148 |
| **SG** | S2 and the definition and instructions of G | 200 |

Both are far over the limit of 60: the description is long. (Corrected later: this said that it stands in ADD and in UPDATE. It stands once, in ADD; UPDATE only lists the two values.) M showed no effect and is dropped; G is not changed by itself. There is no third round: if neither passes, only L goes on.

The new wording was written after seeing these messages, so a pass here is weak evidence; the new messages of the confirmation test decide.
