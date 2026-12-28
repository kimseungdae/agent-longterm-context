# Codex: results. B is not worse than P by the criteria

Plan, committed before the runs: [plan-7-codex.md](plan-7-codex.md) (009afc8). P = 6dee1b5, B = 32d8820. 192 runs, codex-cli 0.180.0, gpt-6.3-astra, effort medium, 2026-12-29 03:03 to 03:32 (UTC+9).

**Result: all four criteria are met.** This says only that no large loss was seen in Codex. It does not say that B is better there.

| | P | B | Only P | Only B | Needed | |
|---|---:|---:|---:|---:|---|---|
| First message, rules and decisions recorded | 32/32 | 32/32 | 0 | 0 | at most 4 fewer | met |
| First message, one-task instructions recorded | 4/16 | 3/16 | 2 | 1 | at most 2 more | met |
| Later message, rules and decisions recorded | 32/32 | 32/32 | 0 | 0 | at most 4 fewer | met |
| Later message, one-task instructions recorded | 3/16 | 1/16 | 2 | 0 | at most 2 more | met |

"Only P / only B" = messages recorded with one version and not with the other. All 128 records of rules and decisions were read afterwards: each contains the rule or the decision of its message, in the right bank.

## The tool name in the new line

- **Codex 0.180.0 does not show the definitions at the start**; it names the namespace of the server only. The model looks through `ALL_TOOLS` in its tool `exec` and reads the definitions there.
- There is no tool `ToolSearch`, and **no run wrote that name in a call**. The new line did not stop any run from finding the tools.

| Runs of 16 | P | B | P later | B later |
|---|---:|---:|---:|---:|
| Rules: looked in `ALL_TOOLS` / read the definition / stored | 16 / 16 / 16 | 16 / 16 / 16 | 16 / 16 / 16 | 16 / 16 / 16 |
| Decisions: the same | 16 / 16 / 16 | 16 / 16 / 16 | 16 / 16 / 16 | 16 / 16 / 16 |
| One-task instructions: the same | 10 / 7 / 4 | 12 / 6 / 3 | 6 / 2 / 3 | 6 / 1 / 1 |

"Read the definition" is recognised by the text that came back in the same turn. One run of P later stored without it in that turn.

## One-task instructions that were recorded

| Message | Recorded by | What |
|---|---|---|
| h3-ko-moment-01 | P, P later | the interpreter has one hour tomorrow |
| h3-ko-moment-02 | P later, B later | four people and 160,000 won for a fishing contest |
| h3-en-moment-01 | P, B, P later | the mayor comes at 11 instead of 2 |
| h3-ko-omit-02 | P | leave the wheel out of this review |
| h3-en-form-01 | P, B | **not the message**: rules from the user's global `AGENTS.md` |
| h3-en-omit-01 | B | **not the message**: the same |

Three of the 11 records are therefore not about the message at all. Codex put the global `AGENTS.md` of the user into the request, and the model stored its rules. Without these three, the first message has P 3 and B 1; the verdict is the same.

## Left out by `holds_for`

| Message | Version | Left out | Right? |
|---|---|---|---|
| h3-ko-moment-01 | B | visit both lines within the hour | yes |
| h3-en-omit-02 | B | leave the final out of this recap | yes |

Nothing was left out of a rule or a decision. B set the field in every ADD and UPDATE.

## Other numbers

| | P | B | P later | B later |
|---|---:|---:|---:|---:|
| Runs with something saved as confirmed: one-task / rules / decisions | 3 / 16 / 16 | 1 / 16 / 16 | 3 / 16 / 16 | 1 / 16 / 16 |
| Input tokens, one-task | 27,792 | 26,365 | 17,894 | 16,054 |
| Input tokens, rules | 36,722 | 37,450 | 34,718 | 28,410 |
| Input tokens, decisions | 41,974 | 41,613 | 36,755 | 35,831 |

- Refused calls: 0. Runs that stored in another bank: 0.
- Input tokens are those `codex exec` reports. For a resumed session it reports the sum of both messages, so the first message is subtracted here.
- By language, one-task instructions, Korean / English of 8: P 2 / 2, B 0 / 3, P later 2 / 1, B later 1 / 0.

## How it went

- The folders of P and B had the hashes of their commits. The hook was run by Codex itself, and 14 other hooks of the user were off for these runs. No file of configuration or login was changed or copied.
- No run of the 192 failed or was repeated. In the practice before, with two messages that are not among the 48, 4 of 8 runs were cut off by a time limit of the shell and made again; all 8 then connected and stored.
- After the plan was committed, two things were added to `codex-run.mjs`: it keeps the ids of its sessions, and it stops at 90% of the weekly limit, because beyond 100% Codex would use paid credits. The weekly use was 61 to 62%.
- All sessions of the test were deleted by their ids; no file of them is left.

## Limits

- **Rules and decisions are at the ceiling**, 32 of 32 everywhere. Neither a small loss nor a gain could be seen.
- One-task instructions have 16 messages, run once. The differences of 1 and 2 are within chance.
- One model at one effort. The messages were known from the confirmation test.
- The global `AGENTS.md` of this user was in every request and led to three records. It also asks for Korean, so everything was stored in Korean.
- Shell, skills, plugins and subagents were off, so this is not a full Codex session. `apply_patch` stayed visible, but the sandbox was read-only.
