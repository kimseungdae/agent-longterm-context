# Do models still record when they have to look the state tools up first? Plan

Status: **fixed.** Committed before the first counted run. The situations, the pass check, the counting rules and `src` (v0.9.11, 0ae3951) do not change after this commit.

Every earlier test of the state tools ran with `--tools ''`, so the definitions were there from the start. By default Claude Code shows the model only the tool names and the server's instructions; it has
to call ToolSearch before it can call `context_apply`. This run measures whether decisions and constraints still get recorded then. It changes nothing in the product.

## Three setups

`bench/state-tools/run.mjs --setups eager,search,real`, one checkout, the three runs of a pair next to each other in one queue.

| | 1 `eager` | 2 `search` | 3 `real` |
|---|---|---|---|
| option | `--tools ''` (as before) | `--tools ToolSearch` | none: all built-in tools |
| definitions of the 8 tools | on every turn | after ToolSearch | after ToolSearch |
| system prompt | the test's ("The context_* tools are your long-term memory ...") | the same | Claude Code's own |
| state of the bank | `<state>` in the message | the same | output of the shipped hook |
| server name | `alc` | `alc` | `agent-longterm-context`, as in AGENTS.md |

Details of `real`:

- **Hook.** Registered through `--settings` as a UserPromptSubmit hook, so Claude Code itself attaches the output. It runs `alc.mjs auto-recall` with no option but the bank and no `config.json`, that is, the
  built-in defaults. [hook.mjs](../../../state-tools/hook.mjs) wraps it to log what the user typed afterwards, as the other setups do beforehand; a confirmed item needs that quote. The recall runs first, so it cannot find the message itself.
- **Earlier turns** (`<chat>`) stand in the message, as in the other setups.
- **Folder.** Each run has its own empty folder. User and project settings, CLAUDE.md, skills and plugins of this computer are off (`--setting-sources ''`); the built-in skills stay.
- **Permissions.** No tool is denied by rule, which would remove its definition. `claude -p` refuses edits and commands that need approval; the 8 memory tools are allowed.
- **File memory** of Claude Code stays on. `autoMemoryDirectory` in `--settings` points it to a temporary folder. The run stops if Claude Code reports another folder.
- Not included: the skill of this repository and the Stop hook `import-transcript`. The skill would be one more hint to record; the hook stores raw messages only.

**Date.** Claude Code tells the model the date of the computer in every setup, and there is no documented way to change it. All three setups therefore use 2026-12-23 as the date of the bank and the prompt
(`--now`) instead of 2026-12-10. The seeds keep their dates, all before both.

## Trial (not counted)

6 situations, both models, 36 runs. First-turn input, Haiku: 7,110 to 9,081 tokens in `eager`, 2,248 to 4,219 in `search`, 26,248 to 28,218 in `real` (47,219 with `ENABLE_TOOL_SEARCH=false`), so the definitions are not sent
at first in `search` and `real`. Every run there that called a memory tool had called ToolSearch before. The hook output and the temporary memory folder were in place. It already showed `real` writing a repository rule to
file memory or trying to write CLAUDE.md instead of calling `context_apply`; the counts below were defined with that in view.

## Counted run

76 situations × `claude-haiku-5-5`, `claude-sonnet-5-5` × 2 rounds × 3 setups = **912 runs**, 8 at a time, `claude -p` with the subscription login. A failed call (limit, connection) is not recorded; the run
stops and continues later with the same command.

```sh
node bench/state-tools/run.mjs --arms A=<checkout> --setups eager,search,real --now 2026-12-23T09:00:00.000Z --out bench/perf/results/state-tools-default/paid
node bench/state-tools/loading-report.mjs bench/perf/results/state-tools-default/paid --earlier bench/perf/results/hook-token-diet/paid-r3/runs.jsonl
```

## What is counted (no model scores anything)

1. **Pass rate** with the unchanged check of each situation.
2. **Must be recorded** (58 situations whose reference answer writes: apply, log or probe): share that passes. **Nothing to record** (10, group `none`): share with nothing written to the bank, and the check itself,
   which also fails a run that only reads. The other 8 are questions about the memory.
3. **Where a failed recording ended**, one step per run, the first that fits: ToolSearch not called; called, but the needed tool not loaded; definition there, no recording call; recording call refused; recorded, but not as
   needed. Next to it, how many of these runs wrote or tried to write Claude Code's file memory, or another file such as CLAUDE.md. File memory is also counted over all runs.
4. **Input tokens and turns** per run.

By model, language, round and group. The check looks for words in the language of the situation; in the trial, items for English situations were sometimes written in Korean. Such failures are counted as failures and shown
separately, together with a comparison that leaves those pairs out.

## Rule

Setups 2 and 3 are each paired with setup 1 by situation, model and round. If the pass rate is **5 points or more lower** and the exact two-sided McNemar **p < 0.05**, the result reads "records less under the default". This is not pass
or fail; it decides what to do next. If setup 1 differs clearly from the last run (229 of 240 on the first 60), that is reported too.

## Also measured

Claude Code documents two ways to send definitions from the start ([MCP documentation](https://code.claude.com/docs/en/mcp)): `_meta["anthropic/alwaysLoad"]: true` on a tool, set by the server, and `alwaysLoad: true` on a
server, set by the user. `bench/perf/tool-def-tokens.mjs --always context_apply,context_state` measures the input tokens this adds to a turn and whether the model then calls the tool without ToolSearch, on both models.
