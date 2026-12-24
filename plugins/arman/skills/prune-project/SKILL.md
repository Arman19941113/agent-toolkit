---
name: prune-project
description: "Remove dead code, unnecessary abstractions, and duplication in source, documentation, and tests without changing behavior. Use only when explicitly invoked as $prune-project."
---

# Prune Project

Remove work that adds maintenance cost without protecting a distinct requirement. Preserve behavior, public contracts, essential information, and regression coverage. When asked for review only, report candidates without editing.

## Scope

Honor explicit paths and comparisons. Otherwise, use `git status --short --untracked-files=all` at the repository root. Default to uncommitted changes if present, or the whole project when clean or outside Git. Stop and explain if a requested diff is empty or unavailable.

For uncommitted work, inspect `git diff --cached`, `git diff`, and untracked files separately, including before the first commit. In this mode, edit only changed hunks and new files. Preserve user changes and staging.

Trace callers beyond scope. If a removal needs out-of-scope changes, recommend it without partial edits. Skip generated files, caches, and vendored code. Flag defects and coverage gaps separately. Leave module ownership and naming changes to a refactor.

## Decide what to remove

Identify the original purpose, consumers, and strongest reason to keep each candidate. Require a concrete benefit beyond fewer lines. Skip incidental renaming, stylistic rewrites, and speculative performance changes.

- **Abstractions.** A short wrapper can isolate dependencies, convert data, or enforce a boundary. Remove it only when the same responsibility remains clear without adding coupling.
- **Duplication.** Consolidate repeated code only when all copies implement the same rule and should evolve together. Check all paths before dropping workarounds or repeated guards. State can change during callbacks, suspension, or cancellation.
- **Dead code.** Trace exports, registration, configuration, implicit consumers, and initialization effects. Preserve observable order, errors, cleanup, and compatibility.
- **Docs and comments.** Cut repetition, filler, and obsolete steps. Link to the authoritative source and preserve prerequisites, rationale, exceptions, warnings, distinct examples, decision rules, and link targets.
- **Tests.** Simplify fixtures and mocks without losing isolation or implicit setup. Merge or delete cases only if the remaining assertions catch the same failures under the same conditions. Preserve distinct boundaries, recovery paths, and contractual interactions.

## Verify removals

Check source edits against the original tests before modifying related cases or fixtures. If that check is blocked, leave those tests intact. After test edits, run the affected suites again. Compare scenarios, inputs, and assertions, investigate unexpected skips or changes in case count, and never weaken expectations to accommodate cleanup.

Recheck callers, docs, examples, and links against the combined changes. For broad or risky removals, seek independent read-only review when available and permitted. In Git, run `git diff --check` and `git diff --cached --check`.

Summarize the scope, removals and benefits, significant decisions to keep existing code, verification, and gaps. Explain how removed responsibilities remain covered, especially for shared helpers and APIs.
