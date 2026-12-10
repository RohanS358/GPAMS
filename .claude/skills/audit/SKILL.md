---
name: audit
description: Check the newest edits (or a named page) against every rohan-style rule and report what breaks them.
argument-hint: "[page, file or 'all'] - default: newest edits"
disable-model-invocation: true
---

# /audit

Target: $ARGUMENTS

1. Load the `rohan-style` skill. Read the project's own rules too; they win where they differ.
2. Scope. With no target, audit the newest edits: `git status --short`, `git diff HEAD`, new untracked files, and
   `git diff main...HEAD` when on a branch. Say what you took as the scope. Nothing changed? Ask what to audit.
3. Check the scope against all of it: ponytail (Part B: needless code, duplicates, new dependencies), claims (Part A:
   edits outside what was claimed), **security** (`security.md`, always), and for UI `design.md` and `quality.md`.
   `/audit security` or `/audit all` covers every route and API in the project, not just new edits.
4. For anything people see, follow `quality.md` section 16 on the real running page, including `audit.js` from the rohan-style
   folder. If you can't run it, say so; reading code is not looking at the page.
5. Report as section 16 says (security findings as `security.md` says). Separate what the newest edits broke from what was already broken.
6. Audit changes nothing. End by asking which findings to fix, then add up to two **ideas** (rohan-style section 17) that would
   make it better, marked as ideas, not faults.
