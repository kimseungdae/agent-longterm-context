# A more precise gate: criteria (registered 2026-12-22, before the hook measurement)

The change after [gate-keep-latest](../gate-keep-latest/README.md) got evidence back but did not raise precision: about
four of five attached sessions were still not evidence. This change filters sessions by comparing them with the strongest one
(rules in the header comment of `src/recall-gate.mjs`; `bin/alc.mjs` is unchanged). The two missed criteria of
gate-keep-latest stay as recorded there.

## Data

- **Selection:** LongMemEval-S and LoCoMo. All rules and thresholds were chosen on them with an offline simulation of the
  stored units (several thousand grid points). The shipped code gives the same verdicts as the simulation on all 2,478
  questions, so criteria 1-4 are expected to pass; they check the shipped hook, not unseen questions.
- **Confirmation, measured once after this commit:** BEAM (Hugging Face `Mohammadta/BEAM`, CC BY-SA 4.0, splits 100K, 500K, 1M)
  and the 430 reworded LongMemEval-S questions (`paraphrase-s.jsonl`). Nothing of the gate was run on either before this commit;
  only the structure of the BEAM files was read. If a confirmation criterion fails, the rule is not changed; the failure is reported.

**BEAM setup.** One bank per conversation. A session is one dated batch of the chat (all messages up to the next `time_anchor`;
3-10 per conversation, about 60-300 messages each). Messages get the batch date plus one second each; the question is asked one day
after the last batch. Evidence is `source_chat_ids`; for `knowledge_update` the current value is `updated_info`. The four 1M
conversations whose message ids repeat are left out. Questions without evidence ids count only for length. A second view with
smaller sessions (`--unit topic`: one plan topic inside a batch) is reported and is not a criterion, because the batches are much
longer than real sessions.

## Measures

- *Session precision*: evidence sessions attached / sessions attached, over questions whose evidence is in one place: LoCoMo, one
  evidence turn (counted when that turn is printed); LongMemEval-S and reworded, the `single-session-*` types; BEAM, all
  evidence in one session. An evidence session counts when one of its evidence turns is printed. Other questions are reported apart.
- *Character precision*: characters of printed evidence lines / characters attached.
- *Every evidence turn*: questions with every evidence turn printed. *Latest value*: `knowledge-update` questions whose newest
  evidence turns are all printed.

## Free criteria

Arms: gate off, current gate (`origin/main` 9d807cc), changed gate (this branch).

| # | data | pass when |
|---|---|---|
| 1 | LoCoMo session precision | ≥ current gate + 3.0 points |
| 2 | LoCoMo 1-4, every evidence turn | at most 1 question lost against gate off |
| 3 | LongMemEval-S, every evidence turn | ≥ gate off (381) |
| 4 | characters saved, LoCoMo and LongMemEval-S together | ≥ 100% of the current gate |
| 5 | BEAM (batches) and reworded questions, each | questions with every evidence turn, printed evidence turns in total, and questions with the latest value: none below the current gate; session precision above the current gate |
| 6 | gate-off output | byte-identical to `origin/main` (LongMemEval-S, LoCoMo); resume and gate drop tests pass |

## Real Korean prompts (reported, no threshold)

60 user prompts drawn with a fixed seed from a copy of a private work bank, first and later prompts of sessions mixed, each
seeing only memory from before it (`until`), three arms. Every unit of the gate-off output is judged relevant or not before any
gate's verdict is looked at. Only totals are published. The judge is the author of the rule.

## Paid stage (only if criteria 1-6 pass)

LoCoMo 1-4 questions whose output differs between the current and the changed gate, at most 400 drawn with seed 1; gate off,
current gate and changed gate, two runs each in the same period; Haiku 5.5 answers, Sonnet 5.5 judges, `claude -p` with the
subscription login. Exact McNemar per run pair.

| measure | pass when |
|---|---|
| accuracy, mean of two runs | changed gate not more than 1.0 point below the current gate, and not more than 1.0 point below gate off |
| any run pair | changed gate not significantly worse (p < 0.05) than either |
| input tokens | ≤ current gate |
