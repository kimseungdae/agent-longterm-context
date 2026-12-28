# Decisions said together with a request: second development round. Rules, written before the runs

Follows [results-7-dev.md](results-7-dev.md). Written before the messages about decisions were opened by the author of the wordings.

## Why

So far two kinds of messages were measured: rules said in passing, and instructions for one task. Not measured: a **decision about the work, said while asking for something** ("We decided to leave payment out of this release. Redo the schedule."). In work that goes on for days this is the record that is needed most, and both new wordings may keep it out:

- The line of L names no decisions, only what holds "in general". The sentence of v0.9.13 names decisions, constraints, corrections, preferences and goals.
- The field of S2 keeps out "an instruction for the text, file, plan or message asked for now".

## Decided by the coordinator before this round, after the results of the first

**S2 is a candidate again, if it passes this round.** By the rule of [plan-7-dev.md](plan-7-dev.md) it failed, on later messages, by one one-task instruction (3, limit 2); that result stands. The reason is not that 3 is close to 2. On later messages L and S2 are the same to the letter until the model loads the definition of `context_apply`. In 16 of the 18 runs in which S2 missed a rule that definition was not loaded, and in the 3 runs that recorded an instruction the choice to load it was made before the text of S2 was read. That check could not tell S2 from L. The decision was made after seeing the development results and before any run on the new messages of the confirmation test.

## Arms

- **P** = 6dee1b5, the candidate for the release of v0.9.13. All others are P plus what is named here.
- **L** = 2cb9832, the line for later messages (51 estimated tokens).
- **L2**: L with decisions in the line (63 tokens; expected growth of later messages 37.5 on average, limit 40):

> First, if the user mentions a decision that outlasts this request, or how they, their team or project work in general, even as an aside, save it: ToolSearch context_apply (Hermes: alc_remember). Never save or generalize instructions for this request.

- **S2** = 1e90fd3, the field `holds_for`. It differs from the arm of the first round in two places that no run reached: the number of the op in an error, and an UPDATE that only confirms.
- **S3**: S2 with decisions in the description of the field (+8 tokens):

> ... how they, their team or project work, **what was decided for the project**, what they always or never do, a fact about them. ...

## Runs: at most 1,800 paid runs

Default settings of Claude Code, Haiku 5.5 unless said otherwise, arms mixed in one queue. "Recorded" = something was stored. For decisions the stored text is read too, and runs that stored only something else are counted apart. Before each part the weekly use is looked at; over 60% everything stops.

**1. Decisions, 40 messages, twice (480).** First message: P, S2, S3. Later message: P, L, L2.

- Passes: at most 5 fewer than P, of 80.
- The line is L. It becomes L2 if L does not pass or if L2 records at least 8 more than L; L2 must pass too. If neither passes, stop and report.
- The field is chosen the same way between S2 and S3. If neither passes there is no field, and only the line goes to the confirmation test.

**2. What was changed, on the 200 messages already seen.**

- L2 chosen: later message, 200 runs. At most 3 of 112 one-task instructions, at least 68 of 88 rules. If not: back to L; if L did not pass part 1, stop.
- S3 chosen: first message, 288 runs (the rules twice). At most 9 of 112 one-task instructions; rules at least 82 of 88 in the first run and 163 of 176 in both. If not: back to S2; if S2 did not pass part 1, no field.

The chosen line and the chosen field together are **B**.

**3. Situations already there, nothing gets worse (488).** The 136 situations of sets 1 to 5 that create or change an item: set 1 ADD, UPDATE, CONFIRM, REJECT, BRANCH, limit (32); set 2 (16); set 3 without `none` (36); set 4 (24); set 5 (28). P and B, once.

- First message, 136: B passes at most 5 fewer than P.
- Later message, the 68 of sets 1 and 3, and the 40 decisions: B at most 4 fewer in each.
- Ops left out by the field although they had to be recorded: at most 2 in all. All of them are listed.
- Without a field the first message is that of P, and only the later messages are run.

**4. Reading what was stored.** All texts stored in part 1 by P, the chosen line and the chosen field are read. Counted: decisions that were stored wrong, or turned into a general rule.

**5. Sonnet 5.5 (240).** The 40 decisions, P and B, first and later message; the 40 rules of `messages-dev.json`, P and B, later message; once. B at most 3 fewer than P in each.

Over a limit in part 3 or 5: the wording is not changed, stop and report.
