---
name: review
description: Get an independent review of meaningful work and act on its findings without bloating the work. Use before calling multi-file edits, non-trivial logic, refactors or risky changes (SQL or escaping, auth, money, data migrations, concurrency) done; when the user asks for a review; when briefing a reviewer subagent; and whenever deciding what to do with review findings on code, documents, reports, courses or audits.
---

# Review

The global rules "Check your own work, then get it reviewed" and "Integrate changes, never bolt them on" point here. "I" and "me" mean the
owner.

## Code review workflow (subagent + todos)

Use for **meaningful** work: multi-file edits, non-trivial logic, refactors, or
changes where consistency across handlers or steps matters. Skip it for small,
low-risk changes (single-file helper scripts and notebook snippets, small obvious
functions, typo, comment or formatting fixes, config tweaks): a self-check and a
linter suffice. Still review when I ask, or when a small change touches risky areas
(SQL/escaping, auth, money, data migrations, concurrency).

1. **An independent, read-only reviewer.** Its model follows "Subagent model
   choice". Never
   replace it with a quick self-review. Give it the relevant paths, what changed or
   the goal, and the constraints (API contracts, matching another handler).
2. **What it must report**, in sections, with file or symbol references:

| Area | What to look for |
|---|---|
| **Bugs** | Wrong branches, null/empty handling, off-by-one, race or ordering assumptions, bad defaults |
| **Logical flow** | Preconditions/postconditions, early returns, loops (e.g. "last iteration wins"), dead or unreachable paths |
| **Consistency** | Same concepts handled the same way across handlers, steps, or branches; naming and data shapes vs neighbors |
| **Edge cases** | Empty lists vs `None`, missing IDs, partial batches, DB vs request fields |
| **Tests** | Missing or misleading coverage for the above |
| **Subtraction and coherence** | What can be removed, merged, or moved out of the core; bolted-on additions (always required; see the next section) |

3. **Then triage and todos.** Triage every finding as below; only accepted findings
   become todos (the tool's todo or task list), one concrete, verifiable fix each, optionally with a one-line hint
   (which file or function). Implement them; re-run review only when I ask or the
   risk is high.

## Reviews must not bloat the work

A review finding is not automatically a to-do. Adding something to satisfy every
reviewer makes work grow until it is cluttered, and worse, incoherent: a missed
concept lands beside the flow (a separate box, a stray paragraph, an extra helper),
the reviewer is satisfied, and the work no longer reads or runs as one piece. This
applies to every review: code, documents, reports, courses, and audits.

1. **Integrate, don't bolt on.** Before any accepted fix: put it **where it is first
   needed**; explain it **in the terms already there** (the running example, the
   existing code structure and names), rewriting neighbouring sentences or code so
   the join does not show (changing a sentence usually beats adding a box); and
   **re-read the whole section**, not just the diff. Deletion test: if the addition
   could be removed without any other sentence noticing, and the core needs it, it
   is bolted on. Never let the core depend on optional material (a hidden
   prerequisite).
2. **Triage every finding** into exactly one outcome: **fix in place** (correct or
   replace what exists); **move to optional depth** (appendix, collapsed box, side
   quest, follow-up ticket; never for something the main line relies on); or
   **decline** with a one-line reason, recorded in the project so later reviews do
   not raise it again.
3. **A growth tripwire per fix round, not a hard cap** (fix rounds only, not
   building what the task asked for). Documents and courses: measure the core path
   before and after; growth over about 10% needs a one-line justification in the
   review report or moves to optional depth; ask me only if it is still over. Code:
   no features, options, switches, or abstractions beyond the task; no line budget
   (tests, correctness and security fixes, and my requests are exempt). Never meet
   the tripwire by making text denser or cutting something useful.
4. **Every review says what to remove** (a "removed, merged, or moved out of the
   core" section) and checks coherence: hidden prerequisites, detached additions,
   the same idea said twice.
5. **Stop rule.** After two review rounds on the same work, accept only correctness
   and security findings unless I ask for more.
