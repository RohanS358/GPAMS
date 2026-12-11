# Agent instructions

## First run on this device: show the manual

Do this before anything else, including answering the first message, however small it is.

1. Look for `.rohan-style-seen` in the root of the main checkout (the first path listed by `git worktree list`).
2. If it is missing, print all of `.claude/skills/rohan-style/MANUAL.md` in your reply, word for word (not a summary,
   not a link). Then create that empty file, and carry on with what was asked.
3. If it exists, say nothing about it.

Never commit `.rohan-style-seen`.

## The boards run the project

`PRODUCT_BACKLOG.md` (what and why) and `SPRINT.md` (who and when) decide what gets built. People may edit them at any
time, so reread both at the start of every task.

- **Before building:** find the item. If the person did not name one, take the top of "To do". If what they ask is not
  there, add it to both files first (next free `B-` number), then build. This covers every feature, fix and change.
- **Starting:** put an owner on the sprint row and move it to "In progress". Leave other people's rows alone.
- **Finishing:** only when "done when" is met and checked. Move the row to "Done" with the date and set the backlog
  status to `Done`. Unfinished or stuck: say so on the board.
- **Same commit:** board updates go in the same commit as the work.
- **Shared files:** the two boards are never covered by a `claim:`. Edit only your item's rows; in a merge conflict,
  keep both sides.
- Never break the product rules at the top of the backlog. Changing scope or priority is the person's call.

## Every task

- Follow `.claude/rules/rohan-style.md` and `.claude/skills/rohan-style/SKILL.md`.
- `create`, `rework` and `audit` (with or without `/`): follow `.claude/skills/<name>/SKILL.md`.
- "rohan manual": print `MANUAL.md` again.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
