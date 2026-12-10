# rohan-style kit

Unzip into a project's root folder, so you get `<project>/.claude/` (a hidden folder). If the project already has a
`.claude` folder, merge them. Commit it so everyone on the project gets it, then start a new Claude Code session.

- `/create <what>` pitches ideas, then builds
- `/rework <what>` reviews, pitches, then redesigns
- `/audit [target | security | all]` checks the newest edits against every rule

`.claude/rules/rohan-style.md` keeps ponytail, security and the no-collision rule on in every session.

The first time any AI agent runs here on a device, it prints the manual (`.claude/skills/rohan-style/MANUAL.md`).
`AGENTS.md`, `CLAUDE.md` and `GEMINI.md` make that happen: copy them along with `.claude/`.
