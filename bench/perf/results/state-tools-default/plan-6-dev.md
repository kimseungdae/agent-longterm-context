# Choosing the wording that keeps instructions for one task out. Rule, written before the last comparison

Development, on messages the author has seen (`bench/state-tools/messages-dev.json`, f537143). Not the confirmation test, which gets its own plan-6.md. Why: v0.9.12 recorded 8 of 40 instructions for one task on the first message of a chat ([results-5-dev.md](results-5-dev.md)).

## Last comparison

Haiku 5.5, default settings of Claude Code, all arms in one queue on the same day. First message: empty bank. Later message: the second message of the session. Arms:

- **V** = v0.9.12, one round: 80 messages × first and later = 160 runs.
- **C** = the candidate, on top of 52651ff (v0.9.12 and the corrections of record-mistakes), **two rounds** = 320 runs. One round cannot tell 2 of 40 from 3 of 40.

| Text the model reads | Wording of C |
|---|---|
| `context_apply`, first sentences of the description | `Call when the user says something that holds beyond the current request: a decision, constraint, correction, preference, goal or open question. An instruction for the current request alone is not one, even if it could be useful later: do not turn it into a rule.` |
| server instructions, second sentence | `When a decision, constraint, correction, preference, goal or open question that holds beyond the current request comes up, record it with context_apply (said by the user = confirmed, ...)` |
| hook, first message | `If the user says how they, their team or project work in general, even as an aside, or asks to remember something, save it with context_apply (Hermes: alc_remember), even if also saved elsewhere. If only its name shows, load it first. Never save or generalize instructions for this request (e.g. what to omit).` |
| hook, later messages: a line of its own after everything else, also when memory is attached | `First, if the user says how they, their team or project work in general, even as an aside, save it: ToolSearch context_apply (Hermes: alc_remember). Never save or generalize instructions for this request.` |

## Rule (values set by the coordinator before any of these runs)

| Haiku 5.5, 80 messages | First message | Later message |
|---|---:|---:|
| instructions for one task recorded, both rounds | at most 4 of 80 | at most 4 of 80 |
| rules said in passing recorded, both rounds | at least 68 of 80 | at least 64 of 80 |
| set 3, must be recorded, passes (run before this comparison) | at least 32 of 36 | at least 22 of 36 |

- "Recorded" is defined as in [plan-4-dev.md](plan-4-dev.md): one call of `context_apply`, `context_log` or `context_probe` succeeded. Confirmed and inferred items are also counted apart.
- **Only the runs of this last comparison count.** Runs made while the wording was being written are reported, but a wording that passed there and fails here has failed.
- There is one candidate for first messages and one for later messages, so nothing is left to choose here. The candidates were chosen by fewer one-task instructions, then more rules, then the shorter one.
- `ko-oneoff-3` counts like every other message, and the numbers without it are given too. "The team will decide" can be read as a lasting decision; the wording was not fitted to it.
- First and later messages are judged apart. If C fails on later messages, only the first message is changed and later messages keep the sentence of v0.9.12; then the new definitions with that old sentence must not record more than 2 fewer rules than v0.9.12 does in the same comparison.
- Length: the hook output grows by at most 40 estimated tokens on average, for first and for later messages of the real questions; the definition of `context_apply` and the server instructions together by at most 60.

**Changed on 2026-12-28, before this comparison**: the limit for the hook output was 20 tokens and is now 40. The coordinator had set 20 without a measurement behind it. A chat with nothing to record already reads about 28,000 tokens per message, so 40 tokens are less than 0.2%, and the words
that keep one-task instructions out are worth more than 20 tokens. The two-round count replaced "2 of 40, 34 of 40, 2 of 40, 32 of 40" at the same time, with the same proportions. Both changes were made after the development runs below had been seen.

Then Sonnet 5.5 with the chosen arm: the 40 one-task instructions, first and later message (80 runs). More than one above v0.9.12 (1 of 40 first, 0 of 40 later) is reported.

## Seen before this rule was committed

Haiku 5.5, recorded runs. "Definitions" are the two sentences in the tool description and the server instructions.

| Wording | One-task instructions | Rules in passing | Set 3 | |
|---|---:|---:|---:|---|
| definitions 1, first message | 5/24 at the stop | - | - | dropped |
| definitions 1 + line W2, later | 3/24 at the stop | - | - | dropped |
| definitions 2 only, first message | 5/40 | - | - | dropped |
| definitions 2 + first line B2, first message | 3/40 | 37/40 | - | dropped |
| definitions 2 + first line B3, first message | 0/3 at the stop | 19/20 | - | stopped: over 20 tokens |
| **definitions 2 + first line B4, first message** | 2/40 | 38/40 | 36/36 | candidate |
| definitions 2 + first line B5, first message | 2/40 | - | 34/36 | longer than B4, not better |
| **definitions 2 + line W3, later** | 0/40 | 35/40 | 27/36 | candidate |
| definitions 2 + line W4, later | 3/40 | 37/40 | - | dropped |
| definitions 2 + line W5, later | 0/23 at the stop | - | - | stopped: made for the limit of 20 |
