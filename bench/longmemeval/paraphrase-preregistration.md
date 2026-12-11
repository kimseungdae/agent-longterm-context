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

## Follow-up pre-registration (2026-12-11, before the run)

The question: should keyword sets become a default, and if so, where? Three candidate rules were proposed after the results above. Each was first checked against data already in hand. A new run is planned only where that data cannot decide.

### Decided without a new run

1. **A mandatory retry after every search: rejected.** Arm D above reaches 90.2% in one ledger. The retry (C) reaches 91.6% with two ledgers, at twice the tokens and one more round trip.
2. **A hook notice when the match looks weak: rejected.** `recall()` already returns a relevance signal: `signal.coverage`, the share of the question's rare-word weight that the best top passage covers. The check is [paraphrase-signal.mjs](paraphrase-signal.mjs). It reruns the A and B searches of all 430 questions and asks how well the signal separates searches whose 8k ledger missed evidence. The AUC is the chance that a missed search has a lower signal than a complete one. 0.5 means no separation.

   | Searches | Misses | AUC coverage | AUC bestWeight |
   |---|---|---|---|
   | A and B together (860) | 256 | 0.719 | 0.730 |
   | A only (430) | 39 | 0.654 | 0.761 |
   | B only (430) | 217 | **0.483** | 0.664 |

   The signal mostly detects that the wording differs; it does not detect the miss. Within the paraphrases it is no better than chance. On the pooled set, a notice at coverage < 0.4 would fire on 36% of searches and be right 49% of the time. That is too noisy to be worth adding.

   A consequence for what follows: no runtime signal can tell the agent *when* to add keyword sets. So the keyword-set rule must be unconditional ("always") or not exist at all. That turns the next question into a cost question.

### Needs a run

**E1: first-call keyword sets on the original wording.** D used keyword sets that were written after the model was told a first search had failed, and only for paraphrases. Two things are unknown:
- whether sets written before any miss work as well;
- whether adding sets to a question whose own words already match costs evidence. The sets share the ledger's budget, and D lost 6 questions to C this way.

Only a model can write the sets. [first-queries.mjs](first-queries.mjs) asks `claude-haiku-5-5` for 2–3 sets with `FIRST_PROMPT`. The model sees one question and is told it is about to search. It is not told that any search failed. This is done separately for the original question and for the paraphrase, which makes 860 calls.

**E2: pseudo-relevance feedback in the hook, no model.** The hook cannot call a model. It can widen its own search with words from its first results. No data in hand can say whether that helps. On B, 114 of the 217 misses had already reached the answer session, so there is material to work with. But the first results may also come from the wrong session.

Rule, fixed before the run in [first-queries-retrieval.mjs](first-queries-retrieval.mjs):
- Take the 10 top passages.
- Keep words that occur in at least 2 of them and are not question words.
- Score each word by the number of passages it occurs in × log(rows/df).
- Send the top 4 words as one `queries` set in a second search, and score that search's ledger alone.

There is one setting and no tuning.

**Arms** (one ledger each, focus, limit 50, budgets 8k and 16k): `A`, `Aq` (A + its first-call sets), `Aprf`, `B`, `Bq`, `Bprf`. These run on the 430 questions kept above.

**Primary metric:** evidence complete @8k, with exact McNemar on the paired questions.

**Decision rules (fixed before the run):**
- **E1:** Recommend "send 2–3 keyword sets with every `context_recall`" in the tool description and server instructions if both hold:
  - `Aq` ≥ `A` − 1.0 point;
  - `Bq` ≥ `B` + 20 points.

  If only the second holds, recommend sets only when the agent searches again after a hook ledger that lacked the answer. If the second fails, recommend no change.
- **E2:** Make PRF a candidate for the hook if both hold:
  - `Bprf` ≥ `B` + 5 points;
  - `Aprf` ≥ `A` − 1.0 point.

  A candidate still needs a latency check on a real bank before any release, because PRF adds a second search. Otherwise PRF is rejected.

Also reported: entered @8k, both metrics @16k, mean ledger tokens, and `Bq` vs D (sets written before a miss vs after one).

**Dry run (3 questions).** The scripts were checked on 3 questions before this text was committed. That run used PRF words in at least 1 of the top passages. Single-passage rare words looked like a flaw, so the minimum was raised to 2 before the full run. In those 3 questions, the chosen words stayed the same. The top passages come from one or two sessions, so their words repeat. One B question lost evidence under PRF in the dry run.

## Follow-up results (2026-12-11)

The keyword sets were built for all 468 questions with no failures. They are scored on the 430 kept questions. Files: [results/first-queries-s.jsonl](results/first-queries-s.jsonl) has the sets, and [results/first-queries-s-retrieval.jsonl](results/first-queries-s-retrieval.jsonl) has per-question results.

**Primary: evidence complete @8k.**

| Arm | Complete | vs base (lost / won, exact McNemar) | Ledger tokens (mean) |
|---|---|---|---|
| A original | 90.9% | | 7,549 |
| Aq + first-call sets | **93.7%** | +2.8 pt (8 / 20, p = 0.036) | 7,803 |
| Aprf | 89.1% | −1.9 pt (14 / 6, p = 0.12) | 7,748 |
| B paraphrase | 49.5% | | 7,776 |
| Bq + first-call sets | **87.7%** | +38.1 pt (5 / 169, p = 1 × 10⁻⁴³) | 7,823 |
| Bprf | 53.3% | +3.7 pt (27 / 43, p = 0.07) | 7,816 |

**Decisions, by the rules fixed above:**
- **E1 passes both conditions.** `Aq` − `A` = +2.8 points, above the −1.0 floor. `Bq` − `B` = +38.1 points, above the +20 bar. So the recommendation is to **send 2–3 keyword sets with every `context_recall`**. On the original wording the sets did not cost evidence; they added some.
- **E2 fails both conditions.** `Bprf` − `B` = +3.7 points, below the +5 bar. `Aprf` − `A` = −1.9 points, below the −1.0 floor. **PRF is rejected** for the hook. Answer sessions entered @8k fell on B (76.0% → 71.4%, 36 lost vs 16 won, p = 0.008). When the first search starts in the wrong session, PRF widens the search in that wrong direction.

**Secondary.**
- **@16k complete:** A 94.9% → Aq 98.4%; B 64.0% → Bq 96.5%; Aprf 95.6%; Bprf 68.6%.
- **Entered @8k:** A 97.4% → Aq 99.3% (0 lost, 8 won); B 76.0% → Bq 97.2%.
- **Paraphrases that share no word with the evidence (156), complete @8k:** B 34.6% → Bq 88.5%; A 90.4% → Aq 95.5%; Bprf 41.7%.
- **Sets written before a miss vs after one** (`Bq` vs D, one ledger each): 87.7% vs 90.2%. 8 questions were complete only in `Bq` and 19 only in D (p = 0.052). Sets written after being told that a search failed did slightly better. The difference is not significant at 0.05.
- **By type, complete @8k (A / Aq / B / Bq):**

  | Type | A | Aq | B | Bq |
  |---|---|---|---|---|
  | single-session-user | 96.7 | 98.3 | 55.0 | 93.3 |
  | multi-session | 82.8 | 88.9 | 33.3 | 77.8 |
  | single-session-preference | 86.7 | 96.7 | 43.3 | 96.7 |
  | temporal-reasoning | 87.8 | 89.4 | 49.6 | 85.4 |
  | knowledge-update | 98.5 | 98.5 | 53.0 | 92.4 |
  | single-session-assistant | 100.0 | 100.0 | 73.1 | 94.2 |

**Limits.**
- The sets were written by `claude-haiku-5-5` from a bare prompt. A real agent writes them from a tool description, mid-task, with other context. Whether it follows such a description on every call is a separate measurement: the retry-rate item in the roadmap becomes a "sets-sent rate".
- The same caveat as before applies: the paraphrases are easy to reverse.
- Nothing here measures answer accuracy.
