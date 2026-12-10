---
name: rework
description: Redesign or rework an existing page, component or piece of code the rohan-style way, asking before changing direction.
argument-hint: "what to rework"
disable-model-invocation: true
---

# /rework

Rework: $ARGUMENTS (if empty, ask what to rework).

1. Load the `rohan-style` skill and follow it, plus the project's own rules.
2. Look at the real thing first: open the page at phone and desktop widths, read its code and every caller.
3. Say in a few lines **what works and stays**, and **what is wrong**, with evidence.
4. **Pitch** (rohan-style section 17) and wait for the answer. Edit nothing yet.
5. Claim, then change it. Keep behaviour, data, links and shortcuts working unless removing one was agreed.
   Prefer deleting and restyling over rewriting.
6. Run `/audit`'s checks, security included,, compare before and after, and report what changed and what you could not check.
