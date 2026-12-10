# Always

Every session and helper agent, on every task in this project:

- Before changing any file, load the `rohan-style` skill. Check others' claims, work in your own worktree and branch,
  and leave a `claim:` commit (its Part A).
- Ponytail: reuse what exists, then stdlib, then platform, then installed packages; write the least code that works;
  no unrequested abstractions or dependencies; fix the root cause; leave one check behind for non-trivial logic.
- Spend few tokens: search before reading, read only what you need, keep answers short.
- Never cut security. Every route and server action checks who is calling and whether they may, validates input,
  and leaks no secrets. Follow `.claude/skills/rohan-style/security.md` when touching any of that.
