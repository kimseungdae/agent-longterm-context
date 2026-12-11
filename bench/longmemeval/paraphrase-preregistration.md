# Pre-registration: lexical gap on paraphrased questions

Written and committed before the full run. Results will be added below the line, without changing anything above it.

## Question

Lexical search misses evidence that uses other words than the question. On LongMemEval-S, 6 of the 470 answerable questions share no search word with their answer session. That count comes from the questions the search was developed on, and those questions mostly reuse the user's own words. This test measures retrieval misses apart from reading: whether the answer session reaches the ledger *before* any reader model sees it, when the question is reworded, and how much one retry with agent-written keyword sets (`queries`) recovers.

## Set

- All 470 answerable LongMemEval-S questions (`longmemeval_s_cleaned.json`, abstention questions excluded). No sampling.
- `paraphrase.mjs` builds three things per question with the Claude CLI. There are no settings, hooks or tools, and each call is limited to one turn.
  1. **Paraphrase** (`claude-sonnet-5-5`). The writer sees the question and the evidence turns (the user's answer turns, or every answer turn if none is the user's, each cut at 2,500 characters). It rewrites the question with the same meaning and answer. Each question word that also occurs in the evidence becomes a synonym, a broader term or a description. Because the writer sees the evidence, this is a **stress test** of the gap, not a sample of how people naturally reword questions.
  2. **Same-answer check** (`claude-sonnet-5-5`, separate call). The checker sees the original question, the paraphrase and the gold answer, and replies whether the gold answer is also the correct and complete answer to the paraphrase. Rows that fail are excluded from the main table, and their count is reported.
  3. **Retry keywords** (`claude-haiku-5-5`). This model sees **only** the paraphrased question and its date, and writes 3–5 keyword sets for a second search. It does not see the first ledger, which is a simplification.
- Prompts are in `paraphrase.mjs` (`WRITER_PROMPT`, `CHECK_PROMPT`, `AGENT_PROMPT`). One attempt per question, up to 3 tries on a CLI or JSON error. The generated set is published in `results/paraphrase-s.jsonl`.

## Arms and metrics (`paraphrase-retrieval.mjs`, no LLM)

Each recall uses the focus ledger (the hook default since 0.8.0), `limit` 50, budgets 8,000 and 16,000.

| Arm | Search |
|---|---|
| A original | the question as written |
| B paraphrase | the paraphrase |
| C retry | B, plus one more recall with the paraphrase and the retry keywords as `queries`, at the same budget. Evidence counts if either ledger printed it. |

- **Primary:** evidence complete @8k (every answer turn printed), A vs B and B vs C. Both are paired with an exact McNemar test.
- **Secondary:**
  - "session entered" (at least one answer turn printed), at 8k and 16k
  - the same numbers at 16k
  - by question type
  - mean ledger tokens (C counts both ledgers)
  - the number of distinct question search words that occur in the evidence, original vs paraphrase (`matchedQueryWords`)
- **No ship decision depends on this run.** It is a measurement for the README, reported as measured.

## Dry run

The procedure was checked on 3 questions before this file was committed.
- The first version of arm C passed `skip_sessions` with the sessions that B's ledger showed.
- On one question, B showed the answer session but not its answer turn (the turn did not fit). Skipping that session hid the answer from the retry, and C scored lower at 16k than at 8k.
- An agent would `context_read` that session instead of skipping it. C therefore does not use `skip_sessions`. This change was made before the full run.

---

## Results (2026-12-11)

**The set.** 468 of 470 questions were built. For 2 questions, the writer replied with two JSON objects in all 3 tries, and those questions are left out. 38 paraphrases failed the same-answer check and were excluded, which leaves **430**. Most exclusions changed the scope of the question: "playlists I have" became "playlists I made", and "rice" became "grain". Files: [results/paraphrase-s.jsonl](results/paraphrase-s.jsonl) (the set, with the check's reason and the retry keywords) and [results/paraphrase-s-retrieval.jsonl](results/paraphrase-s-retrieval.jsonl) (per question, every arm and budget).

**Word overlap.** These are distinct question search words that occur in the evidence turns, counted per question.

| | 0 | 1 | 2 | 3 | 4+ |
|---|---|---|---|---|---|
| Original | 16 | 52 | 63 | 70 | 229 |
| Paraphrase | 156 | 149 | 71 | 28 | 26 |

This count uses the evidence turns, not the whole answer session. That is why it differs from the 6 questions in the main README, which share no word with the whole session.

**Primary: evidence complete @8k (430 questions).**

| Arm | Complete | Ledger tokens (mean) |
|---|---|---|
| A original | **90.9%** | 7,549 |
| B paraphrase | **49.5%** | 7,776 |
| C paraphrase + one retry with `queries` | **91.6%** | 15,598 (two ledgers) |

- A vs B: 189 questions were complete only with the original and 11 only with the paraphrase (exact McNemar p = 5 × 10⁻⁴³).
- B vs C: the retry recovered 181 questions and lost none (p = 7 × 10⁻⁵⁵). C cannot lose a question, because it keeps B's ledger.

**Secondary.**
- **Session entered @8k** (at least one answer turn printed): A 97.4%, B 76.0%, C 97.9%.
- **@16k:**
  - complete: A 94.9%, B 64.0%, C 97.9%
  - session entered: A 98.8%, B 86.0%, C 99.1%
- **Same tokens, spent differently.** B at 16k uses 14,666 tokens and completes 64.0%. C at 8k uses 15,598 tokens over two calls and completes 91.6%. A second search with other words recovers far more evidence than a single ledger twice as large.
- **Paraphrases that share no word with the evidence (156):** A 90.4%, B 34.6%, C 88.5%.
- **By type, complete @8k (A / B / C):**

  | Type | Questions | A | B | C |
  |---|---|---|---|---|
  | single-session-user | 60 | 96.7 | 55.0 | 95.0 |
  | multi-session | 99 | 82.8 | 33.3 | 83.8 |
  | single-session-preference | 30 | 86.7 | 43.3 | 96.7 |
  | temporal-reasoning | 123 | 87.8 | 49.6 | 90.2 |
  | knowledge-update | 66 | 98.5 | 53.0 | 97.0 |
  | single-session-assistant | 52 | 100.0 | 73.1 | 96.2 |

**Reading these numbers.**
- **The gap is large when nothing compensates for it.** When the question's words are swapped for synonyms, about 4 in 10 questions lose their evidence from the 8k ledger. This is an upper bound for the hook's first search, because the writer saw the evidence and removed the shared words on purpose. LongMemEval's own questions share 4 or more words with the evidence in 229 of these 430 cases.
- **One retry closes it on this set, but the set is easy to reverse.** The retry model never saw the evidence. It still often wrote the original words back: "paddle-like gear I use on the court" became "tennis racquet", and "pet rescue's charity banquet" became "animal shelter fundraiser". Harder gaps are not tested here. One example is a category whose member the user named only by brand. Another is a word the agent cannot guess from the question.
- **The retry happened in this test, not in real use.** The test always runs the retry. A real agent must notice that the first ledger lacks the answer and then call `context_recall`. How often it does that is not measured here; that is the "synonym retry rate" item, which needs telemetry from real use.
- **Nothing here measures answer accuracy.** Every number is about what reaches the ledger before any reader model.

## Exploratory, added after the run: send the word sets with the first search

This arm was not pre-registered. It was added after the results above, to answer one question: does the agent need a second round trip at all, or can it send its `queries` with the first search? Arm **D** is the second call of C on its own: the paraphrase plus the same agent-written `queries` in one `context_recall`, one ledger, same budget. It needs no new LLM calls, because C already made that call.

| Arm | Complete @8k | Entered @8k | Complete @16k | Ledger tokens @8k (mean) |
|---|---|---|---|---|
| A original | 90.9% | 97.4% | 94.9% | 7,549 |
| B paraphrase | 49.5% | 76.0% | 64.0% | 7,776 |
| C paraphrase, then retry | 91.6% | 97.9% | 97.9% | 15,598 (two ledgers) |
| D paraphrase + `queries` in one call | **90.2%** | **97.4%** | **97.2%** | **7,822** |

- C vs D @8k: 6 questions were complete only in C, none only in D (exact McNemar p = 0.03). D gives up 1.4 points and saves half the tokens and one round trip.
- A vs D @8k: 25/22 (p = 0.77). With its word sets, the paraphrase does as well as the original wording.
- Paraphrases that share no word with the evidence (156): D 87.8% (C 88.5%).
- The same caveats apply, and the retry model's habit of guessing the original words back helps D as much as C. Whether a real agent writes useful `queries` on its first call, before it has seen a miss, is not measured.
