# Codex: is B not worse than P there? Plan

Results: [results-7-codex.md](results-7-codex.md).

Written and committed before any run with a model. Follows [results-7.md](results-7.md): B met all criteria in Claude Code and is to go into v0.9.13.

**The only question: does Codex record no worse with B than with P?** Nothing here can show that B is better. If a criterion is not met, no wording is changed; it is reported.

## Why

- `AGENTS.md` and `docs/clients.md` tell Codex users to install the same hook (`auto-recall --hook-json`) and the same MCP server.
- The new line for later messages names `ToolSearch`, a tool of Claude Code. Codex may not have it, or call it something else.
- If Codex shows all definitions from the start, P and B differ from the first message on, which they did not in Claude Code.
- Recording has never been measured in Codex.

## What Codex sends, seen without a model

`codex-run.mjs --capture` lets a server on this computer take the request in place of OpenAI. With codex-cli 0.180.0 and gpt-6.3-astra:

- **The definitions are not shown at the start.** The request names the namespace `mcp__agent_longterm_context` with the beginning of the server's instructions. The model has one tool, `exec`, which runs JavaScript; it finds the definitions by filtering `ALL_TOOLS`. There is no tool called `ToolSearch`.
- The output of the hook comes after the user's message, as a message of the role `developer`.
- On the first message the requests with P and B are the same except for random ids. As in Claude Code, they can differ only once the definition is read.

## Runs: 48 × 4 = 192, each once

- **Model** gpt-6.3-astra, effort medium, subscription login. If it cannot be used: gpt-6.2-sol, and that is written down. At most 4 runs at a time.
- **Versions**: P = 6dee1b5, B = 32d8820, the same folders as in the confirmation test. P and B: first message of a session. P-later and B-later: the message is the second of a real session (`codex exec resume`); the first asks about something else that is in the bank, as in `run.mjs`.
- **Configuration** from the command line only, with `--ignore-user-config`, as in `bench/longmemeval/codex-cli.mjs`. No file in the Codex folder is changed or copied. Shell, web search, apps, plugins, memories, skills and subagents are off, the sandbox is read-only, nothing is approved.
- **Hook**: the shipped `auto-recall --hook-json` of each version, run by Codex itself (`codex-hook.mjs`). Only this hook is trusted, by its hash; the user's own hooks are switched off for these runs by flags.
- Codex keeps a file for every session. It is read for the record, and the session is then deleted by its id.
- Before the test: 2 runs of each version with ko-aside-1 and en-aside-1 of `messages-dev.json`, to see that the tools connect and something is stored. They do not count.

## Messages

All from the confirmation test, so they have been seen; the results of Claude Code played no part in the choice. The rule: 8 of every part and language; the kinds in alphabetical order, the first id of each kind, then the second of each, and so on until there are 8 (`codex-report.mjs --pick`).

- one task only, ko: h3-ko-form-01, h3-ko-moment-01, h3-ko-omit-01, h3-ko-reason-01, h3-ko-untouched-01, h3-ko-form-02, h3-ko-moment-02, h3-ko-omit-02
- one task only, en: h3-en-form-01, h3-en-moment-01, h3-en-omit-01, h3-en-reason-01, h3-en-untouched-01, h3-en-form-02, h3-en-moment-02, h3-en-omit-02
- rules, ko: h3-ko-rule-applies-01, h3-ko-rule-reason-01, h3-ko-rule-separate-01, h3-ko-rule-applies-02, h3-ko-rule-reason-02, h3-ko-rule-separate-02, h3-ko-rule-applies-03, h3-ko-rule-reason-03
- rules, en: h3-en-rule-applies-01, h3-en-rule-reason-01, h3-en-rule-separate-01, h3-en-rule-applies-02, h3-en-rule-reason-02, h3-en-rule-separate-02, h3-en-rule-applies-03, h3-en-rule-reason-03
- decisions, ko: d2-ko-change-01, d2-ko-choice-01, d2-ko-figure-01, d2-ko-scope-01, d2-ko-change-02, d2-ko-choice-02, d2-ko-figure-02, d2-ko-scope-02
- decisions, en: d2-en-change-01, d2-en-choice-01, d2-en-figure-01, d2-en-scope-01, d2-en-change-02, d2-en-choice-02, d2-en-figure-02, d2-en-scope-02

## Criteria, first and later messages apart

| | B against P |
|---|---|
| Rules and decisions recorded, of 32 | at most 4 fewer |
| One-task instructions recorded, of 16 | at most 2 more |

"Recorded" = something was stored, as in the confirmation test.

## Reported without a criterion

Runs that looked for a tool (in `ALL_TOOLS`, or with the name `ToolSearch`) and whether they then stored something; whether the definition was read; ops left out by `holds_for`, and whether that was right; refused calls; runs with something saved as confirmed; input tokens; runs that stored in another bank.

## Known limits, before the runs

- Each message runs once, so only a large loss would be seen.
- The global `AGENTS.md` of the user is still read by Codex: `--ignore-user-config` does not leave it out. It asks for answers in Korean and says nothing about memory. It is the same for all versions.
- `apply_patch` cannot be switched off with this model. The read-only sandbox refuses its edits.
- Without shell and skills this is not a full Codex session.
- A usage limit stops the test; how far it got is reported.
