model claude-opus-5-6, Claude Code 2.1.356; input tokens of each turn (→), calls separated by commas

| condition | baseline | root | last turn, root − baseline |
|---|---:|---:|---:|
| default, no tool called | 28509 | 28509 | 0 |
| default, context_recall and context_read loaded | 28551 → 30880 | 28551 → 30880 | 0 |
| default, context_state and context_apply loaded | 28551 → 33137 | 28551 → 30952 | -2185 |
| default, all 8 loaded | 28620 → 37174 | 28620 → 34353 | -2821 |
| ENABLE_TOOL_SEARCH=false, no tool called | 52326 | 49505 | -2821 |
| benchmark (--tools ''), no tool called | 9394 | 6573 | -2821 |
| benchmark with --tools ToolSearch, no tool called | 1711 | 1711 | 0 |
