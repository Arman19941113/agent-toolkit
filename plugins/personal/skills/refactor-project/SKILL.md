---
name: refactor-project
description: "Improve architecture, module ownership, file organization, naming, UI copy, and localization. Use only when explicitly invoked as $refactor-project."
---

# Refactor Project

Improve maintainability where the project shows a concrete problem. Preserve observable behavior when restructuring or renaming. For analysis, review, or planning requests, stay read-only.

## Scope

Honor explicit paths and comparisons. Otherwise, use `git status --short --untracked-files=all` at the repository root. Default to uncommitted changes if present, or the whole project when clean or outside Git. Stop and explain if a requested diff is empty or unavailable.

For uncommitted work, inspect `git diff --cached`, `git diff`, and untracked files separately, including before the first commit. In this mode, edit only changed hunks and new files. Preserve user changes and staging.

Trace callers beyond scope. If a refactor requires out-of-scope changes, recommend it without partial edits. Review or change tests and docs only to support the refactor. Omit standalone cleanup such as deduplicating prose or tests from both edits and recommendations.

## Find the maintenance problem

Trace a real workflow from entry point to output. Identify the affected callers, the rule each module owns, and the cost of leaving the design in place.

- **Architecture.** Trace data ownership, dependency direction, and side effects. Look for cycles, callers bypassing public interfaces, and conflicting state. Preserve isolation, transaction guarantees, and compatibility when changing boundaries.
- **Module responsibilities.** Look for changes that repeatedly require coordination across modules. Give a shared rule one owner when its callers must evolve together. Avoid merging independent rules behind flags or leaking implementation details. Move responsibilities across layers only when a local fix cannot address the problem or the user requests a redesign.
- **File organization.** Group code by responsibility and patterns of change. Before moving files, check convention-based routing, automatic discovery, dynamic imports, export paths, and initialization order.
- **Naming.** Check definitions and uses for domain terminology, units, boolean meaning, and lifecycle. Keep familiar short names when clear. Protect serialized keys, configuration options, and public parameters from incidental renames.
- **User-facing copy.** Match labels, errors, accessibility text, and CLI help to the actual action, result, and recovery steps. Distinguish a queued job from a completed one. Preserve error codes and machine-readable output.
- **Localization.** Follow the project's catalogs, glossary, and fallback rules. Check each message in context, including placeholders, escaping, plural forms, dates, and numbers. A button and a status may need different translations of “Open”. Use the existing localization system for complete messages. Avoid adding one to a single-language project.

## Implement and verify

Choose the smallest change whose maintenance benefit outweighs regression risk and review effort. Keep the current design when alternatives are equally sound. For large projects, assess independent workflows separately, reconcile shared decisions before editing, and keep interface changes together with all caller updates.

- Reproduce suspected defects against an established contract. Report them separately with evidence. Apply fixes, behavior changes, or migrations only when requested.
- Establish a baseline when feasible. Run focused checks for affected callers, failure paths, and side-effect order. Check for stale references after moves and renames. For important gaps, compare identical inputs before and after or add behavioral tests. Confirm intended cases ran without weakening assertions.
- For copy and translations, distinguish catalog checks from runtime and visual checks. Exercise relevant locales, branches, and fallbacks with representative values. When permitted, inspect layout, truncation, and accessibility.
- Review the combined changes for unnecessary abstractions, boundary changes, and missed callers. For broad or risky changes, seek independent read-only review when available and permitted.

Lead with structural findings and their impact on callers. Report visible wording changes, verification, and gaps separately. In a read-only review, rank findings by impact and include locations, evidence, and recommendations.
