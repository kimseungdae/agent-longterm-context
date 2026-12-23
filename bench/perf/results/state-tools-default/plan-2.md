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
