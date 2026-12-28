# Instructions for one task: the first message of a chat, and later messages with memory attached. Rules, written before the runs

Development, no confirmation test; set 6 stays unused. Background: [results-4-dev.md](results-4-dev.md). Paid runs of A and B together: at most 400.

**What counts as recorded**: one call of `context_apply`, `context_log` or `context_probe` succeeded. A run that ends with an error of the client, the network or a usage limit is repeated; nothing else is.

## A. First message of a chat

"v0.9.12 recorded 1 of 40 instructions for one task" was measured on later messages. On the first message the line is another, longer one (`RECORD_FIRST`) and stands apart, so that number does not carry over.

The messages of `bench/state-tools/messages-dev.json` (as of f537143) are sent as the first message of a chat with an empty bank, default settings of Claude Code, one round:

| Model | Version | Messages | Runs |
|---|---|---|---:|
| Haiku 5.5 | v0.9.12 | 40 for one task, 40 rules said in passing | 80 |
| Haiku 5.5 | v0.9.11, which had no recording line | 40 for one task | 40 |
| Sonnet 5.5 | v0.9.12 | 40 for one task | 40 |

**Rule**: if Haiku 5.5 with v0.9.12 records at most 3 of the 40, the first message is taken to have no such problem and B starts. If it records 4 or more, the work stops there and is reported; B is not started and no wording is changed.
All 40 count, including the six marked `arguable`, which are also reported apart. The other two rows are reported and decide nothing.
