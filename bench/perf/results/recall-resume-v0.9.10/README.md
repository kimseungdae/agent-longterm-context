# Resume: reading the rest of a cut hook ledger through `context_recall` — stage 1 (no LLM)

2026-12-21, Node 24.24.0, Windows 11, Intel Core Ultra 5 125H. Code: branch `kimseungdae/alc-recall-resume` on top of
`release-v0.9.9` (2a0e1ee). Baseline: the same release code, unchanged.

The split hook (`--part k/N`, [../hook-parts-v0.9.9/](../hook-parts-v0.9.9/README.md)) recovered the evidence that the
9,500-character hook cap cuts away (LongMemEval-S 380 → 428 of 470, multi-session 74 → 100 of 121, LoCoMo 300
76.5% → 84.6%), but four hook processes per prompt failed the later-prompt latency criteria, so it was left out of
v0.9.9. This is the alternative from that design round: the hook stays one process, says how much did not fit, and the
model reads the rest of **the same ledger** with one tool call. Stage 2 (a real model) is only proposed:
[stage2-plan.md](stage2-plan.md).

## Design

**Hook.** `auto-recall` already builds the uncapped ledger first (the first assembly of its fit-to-cap loop) and then
the capped page. When the page is cut, the hook compares the two: lines of the uncapped ledger's evidence (inside
`<memory hits>`, without headings and footers) that are not on the page **verbatim** are the rest (lines printed with a
narrowed agent excerpt or a cut tail count as not shown). If there is a rest, the line before `</memory hits>` is

```
+58 more evidence lines (15 sessions) did not fit: call context_recall with resume="d1a49d2cd0" to read them
```

The cap is lowered by the room for that line (120 characters) only when the output has to be cut, so outputs
that fit are byte-identical to v0.9.9. If the cap is so small that the line would take more than half of it, there is no
line. Off with `recall.resume: false` or `--no-resume`.

**Key.** 10 hex characters: sha1 of the record below without the line hashes (bank, search arguments, clock, render
budget, excluded ids, fingerprint). The same prompt on the same bank state gives the same key. Following pages are
`<key>+<position>`.

**Record, no memory text.** `<ALC_HOME>/resume/<UTC date>/<key>.json` holds only what is needed to rebuild the ledger:
the search arguments (the cleaned prompt, limit, project, scope, aliases, excluded roles), the hook's clock (`now`, so
"N days ago" and recency are the same), the render budget, the event ids the hook left out (the continuation block's ids
on a first prompt; on a later prompt the already attached ids, the current session and the item ids shown), a
fingerprint of the evidence lines, 8-hex hashes of the lines shown and of the rest in ledger order, and the event ids of
those lines (numbers). Day folders older than two days are removed when a record is written. A test checks that a word
of the stored messages does not appear in the record.

**Rebuild.** `context_recall` with `resume` (no query needed; default budget 8000) loads the record, runs the same
`Store.recall` with the same arguments and clock, renders the ledger with the same budget, and drops every line whose
hash was shown. The remaining lines are printed in the hook's order with their section and session headings repeated;
if they do not fit the budget the result ends with `+N more lines: call context_recall with resume="<key>+<pos>"`.

**Fingerprint mismatch** (new records changed the ranking between the hook and the call). Lines whose hash is in the
hook's rest keep their place; lines that are new or changed go after them; the result says the memory changed. If a
message of the hook's rest is nowhere in the rebuilt ledger (its session dropped out of the ranking), it is printed
again from its id with the query excerpt, in its old place. In the writer test below (small banks), 450 of 500 calls
held every evidence id of the no-writer reference before this step was added, 500 of 500 after.

**Tool results.** A `context_recall` search whose ledger leaves sessions out for budget also ends with a resume line;
its rest is the ledger at three times the requested budget, and the result is re-rendered with the line's share taken
off the budget, so the budget still holds.

**Alternatives considered.** (1) Putting the query in the key: keys of 100+ characters for the model to copy, against
"short". (2) Storing the uncapped ledger text: simplest and exactly deterministic, but writes memory text to a second
place on disk. (3) Asking the model to pass the query again with the key: models paraphrase, and the rebuild would differ.
(4) Recording the hook's query in the bank's SQLite: a write transaction in every hook that cuts (lock contention with
other sessions), and a schema change. The record file (search arguments and hashes only) avoids all four.

## Results

### LongMemEval-S, 470 answerable questions: every evidence turn printed

`evidence-loss.mjs --conditions hook --resume`, the shipped hook defaults (focus ledger, budget 8000, 9,500 characters).
Baseline = the release code (2a0e1ee) run the same day; split hook = the v0.9.9 experiment.

| | v0.9.9 single hook | this branch, hook only | **hook + resume once** | hook + resume to the end | split hook (4 parts) |
|---|---:|---:|---:|---:|---:|
| all 470 | 380 | 381 | **428** | 428 | 428 |
| knowledge-update (72) | 67 | 67 | 71 | 71 | 71 |
| multi-session (121) | 74 | 73 | **100** | 100 | 100 |
| single-session-assistant (56) | 56 | 56 | 56 | 56 | 56 |
| single-session-preference (30) | 21 | 22 | 27 | 27 | 27 |
| single-session-user (64) | 62 | 62 | 62 | 62 | 62 |
| temporal-reasoning (127) | 100 | 101 | 112 | 112 | 112 |
| union contains the uncapped 8k hook ledger | | | **470 / 470** | 470 / 470 | 467 / 470 |

- The hook output has a key on 461 of 470 questions. One resume call always finished the rest (no second page at the
  default 8000 budget); the largest resume page is 27,970 characters, median 25,772.
- Hook only: the reserved 120 characters lost the evidence of 2 multi-session questions (0a995998, 36b9f61e) and gained
  3 others (the smaller cap packs the page differently), 381 against 380. The 9 uncut outputs have the same length as the
  baseline's (byte equality: latency run below).
- The 42 questions still incomplete are not in the uncapped ledger either: 6 at retrieval (a), 19 at the turn stage
  (a2), 17 not packed into the 8k ledger (b).

### LoCoMo (categories 1-4, question as the prompt, `auto-recall --every-prompt`)

`bench/locomo/evidence_recall.mjs --resume`: a turn counts as present when a 40-character piece of it is printed.

| all evidence present | v0.9.9 single hook | this branch, hook only | **hook + resume once** | split hook |
|---|---:|---:|---:|---:|
| all categories, 1,532 questions | 72.8% | 72.7% (1,113) | **83.0%** (1,271) | 83.0% (1,271) |
| run.mjs's 300 questions (298 with evidence) | 76.5% | 75.8% (226) | **84.6%** (252) | 84.6% (252) |
| category 1, multi-hop (282) | | 25.2% | 48.6% | |
| category 2, temporal (320) | | 78.8% | 87.5% | |
| category 3, open-domain (89) | | 40.4% | 52.8% | |
| category 4, single-hop (841) | | 89.7% | 96.0% | |

Keyed 1,523 of 1,532; union contains the uncapped ledger 1,532 / 1,532 (300 set: 298 / 298); one page always enough
(largest 23,820 characters); same key twice gave the same text on every question. The v0.9.9 and split-hook columns are
from [../hook-parts-v0.9.9/](../hook-parts-v0.9.9/README.md) (the split hook's page 1 is the v0.9.9 hook). **Hook only
is slightly worse than v0.9.9** because of the 120 characters kept free for the note: 1,113 against 1,115 questions
(all), 226 against 228 (300 set). The category rows are this branch's 1,532-question run.

### Determinism

| | result |
|---|---|
| same key called twice, no writer (LongMemEval-S 470, LoCoMo 1,532) | 470 / 470, 1,532 / 1,532 identical |
| the hook run twice on the same bank (unit test) | same output, same key |
| another session logs a 300-character line every 10 ms, small banks (about 500 events; 50 questions × 10 calls, 1,642 writes) | 0 errors; 500 / 500 calls hold every evidence id of the no-writer reference; 435 / 500 identical to it, 65 flagged "memory changed" |
| same, before the id fallback (same 50 questions, 2,780 writes) | 0 errors; 450 / 500 |
| same writer, the 50,000-event bank (20 questions × 10 calls, 3,810 writes) | 0 errors; 200 / 200 hold the reference; 198 / 200 identical, 2 flagged |
| resume call in-process, 50k bank, under the writer | p50 303 ms, p95 449 ms (no writer p50 264, p95 369) |

### Single-hook latency (same run, alternated prompt by prompt)

The 50,000-event LongMemEval-S bank, the first 100 question texts, each on new sessions: the release code's single hook
and this branch's single hook, first then later prompt, alternating which goes first; then one `alc recall --resume`
process when the output had a key (99 of 100; the one uncut output was byte-identical to the baseline's). Wall time of
the whole process (Node start included), ms. Run 3 also has the hook's own telemetry, which times the resume work
inside the hook (comparing the cut page with the uncapped ledger, hashing, writing the record).

| run | baseline first p50 / p95 | **new first** p50 / p95 | baseline later p50 / p95 | **new later** p50 / p95 | per prompt, new − baseline: median (slower / faster) first; later | resume call p50 / p95 |
|---|---|---|---|---|---|---|
| r1 | 2,560 / 5,611 | 2,370 / **5,087** | 1,740 / 4,309 | 1,666 / **4,483** | not recorded | 2,032 / 4,850 |
| r2 | 1,795 / 3,792 | 1,801 / **4,164** | 1,104 / 3,824 | 1,101 / **3,119** | +29 (51 / 49); −20 (43 / 57) | 1,520 / 3,537 |
| r3 | 1,993 / 3,961 | 1,906 / **3,959** | 1,172 / 2,602 | 1,310 / **2,583** | +50 (54 / 46); +23 (53 / 47) | 1,413 / 2,847 |

- p95 of the new hook minus the baseline's: first prompt −524, **+372**, −2 ms; later prompt **+174**, −705, −19 ms.
  The tail moves by several hundred milliseconds either way between runs on this machine; there is no run where both
  p95 were higher, and no consistent direction. The per-prompt medians are +29 / +50 ms (first) and −20 / +23 ms
  (later), with slower and faster prompts about even (sign test far from significance).
- **The resume work itself** (r3 telemetry, 107 hook calls that wrote a note): p50 10.3 ms, p95 25.5 ms, max 53 ms,
  against p50 1,127 ms / p95 2,431 ms for the whole hook call inside the process.
- Later prompts rarely cut (the reminder path), so their code path is unchanged; their differences are noise.
- r1 and r2 ran the code before the telemetry field was added (same output); r3 the final code. The machine was idle
  apart from these runs (CPU 2% between runs), but r1 was slower overall than r2 and r3.

### `context_recall` default budget: 1500 → 8000

The tool's default applies when neither the call nor `config.json` gives a budget (the recommended config already
sets 8000, as does the hook). One call with the question sentence as the query (a model usually passes keywords and
`queries` sets, so this measures the tool's packing, not the model's search), default limit 8,
[../../../longmemeval/tool-budget.mjs](../../../longmemeval/tool-budget.mjs):

| ledger | budget | every evidence turn printed (of 470) | + its resume key followed | mean characters |
|---|---:|---:|---:|---:|
| focus (recommended config) | 1500 | 228 | 396 | 5,120 |
| focus | 8000 | **427** | 451 | 28,748 |
| session (no config.json) | 1500 | 97 | 415 | 4,977 |
| session | 8000 | **442** | 463 | 28,786 |

So the default is now 8000. The cost is larger tool results (about 29,000 characters, under Claude Code's 25,000-token
MCP output limit).

## Not done here

- Stage 2 (a real model): proposed in [stage2-plan.md](stage2-plan.md), not run.
- Hermes and Pi call the hook with `--max-chars 0`, so they never get a resume line; their own recall tools do not take
  `resume`.
- README, CHANGELOG and the overview PDF are to be updated with the release that ships this.

## Files

- `evidence-lme-s470-resume.jsonl`: this branch, per question (hook, resume1, resumeall); `evidence-lme-s470-baseline.jsonl`: the release code's hook, same day.
- `locomo-all.json`, `locomo-300.json`: per question (`present` hook only, `present1` + one resume call, `presentAll` to the end, coverage, pages).
- `writer-small-banks.json`, `writer-small-banks-before-id-fallback.json`, `writer-50k.json`: determinism under a writer.
- `latency-50k-r1.json` .. `r3.json`: latency runs (r2 and r3 also hold every wall time, `ms`).
- `tool-budget-focus.jsonl`, `tool-budget-session.jsonl`: the default-budget comparison.

## Commands

```sh
node bench/longmemeval/evidence-loss.mjs --data longmemeval_s_cleaned.json --out resume.jsonl --conditions hook --resume --cache <dir>
node bench/longmemeval/evidence-loss.mjs --summary resume.jsonl
node bench/locomo/evidence_recall.mjs --data locomo10.json --resume --home <dir> --json locomo-all.json
node bench/locomo/evidence_recall.mjs --data locomo10.json --resume --sessions-per-conv 3 --home <dir> --json locomo-300.json
node bench/perf/resume-writer.mjs --data longmemeval_s_cleaned.json --cache <dir> --rows resume.jsonl --n 50
node bench/perf/resume-writer.mjs --data longmemeval_s_cleaned.json --home <50k bank home> --bank perf --n 20
git archive 2a0e1ee bin src | tar -x -C <base dir>
node bench/perf/resume-latency.mjs --data longmemeval_s_cleaned.json --base <base dir> --home <dir> --queries 100
node bench/longmemeval/tool-budget.mjs --data longmemeval_s_cleaned.json --cache <dir> --ledger focus
node bench/longmemeval/tool-budget.mjs --data longmemeval_s_cleaned.json --cache <dir> --ledger session
```
