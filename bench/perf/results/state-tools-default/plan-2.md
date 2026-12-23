# Recording under the default setup, second round: installed skill, later messages, and new wording. Plan

Follows [results.md](results.md). Stage 1 is committed before its first counted run. The wording of stage 2 is chosen on these situations, so **no gain shown here counts as confirmed**; new situations written by someone else confirm it later.

58 situations: the 76 without the 18 that speak of a branch. 40 must be recorded, 10 must not, 8 ask about the memory. Haiku 5.5 and Sonnet 5.5, one round, setup `real` of [plan.md](plan.md), checks and counting rules unchanged.

## Stage 1: v0.9.11 unchanged, 464 runs

| | first message | later message |
|---|---|---|
| no skill | A0 (setup 3 of the first round, run again) | A2 |
| skill installed as in AGENTS.md step 9 | A1 | A3 |

- **Skill.** `skills/agent-longterm-context` is copied to a temporary folder and passed with `--add-dir`, the documented way to load `.claude/skills` from another folder. It appears under its own name in the init message; the run stops if it does not
  (or if it does in A0 or A2). The user's skill folder is not touched. `--add-dir` needs the `project` settings source, so all four arms have it, and run in a folder outside the home folder so that no CLAUDE.md is read.
- **Later message.** The first message asks about something no situation speaks of ("What kind of plant is the big one by the window?", or the same in Korean), and the bank holds one earlier exchange that answers it. The hook therefore attaches something at
  the first message, which is what makes the second one a "later" message for v0.9.11; with an empty bank it treats every message as the first. The session is resumed with `--resume` and its transcript deleted afterwards. Calls, tokens and turns are those of the second message.
- The hook wrapper now logs the user's words under the session id of Claude Code instead of a fixed name, so that they count as the running session.

```sh
node bench/state-tools/run.mjs --arms A0=<checkout>@real,A1=<checkout>@real+skill,A2=<checkout>@real+later,A3=<checkout>@real+skill+later --rounds 1 --no-branch --now 2026-12-23T09:00:00.000Z --work <folder outside home> --out bench/perf/results/state-tools-default/stage1
```

## Stage 2: new wording

Three arms on the same 58 situations: v0.9.11, candidate X, and X without its two hook texts. Setup: the one of A0 to A3 with the lowest share of correct recordings in stage 1. The wording is changed and measured again at most twice.

Aim: at least **90%** of the situations that must be recorded pass, and **no** run records in the 10 that must not. If X misses the aim, one more arm sends `context_apply` and `context_state` from the start (`alwaysLoad`).

### Added after stage 1, before the first run of stage 2

Stage 1 ([report](stage1/report.md)): recorded correctly A0 59/80, A1 57/80, A2 55/80, A3 61/80. Stage 2 therefore uses **A2** (no skill, later message), although no difference between the four is significant.

- Arms: `V` = v0.9.11 measured again at the same time, `X` = all three texts, `XN` = X with the hook of v0.9.11 (server instructions only).
- In A2 the counted message is the second one, so the new line of the first message is only in the conversation, not in the counted message. The final candidate is therefore also run once in setup A0 (116 runs, arm `X0`) and compared with A0 of stage 1. This is not used to choose the wording.
- The four runs per arm of `en-log` and `ko-log` failed in all arms of stage 1: the models store the line with `context_apply` instead of `context_log`. The check stays as it is.

### First revision, `Y`, before its run

X missed the aim: 62/80 recorded correctly (V 58/80, XN 60/80), nothing recorded in the 20 runs that must not. The failures without ToolSearch fell from 14 to 5, but runs that recorded something other than needed rose from 6 to 12, mostly `context_apply` where `context_log` or `context_probe` was needed: with only names visible, the model loads the one tool the text names.
Y changes only the server instructions of X: it says which of the three recording tools is for what, and the branch sentence is shorter (+94 tokens over v0.9.11, X +74). 116 runs, setup A2, compared with the V runs above by pair.

### After `Y`, before the last runs

Y: 71/80 recorded correctly (88.8%; V 58/80, p = 0.011), nothing recorded in the 20 that must not. One run short of the aim. **No second revision**: six of the nine failures are long texts, length limits or the text of a file somebody else wrote, which these sentences do not address (corrected from "seven" after the commit that registered this), and changing the wording for one more run would fit it to noise. Y is the candidate.

- `YL` = Y with `alwaysLoad` on `context_apply` and `context_state`, setup A2, 116 runs, because the aim was missed.
- `X0` = the candidate Y in setup A0 (first message), 116 runs, registered above; compared with A0 of stage 1.
