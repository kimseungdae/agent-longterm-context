# LoCoMo multi-turn benchmark

[LoCoMo](https://github.com/snap-research/locomo) has 10 long conversations between two people. Each conversation has about 19 sessions and 105 to 260 questions. This runner uses LoCoMo to measure auto-recall inside a chat session, which LongMemEval (one question per bank) cannot show.

## Method

1. **Store.** Each conversation goes into its own bank, one event per message (`Speaker: text`, with photo captions). The timestamp of each event is its session date. "Today" is one day after the last session.
2. **Sessions.** The non-adversarial questions (categories 1 to 4, 1,540 in all) are shuffled with a seed. The runner takes `--sessions-per-conv` chunks of `--turns` questions per conversation. One chunk is one Claude session: the first question starts it with `--session-id`, and the next ones continue it with `--resume`.
3. **Hook.** Before each question, the real `alc auto-recall --session <sim session>` runs with `--budget`, `--ledger focus`, and the condition flags. Its output goes under the question, as the `UserPromptSubmit` hook does. The model also has `context_recall` and `context_read`.
4. **Judge.** A Sonnet yes/no judge compares the answer with the gold answer.

| Condition | What runs |
|---|---|
| `none` | no hook, no memory tools (the harness alone) |
| `hindsight` | Hindsight's default hook: the reflect answer on the first prompt, nothing later, plus `hindsight_recall` as a tool. Store first with `hindsight_ingest.mjs` against a running Hindsight server. |
| `every` | `--every-prompt` (full recall on every prompt) |
| `later2k` | `--later-budget 2000` (0.5.0 defaults) |
| `later8k` | `--later-budget 8000` (0.6.0 defaults) |
| `everynocap`, `later8knocap` | `every` and `later8k` with `--max-chars 0`: the 9,500-character hook cap (0.8.0) turned off. Claude Code itself moves hook output over 10,000 characters to a file, so these show what the cap costs, not what Claude Code would deliver |

## Run it

```sh
curl -L -O https://raw.githubusercontent.com/snap-research/locomo/main/data/locomo10.json
node bench/locomo/run.mjs --data locomo10.json --out runs/locomo --conditions every,later2k,later8k \
  --sessions-per-conv 2 --turns 10 --model claude-haiku-5-5 --concurrency 6
```

For the `hindsight` condition, store the conversations first:

```sh
node bench/locomo/hindsight_ingest.mjs --data locomo10.json --concurrency 6   # Hindsight API on 127.0.0.1:8888
```

Wait until no bank has pending operations (consolidation), then run with `--conditions none,hindsight,every,later2k,later8k`. `report.py` prints accuracy with session-bootstrap CIs and paired McNemar tests with Holm correction:

```sh
python3 bench/locomo/report.py runs/locomo/results.jsonl
```

A session that stopped part way runs again from the start on a rerun. When you read a results file, keep the last row per `(cond, sim, turn)`.

## Results

See [../session-recall/README.md](../session-recall/README.md#4-final-comparison-no-memory-vs-hindsight-vs-alc-multi-turn). The files are:

- **Final run:** [results/final-5cond-30x10-haiku-5-5.jsonl](results/final-5cond-30x10-haiku-5-5.jsonl), with 1,500 rows (300 questions × 5 conditions), and its report [results/final-5cond-30x10-report.md](results/final-5cond-30x10-report.md).
- **Earlier run:** [results/multiturn-20x10-haiku-5-5.jsonl](results/multiturn-20x10-haiku-5-5.jsonl), with 600 rows and 3 conditions. Its system prompt named ALC's tags and tools.

Both runs are from 2026-12-08.

## v0.9.7 rerun (2026-12-17)

Same 30 sessions × 10 questions (seed 1), Haiku 5.5 answering, Sonnet 5.5 judging. `none` (0% before) and `hindsight` (needs a running Hindsight server) were not rerun.

| Condition | Run 1 | Run 2 | Median characters attached per prompt |
|---|---|---|---|
| `every` | 74.0% | 72.0% | 8,710 |
| `later8k` (current defaults) | 72.7% | 74.0% | 895 (reminder or pointers on most later prompts) |
| `everynocap` | 80.0% | | 29,874 |
| `later8knocap` | 77.0% | | 894 |

- **The drop from 79.7% (2026-12-08) is the hook cap.** The 2026-12-08 run passed the whole 8k-token recall (about 29,800 characters) to the model. Since 0.8.0 `auto-recall` caps its output at 9,500 characters, and `every` fell to 74.0% (paired with the 2026-12-08 run: 30 vs 13 questions right only on one side, p = 0.014). With the cap off it scored 80.0% (paired with the capped run: 26 vs 8, p = 0.003, Holm-adjusted 0.015).
- **Run to run.** `every` r1 vs r2: 14 vs 8 (p = 0.29); `later8k`: 17 vs 21 (p = 0.63).
- Files: [results/v0.9.7-r1-haiku-5-5.jsonl](results/v0.9.7-r1-haiku-5-5.jsonl) (all four conditions) and [results/v0.9.7-r2-haiku-5-5.jsonl](results/v0.9.7-r2-haiku-5-5.jsonl). On Windows the runner now resolves its own path with `fileURLToPath`; before, it could not find `bin/alc.mjs`.

```sh
python3 bench/locomo/report.py bench/locomo/results/v0.9.7-r1-haiku-5-5.jsonl   # PYTHONUTF8=1 on Windows
```

## v0.9.9 check (2026-12-17)

One run of `every` and `later8k` on 20 sessions × 10 questions (`--sessions-per-conv 2`, the first two of the three sessions per conversation above), same models. Paired with the same 200 questions of the v0.9.7 runs:

| Condition | v0.9.9 | v0.9.7 r1 / r2 (same 200) | Right only on one side vs r1 / r2 |
|---|---|---|---|
| `every` | 73.0% | 74.5% / 71.5% | 8 vs 11 (p = 0.65) / 13 vs 10 (p = 0.68) |
| `later8k` | 70.0% | 69.5% / 71.5% | 9 vs 8 (p = 1.0) / 11 vs 14 (p = 0.69) |

The attached text had the same length as in v0.9.7 on all 400 prompts: LoCoMo banks hold only `user` lines (both speakers), so the 0.9.9 agent-excerpt narrowing never applies, and the near-duplicate fold only looks at notes. The differences above are answer-model noise. File: [results/v0.9.9-r1-haiku-5-5.jsonl](results/v0.9.9-r1-haiku-5-5.jsonl).

## Data license

Some benchmark records in this repository contain text from the LoCoMo dataset. That text is not covered by this repository's MIT license. It is licensed under [Creative Commons Attribution-NonCommercial 4.0 International (CC BY-NC 4.0)](https://creativecommons.org/licenses/by-nc/4.0/).

- **Creators:** Adyasha Maharana, Dong-Ho Lee, Sergey Tulyakov, Mohit Bansal, Francesco Barbieri and Yuwei Fang. "Evaluating very long-term conversational memory of llm agents", [arXiv:2402.17753](https://arxiv.org/abs/2402.17753), 2024.
- **Source:** [snap-research/locomo](https://github.com/snap-research/locomo), file `data/locomo10.json`.
- **License notice:** the dataset's [LICENSE.txt](https://github.com/snap-research/locomo/blob/main/LICENSE.txt) is the text of CC BY-NC 4.0 ([legal code](https://creativecommons.org/licenses/by-nc/4.0/legalcode.en)).
- **Disclaimer of warranties:** see Section 5 of that license, "Disclaimer of Warranties and Limitation of Liability".
- **Changes:** the records are not a copy of the dataset file. They hold a selection of its questions with the wording unchanged, and some also hold the dataset's gold answers or, for category 5, its adversarial answers. This repository added its own fields, such as model answers, judge results and retrieval measurements. Model answers can repeat wording from the conversations.

**Where the text is:** the LoCoMo records under [results/](results/) and [../perf/results/](../perf/results/), including questions quoted in the notes there. In the JSON and JSONL records, a row with a LoCoMo conversation ID in `sample` (for example `conv-26`) carries dataset text in `question`, in `gold` (except the fixed category 5 label `(no answer: category 5)`) and in `adversarial_answer`, when those fields are present. `locomo10.json` itself is not included in this repository.
