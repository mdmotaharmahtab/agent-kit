# Lessons

What went wrong in your past work, how it was fixed, and the rule that prevents it. The rules in
`GLOBAL_INSTRUCTIONS.md` say how to work; your lessons say what happened when you did not. Agents read the matching
file before work of that kind, and add an entry when they find a mistake.

This folder starts empty on purpose: the lessons are yours. Keep this README as it is. If your copy pulls from the
shared kit, an edit to a file the kit ships pauses its updates, while new files of your own do not. So your lessons
and their index live in new files next to this one.

## Your index: `lessons/index.md`

Create it with one row per lessons file, saying when to read it. For example:

| File | Read before |
|---|---|
| `database-migrations.md` | changing a schema or migrating data |
| `releases.md` | tagging a release or publishing a package |

Start a new file when no existing one fits, and add its row.

## How to add a lesson

Add it when the mistake is found, not at the end of the task. One entry per mistake, under the file whose
"read before" it fits. Each entry has a heading that names the mistake and four short parts:

- **Date and project.**
- **What happened**: the mistake and its consequence, concretely.
- **Fix**: what was done.
- **Rule**: one sentence an agent can follow next time.

Example:

```markdown
## A test that passes on an empty folder proves nothing

- **2026-01-15, report builder.**
- **What happened:** the test looked for *.htm files while the builder wrote *.html, so it checked no files and
  passed.
- **Fix:** the test now fails when it finds no files.
- **Rule:** a check must fail on empty input.
```

Never write secrets, usernames, user paths, or client or employer names here; describe them ("the laptop
username", "the employer's name"). Keep entries short; when the same mistake happens again, add a line to its entry
instead of a new one.
