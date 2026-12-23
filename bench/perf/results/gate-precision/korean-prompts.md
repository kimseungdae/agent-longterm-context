# Real Korean prompts: four gates (2026-12-23)

This replay let the template rule see messages written after the prompt, like the first run of [gate-default](../gate-default/README.md), where the correction is.

60 user prompts from a private work bank (30 first prompts of a session, 30 later ones, fixed seed), each run through the hook
with only the memory from before it. Totals only; prompts, memory and judgments are not published. No LLM was used.
"Keep-latest" is the gate now on this branch, "relative" is the one that was [not adopted](README.md).

A unit is one state item, one session block or one work trace in the output. Every unit of the gate-off output was judged relevant or
not, and the judgments were saved, before any gate's output was compared. The keep-latest arm was run a day later against the
same saved judgments.

| | gate off | current gate | keep-latest | relative |
|---|---:|---:|---:|---:|
| units attached | 346 | 206 | 228 | 213 |
| relevant units | 79 | 44 | 51 | 52 |
| **unit precision** | **22.8%** | **21.4%** | **22.4%** | **24.4%** |
| session blocks: relevant / attached | 36/207 | 27/158 | 33/174 | 34/159 |
| relevant sessions lost | – | 9 | 3 | 2 |
| state items: relevant / attached | 43/139 | 17/48 | 18/54 | 18/54 |
| relevant state items lost | – | 26 | 25 | 25 |
| prompts that lost every relevant unit | – | 3 | 1 | 1 |
| precision, first prompts | 26.1% | 25.2% | 26.3% | 28.8% |
| precision, later prompts | 10.8% | 11.9% | 11.5% | 12.3% |
| characters attached | 338,761 | 273,168 | 285,025 | 277,689 |

20-21 of the 60 prompts got only a pointer or reminder line with every arm.

## Why unrelated units are attached (keep-latest gate, 177 units)

Each unit has one main cause, tested in this order.

| cause | state items | sessions | all | share |
|---|---:|---:|---:|---:|
| below the bar, kept by the latest-value or source rule | 5 | 8 | 13 | 7% |
| matched on template text, addresses or numbers in the prompt | 5 | 4 | 9 | 5% |
| words scattered over several turns, no turn reaches the bar | 0 | 9 | 9 | 5% |
| a single word | 1 | 6 | 7 | 4% |
| several words, all common in the bank (in 1% of passages or more) | 22 | 80 | 102 | 58% |
| a rare word matches too, but the unit is about something else | 3 | 33 | 36 | 20% |
| work trace | 0 | 1 | 1 | 1% |

Across these causes: 81 of the 177 units (46%) are on prompts for which the gate-off output held nothing relevant at all, and 7
are superseded state items.

## Limits

- The judge wrote the relative rule, and had seen the totals of three arms before the keep-latest arm was run. The judgments were not changed.
- Units were judged from excerpts of up to about 700 characters, not from whole sessions. One bank, one user, 60 prompts: the
  differences between the gates are a few units and are not tested for significance.
- 7 units that only repeat the title of the prompt's own session are left out. 4-5 units per gated arm that the gate-off arm had already attached
  on the session's first prompt, and so did not repeat, were not judged and are left out.
- For later prompts only the first prompt of the session was replayed before the measured one. Confirmed-item and previous-session
  blocks were turned off, because the gate does not touch them.
  **Correction:** turning off the confirmed-item block also turned off the gate's protection of confirmed items on first prompts, so the
  gated arms lose more items here than in real use. See [gate-items](../gate-items/README.md#why-pr-47-lost-nothing-and-this-bank-does).

## What other rules would do here (simulation, nothing implemented)

Removed from the 228 units of the keep-latest gate (177 unrelated, 51 relevant). The phrase list was written after looking at these
matches, so its numbers are optimistic.

| rule | unrelated removed | relevant lost | precision |
|---|---:|---:|---:|
| none | 0 | 0 | 22.4% |
| ignore words that come only from template text, addresses and numbers | 9 | 0 | 23.3% |
| ignore Korean everyday phrases that pass as topic words | 20 | 3 | 23.4% |
| both | 32 | 3 | 24.9% |
| at most 4 sessions | 40 | 5 | 25.1% |
| at most 3 sessions | 58 | 9 | 26.1% |
| at most 2 sessions | 87 | 12 | 30.2% |
| attach nothing when the strongest unit is below twice the bar | 36 | 11 | 22.1% |
| count a word and its stem once | 5 | 6 | 20.7% |
| drop superseded items | 7 | 6 | 20.9% |
