---
name: check-docs-and-tests
description: "Check documentation, comments, prompts, and tests for accuracy and effective regression coverage. Use only when explicitly invoked as $check-docs-and-tests."
---

# Check Docs and Tests

Make minimal fixes to confirmed problems unless the user asks for review only. Report defects in implementation and engineering configuration without changing them. Skip general cleanup and deduplication unless needed for accuracy or test effectiveness.

## Scope

Honor explicit paths and comparisons. Otherwise, use `git status --short --untracked-files=all` at the repository root. Default to uncommitted changes if present, or the whole project when clean or outside Git. Stop and explain if a requested diff is empty or unavailable.

For uncommitted work, inspect `git diff --cached`, `git diff`, and untracked files separately, including before the first commit. In this mode, edit only changed hunks and new files. Preserve user changes and staging.

Trace affected docs and tests back to their entry points, even outside the diff. Report gaps that need out-of-scope edits without applying a partial fix. For a full review, cover all maintained docs and tests. Inspect generated outputs only when the delivered result matters.

## Accuracy

- Verify paths, links, examples, options, defaults, prerequisites, and commands against reachable code and current configuration. Check whether omissions or contradictory instructions could lead readers to the wrong result. Avoid running examples that publish, delete, or migrate real data.
- Check prompts for clear goals, triggers, inputs, outputs, tool availability, permissions, and conflicting rules. Keep exceptions that affect decisions.
- Distinguish actual behavior from the intended contract. When docs and implementation disagree, show both locations, recommend a resolution, and obtain confirmation before choosing between them. Reuse prior decisions and continue independent checks.

## Test effectiveness

- Identify which regression each test would catch. Derive expected results from requirements or trusted examples. Check interactions when the interaction itself is contractual.
- Verify isolation, time and scheduling control, external dependencies, and cleanup after failure or cancellation. Prefer controllable test doubles and synchronization over fixed sleeps.
- Prioritize concrete gaps in core behavior, data safety, recovery, or concurrency. Adapt existing cases and fixtures before adding a test. Avoid speculative matrices and coverage targets. Never weaken assertions, widen tolerances, skip cases, or retry until green to conceal failures.

## Verification and findings

Run affected cases and demonstrate failure before the fix and success afterward when feasible. Recheck edited links and examples. For prompt changes, try a representative request, an exception, and an unrelated request where feasible. Check the resulting actions and artifacts.

Compare final changes with the starting state, including new files. In Git, check both `git diff --check` and `git diff --cached --check` and inspect untracked files separately for whitespace errors.

Report scope, comparison base, fixes, checks, and gaps. Order remaining findings by impact with locations, trigger, consequence, and supporting evidence. Distinguish confirmed regressions, pre-existing issues, and uncertainty.

Read [review-principles.md](references/review-principles.md) only when explaining or changing the review policy.
