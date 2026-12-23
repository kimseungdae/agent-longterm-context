"""Builds the prompts of the Tool Definition Quality Score 1.2 (the rubric Glama publishes) with the code of the `tdqs` package itself.

python -I prompts.py <unpacked tdqs-0.1.0>/src < tools.json > prompts.json

The package's __init__ is not run (it imports an MCP and an HTTP client that are not needed here); only pydantic is required.
"""
import json
import sys
import types

root = sys.argv[1]
package = types.ModuleType("tdqs")
package.__path__ = [f"{root}/tdqs"]
sys.modules["tdqs"] = package

from tdqs.build_server_coherence_prompt import CoherencePromptTool, build_server_coherence_prompt  # noqa: E402
from tdqs.build_tool_scoring_prompt import build_tool_scoring_prompt  # noqa: E402
from tdqs.compute_context_signals import compute_context_signals  # noqa: E402
from tdqs.evaluate_hard_gates import evaluate_hard_gates  # noqa: E402
from tdqs.find_shadow_candidates import CostedTool, find_shadow_candidates  # noqa: E402
from tdqs.parse_tool_definitions import parse_tool_definitions  # noqa: E402
from tdqs.prompts.server_coherence_system_prompt import SERVER_COHERENCE_SYSTEM_PROMPT  # noqa: E402
from tdqs.prompts.tool_scoring_system_prompt import TOOL_SCORING_SYSTEM_PROMPT  # noqa: E402

tools = parse_tool_definitions(json.loads(sys.stdin.buffer.read())).tools
signals = [compute_context_signals(t) for t in tools]
assert all(evaluate_hard_gates(t).flags == () for t in tools)
out = {
    "tool_system": TOOL_SCORING_SYSTEM_PROMPT,
    "tools": {
        t.name: build_tool_scoring_prompt(context_signals=s, sibling_tool_names=[o.name for o in tools if o.name != t.name], tool=t)
        for t, s in zip(tools, signals)
    },
    "server_system": SERVER_COHERENCE_SYSTEM_PROMPT,
    "server": build_server_coherence_prompt(
        server_name="agent-longterm-context",
        shadow_candidates=find_shadow_candidates(CostedTool(invocation_cost=s.invocation_cost, name=t.name) for t, s in zip(tools, signals)),
        tools=[CoherencePromptTool(context_signals=s, description=t.description, name=t.name) for t, s in zip(tools, signals)],
    ),
}
sys.stdout.buffer.write(json.dumps(out, ensure_ascii=False).encode())
