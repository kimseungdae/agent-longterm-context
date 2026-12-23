model claude-haiku-5-5, Claude Code 2.1.356; input tokens of each turn (→), calls separated by commas

| condition | baseline | root | last turn, root − baseline |
|---|---:|---:|---:|
| default, no tool called | 29055, 29055 | 29055, 29055 | 0, 0 |
| default, context_recall and context_read loaded | 29097 → 31449, 29097 → 31449 | 29097 → 31449, 29097 → 31449 | 0, 0 |
| default, context_state and context_apply loaded | 29097 → 33706, 29097 → 33706 | 29097 → 31521, 29097 → 31521 | -2185, -2185 |
| default, all 8 loaded | 29166 → 37743, 29166 → 37743 | 29166 → 34922, 29166 → 34922 | -2821, -2821 |
| ENABLE_TOOL_SEARCH=false, no tool called | 52872, 52872 | 50051, 50051 | -2821, -2821 |
| benchmark (--tools ''), no tool called | 9420, 9420 | 6599, 6599 | -2821, -2821 |
| benchmark with --tools ToolSearch, no tool called | 1737, 1737 | 1737, 1737 | 0, 0 |
