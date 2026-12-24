---
name: prune-project
description: "Remove overengineering, duplication, dead code, and verbosity from project documentation, source code, and tests while preserving behavior. Use only when explicitly invoked as $prune-project."
---

# Prune Project

Preserve intended behavior, public contracts, essential information, and regression protection. Make focused edits unless the user requests review only. A successful pass may leave everything unchanged.

## Scope

Follow repository instructions and the user's path and content limits. Skip generated output, caches, and vendored code. In Git, start at the repository root with `git status --short --untracked-files=all`. Use the initial working tree as the baseline. Preserve unrelated changes and the index. Never stage, commit, push, or discard changes without explicit authorization.

Unless the user specifies otherwise, target uncommitted changes when present and the whole repository when clean. Apply all scope restrictions together.

- **Uncommitted changes.** If the user explicitly requests this scope and the tree is clean, stop. Inspect `git diff HEAD` when HEAD exists. Check `git diff --cached` and `git diff` separately before the first commit or when staged and unstaged edits overlap. Read untracked files separately. Trace consumers anywhere, but edit only in-scope changed hunks and new files. Suggest necessary changes outside them separately.
- **Whole repository.** Record the starting commit if available. Inventory maintained source, tests, and docs, including untracked files, within scope.
- **Outside Git.** Use the requested files or tree. Report any missing required diff without expanding scope.

## Decision principles

Check the original purpose, relevant history, and callers. Identify a concrete maintenance burden the change removes and the strongest reason to keep the current design. Weigh the benefit across callers and implementation against added coupling, lost capabilities, regression risk, review effort, and verification cost.

- Safe removal and fewer lines alone do not justify a change. Prefer the smallest cohesive improvement. Keep the existing solution when evidence is weak or alternatives are similarly reasonable.
- Skip style-only rewrites and incidental renaming. Require relevant measurements, a demonstrated bottleneck, or a clear algorithmic improvement for performance-driven edits. Avoid adding indirection or lifetime dependencies for presumed speed.
- Stop when only marginal changes remain.

## What to prune

- **Abstractions.** Short wrappers, few callers, or identical usage alone do not establish redundancy. Preserve meaningful boundaries for conversion, encapsulation, and dependency isolation. When removing a layer, keep its responsibility clear without increasing coupling. Change internal signatures, visibility, or package boundaries only when essential to the simplification.
- **Duplication and obsolete workarounds.** Share logic only when it represents the same rule and should change together. Verify that a replacement covers the original requirement on every affected path. For guards, consider what can change between checks through cancellation, suspension, or callbacks.
- **Dead code.** Trace exports, external callers, registration, configuration, conventions, and initialization effects beyond text search. Preserve observable order, errors, cleanup, and compatibility.
- **Docs and comments.** Remove filler, obsolete instructions, and repetition. Link to the authoritative source. Retain prerequisites, rationale, exceptions, warnings, distinct examples, decision rules, and link targets.
- **Tests.** Simplify fixtures and mocks while preserving isolation and implicit setup. Merge or remove cases only when the remaining assertions catch the same failures under the same conditions. Keep distinct boundaries, recovery paths, and contractual interactions. Never weaken assertions or adjust expectations to accommodate a refactor.

## Execution strategy

Handle small, cohesive tasks directly. For larger work, map entry points, shared contracts, dependencies, and checks. Split independently verifiable workflows when useful. Track decisions, evidence, and remaining checks across batches. On resumption, reconcile these notes with current files and instructions.

Use parallel read-only subagents when permitted and independent coverage justifies the cost. Assign distinct workflows against the same baseline. Reconcile findings before editing, including reasons to keep code and dependencies across batches. Coordinate any delegated edits to avoid overlapping files or dependencies.

Start with low-risk changes. Verify each batch before dependent work. If blocked, continue independent work and retry with new evidence or a changed approach.

## Verification

Start with focused checks and reuse valid results. Expand testing or start costly infrastructure only to cover a distinct risk, affected consumer, or unresolved uncertainty. Check shared helpers against their consumers and edited prose against the implementation, examples, and links.

Verify source edits against the original tests before changing those tests or fixtures. If blocked, leave the affected tests intact and report the gap. After test edits, rerun affected suites. Compare scenarios, inputs, and assertions for merged cases. Confirm intended cases ran, including parameterized cases, and investigate unexpected count or skip changes.

Review the combined result and untracked files against the baseline for missed callers, lost safeguards, and cross-module effects. For broad or high-risk removals, ask an uninvolved subagent for a read-only review when available and permitted. Fix regressions and rerun affected checks. In Git, run `git diff --check` and `git diff --cached --check`.

## Reporting

Briefly report scope, starting commit for whole-repository work, changes and benefits, significant decisions to retain code, checks run or skipped, and remaining gaps. Distinguish pre-existing issues from your changes. Separate production code, tests, and docs when reporting statistics.

Explain non-obvious trade-offs, including the original responsibility and how it survives. Flag changes to internal APIs, exported symbols, dependency boundaries, or shared infrastructure. Flag behavioral discrepancies or conflicting requirements separately instead of resolving them as cleanup. For review only, give locations, evidence, and recommendations without editing.
