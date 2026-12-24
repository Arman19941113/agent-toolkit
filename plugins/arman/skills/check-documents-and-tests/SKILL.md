---
name: check-documents-and-tests
description: "Review and minimally fix repository documentation and tests. Use only when explicitly invoked as $check-documents-and-tests."
---

# Check Documents and Tests

Review documentation, comments, prompts, and tests; make minimal fixes to confirmed issues unless the user requests review only. Follow applicable repository instructions. Implementation code and engineering configuration are context: report defects there without modifying them.

## Scope and Diffs

Use the user's requested scope. Otherwise, review areas affected by uncommitted changes; when clean, review all documentation and tests. For commit or branch comparisons, establish the base without guessing or switching branches. Outside Git, review files and note that no diff is available.

In Git repositories, finish step 1 and determine scope before deciding whether steps 2 and 3 are needed:

1. Run `git status --short --untracked-files=all` to list all uncommitted file statuses.
2. If tracked changes are relevant, run `git diff HEAD` without path filters to capture all staged and unstaged changes together. Read small diffs directly. If the output may be truncated, capture the full diff once in a temporary file and return only its path and file boundaries. Read the same snapshot by file or hunk, then delete the temporary file when finished.
3. Run `git diff --no-index -- /dev/null <untracked-file>` separately for each in-scope `??` file from step 1. Quote the actual path; exit code `1` means differences were found.

- For full reviews, map documentation, tests, and execution entry points before inspecting critical workflows.
- Skip vendored code, caches, and generated outputs unless their source or delivery contract matters; edit sources rather than derived files.

## Evidence

- Use implementation as the primary factual source for current behavior; use requirements and public contracts to assess intended behavior.
- When documentation and implementation conflict, show both claims with file locations, recommend a repair with reasons, and obtain user confirmation before resolving the conflict. Reuse an already confirmed resolution; continue independent work while awaiting a decision.
- Check suspected issues against reachable paths, preconditions, safeguards, and legitimate exceptions. Confirm findings with code, a reproduction, or check results. Keep ambiguous interpretations unverified and distinguish newly introduced from pre-existing issues.

## Documentation, Comments, and Prompts

- Check paths, links, examples, options, defaults, environment and version requirements, and operational instructions against the intended contract and actual behavior.
- Inspect example commands for side effects; do not publish, delete, or migrate real data to validate documentation.
- Review each sentence against the reader's task. Fill material gaps that affect correct use, understanding of key design decisions, or maintenance. Remove stale content, duplication, filler, and unnecessary wording while preserving essential facts, constraints, rationale, and exceptions. Keep one authoritative source per rule; comments should explain intent or constraints.
- For prompts, check objectives, triggers, inputs and outputs, tool capabilities, permissions, and conflicting instructions. Keep rules that change decisions, with clear scope and legitimate exceptions.

## Tests

- Reuse existing tests, fixtures, and runners. Prioritize core contracts, data safety, failure recovery, and concurrency risks over coverage counts.
- Assertions should catch behavioral regressions, with expectations from requirements or trusted examples rather than the implementation under test. Retain interaction checks when the interaction is contractual.
- Check isolation, time and scheduling control, external dependencies, and cleanup on failure or cancellation. Prefer controllable test doubles and synchronization to fixed sleeps.
- Identify duplicate, redundant, or low-value tests, fixtures, and helpers by their independent contract protection and maintenance cost. Simplify, merge, or remove them only after confirming that required behavior, failure, and recovery coverage remains; check consumers, including implicit use, before deletion.
- Add cases only for specific unprotected risks, first reusing or adapting existing cases. A constructible scenario alone does not justify a new test or a larger parameter matrix. Judge rare scenarios by failure consequences, not frequency alone.
- Never conceal failures by weakening assertions, widening tolerances, skipping cases, or rerunning until green.

## Fixes and Verification

- Preserve unrelated changes. Stage, commit, push, or perform destructive Git operations only with explicit authorization for that operation.
- Use existing validation commands and project package-manager and cache conventions. For test changes, run affected cases and, when feasible, demonstrate failure before the fix and success afterward.
- For prose edits, check factual consistency, links, and examples. For behavioral prompt changes, define observable success criteria and exercise representative requests, legitimate exceptions, and unrelated cases when feasible. Check resulting actions and artifacts, and report evaluation limits.
- Start with the narrowest checks; expand only for failures, workflow impact, project requirements, or unresolved risks.
- Recheck final changes with the discovery sequence above, including untracked files. In Git repositories, run `git diff --check` and `git diff --cached --check`, check untracked-file whitespace separately, and verify that staged content changed only as explicitly authorized.
- Clean up only resources created for this review.

## Delivery

Report concisely in the user's language:

- Scope, comparison base, actual coverage, and gaps.
- Changes made, or a statement that no files were changed.
- Remaining findings ordered by impact, with location, trigger, impact, evidence, and violated contract. Separate confirmed defects, unverified risks, and optional suggestions; state when no defects are confirmed.
- Commands run and results, skipped checks or environment limits, remaining temporary resources, and index status.

## Sources

Read [review-principles.md](references/review-principles.md) only when explaining or changing the review policy.
