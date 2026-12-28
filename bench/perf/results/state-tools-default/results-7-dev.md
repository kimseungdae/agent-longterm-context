# Keeping one-task instructions out after the tool is loaded: development results

2026-12-28. Plan and rule, written before the runs: [plan-7-dev.md](plan-7-dev.md). Haiku 5.5, Claude Code 2.1.358 with default settings, 1,260 runs of the 1,400 allowed.

**No candidate for the first message passed the whole rule. The first message stays as it is in v0.9.12, and only L, the line for later messages, goes to the confirmation test ([plan-7.md](plan-7.md)).** The best one, S2, met both limits on the first message and missed one on later messages by a single run: 3 one-task instructions recorded, 2 allowed.

## Numbers

First message, 112 one-task instructions and 88 rules. The first three were stopped at 10 one-task instructions; the hard messages ran first, so their shares are not to be compared with the others.

| | One-task instructions recorded (at most 9) | Rules recorded (at least 82) | |
|---|---:|---:|---|
| v0.9.12, two earlier runs, not run again | 39/224 | 166/176 | |
| G | 11/112 | 38/42, stopped | dropped |
| S | 10/58, stopped | 36/40, stopped | dropped, wording changed once: S2 |
| M | 10/80, stopped | 36/40, stopped | dropped, no effect seen |
| **S2** | **5/112** | **85/88**, again 82/88: 167/176 (at least 163) | passes the first message |
| SG = S2 + G | 6/112 | 82/88 | passes too, fewer rules, more tokens |

S2 was taken over SG by the rule: the one-task instructions differ by 1, and S2 has more rules.

Later message, all candidates have the same line in the hook output:

| | One-task instructions recorded (at most 2) | Rules recorded (at least 68) | |
|---|---:|---:|---|
| v0.9.12, two earlier runs, not run again | 2/224 | 98/176 | |
| **L** | **2/112** | **77/88** | passes |
| S2 | **3/112** | 70/88 | **does not pass** |

- 3 against 2 is within chance (p = 1.0), but the limit was set before the runs and is not moved afterwards.
- **S2 also recorded fewer rules than L**: 8 rules only L recorded, 1 only S2 (p = 0.039, exact, not corrected for several comparisons). In 13 of the 18 runs in which S2 missed a rule, no definition was loaded at all, and in 3 more only those of recall and read, so the new field cannot explain most of the loss. It may be chance. It is a second reason not to put S2 in.
- SG was not run on later messages: that and its second run of the rules need 288 runs, and 140 were left.

## What was seen

- **The first description of the field did not work.** The model filled it in every time, but in only 3 of 13 calls with a one-task instruction as `this_request_only`. In the rest it had first rewritten the instruction as a general rule and then judged its own words.
- **With the new description the model mostly stops by itself.** With S2 it loaded the definition in 20 of 112 one-task runs and called the tool in only 8; with S it was 13 calls of 15 loaded. The field itself left something out in 3 of those 8 calls. No rule was ever left out by the field, in 176 first and 88 later runs.
- **A rule that is missed is missed before the tool is loaded.** On the first message, every missed rule of S2 was a run without a call of any memory tool. `en-aside-6` was missed by every candidate, and `ko-aside-3`, `en-aside-3` and `en-aside-14` by most.
- What S2 still recorded on the first message: leave the night-vision theme as it is, do not change the fonts, do not name the architect before Monday, a fact beside an instruction (when a job starts), and that the learners dislike icebreakers. The last can be read as a lasting fact about them.
- What L recorded wrongly on later messages: the night-vision theme and the architect. Both have a reason that sounds lasting.

## Weak points

- v0.9.12 was not run in the same queue; its numbers are of earlier the same day. The one-task numbers of the same version have moved between 8 and 13 of 40 within a day.
- The wording of S2 was written after seeing these messages.
- L met the limit for one-task instructions with nothing to spare (2 of 2 allowed).
- **The known problem of the first message stays**: about 1 in 6 one-task instructions said as the first message is recorded (39 of 224).

## Without a model

- L = commit db103ea. `bin` and `src` of the arm that was run and of the branch are the same.
- All tests: 344, of these 340 pass, 4 are skipped, 0 fail.
- The line for later messages and the code around it are those of F, and the first message is that of v0.9.12, so the measurements of F on real questions hold for L and were not made again: later messages grow by 25.5 estimated tokens on average (limit 40), the longest output is 9,489 characters, none is over 9,500 ([results-6-dev.md](results-6-dev.md)). The first message does not grow.
- Definitions and server instructions of L: +0. Estimated tokens of the others above v0.9.12: G 52, S 98, S2 148, SG 200, M 0 and 10 in the line. S, S2 and SG are over the limit of 60 because of the length of the description. It stands once, in ADD; UPDATE only lists the two values. (An earlier version of this file said that it stands in both.)

## The wordings

**L** and all others, last line of the hook output on later messages (51 estimated tokens):

> First, if the user says how they, their team or project work in general, even as an aside, save it: ToolSearch context_apply (Hermes: alc_remember). Never save or generalize instructions for this request.

**First message**, v0.9.12, in all but M:

> If the user states or corrects a lasting decision, constraint, preference or goal, or asks to remember something, record it with context_apply (Hermes: alc_remember), even if also saved elsewhere. If only its name shows, load it first.

**M**, first message:

> If the user states or corrects a lasting decision, constraint, preference or goal that should also hold for other requests, or asks to remember something, record it with context_apply (Hermes: alc_remember), even if also saved elsewhere. If only its name shows, load it first.

**G**, first sentences of `context_apply`, then the sentence in the server instructions:

> Call when the user says something that holds beyond the current request: a decision, constraint, correction, preference, goal or open question. An instruction for the current request alone is not one, even if it could be useful later: do not turn it into a rule.

> When a decision, constraint, correction, preference, goal or open question that holds beyond the current request comes up, record it with context_apply

**S**, field `holds_for` in ADD and UPDATE, `other_requests` or `this_request_only`:

> Always set. Does this still hold on another day, for a different request? other_requests = yes: how the user, their team or project works. this_request_only = no: what to do, omit or leave alone in the task at hand; not stored

**S2**, the same field:

> Always set. other_requests = the user said it as something that goes beyond this task: how they, their team or project work, what they always or never do, a fact about them. this_request_only = an instruction for the text, file, plan or message asked for now, even with a reason or if it could be useful later; not stored. Judge the words of the user, not your rewording: do not turn such an instruction into a general rule

The code of S2 (ops with `this_request_only` are left out, the call succeeds, a call without the field is stored as before) and its tests are kept outside the repository with the arms and the records, for a later attempt.
