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

## Results

(to be added after the run)
