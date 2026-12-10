---
name: create
description: Create a new page, feature, function or tool the rohan-style way, proposing ideas and asking before building.
argument-hint: "what to make"
disable-model-invocation: true
---

# /create

Make: $ARGUMENTS (if empty, ask what to make).

1. Load the `rohan-style` skill and follow it. Read the project's own rules too (`CLAUDE.md`, `docs/DESIGN.md`).
2. Look before inventing: find what already exists that this can reuse, and check others' claims (Part A).
3. **Pitch** (rohan-style section 17) and wait for the answer. Edit nothing yet.
4. Claim, then build only what was agreed, the shortest way that works.
5. Run `/audit`'s checks, security included, on what you made and fix what you introduced.
6. Report what was built, what was left out, and what you could not check.
