---
name: git-commit-and-push
description: Delegate committing already staged Git changes and pushing using the existing Git configuration when an upstream is available, only when explicitly invoked.
---

# Git Commit and Push

Never stage files, create or switch branches, discard changes, configure an upstream, or modify worktree files. Do not review code, run tests, linters, or formatters.

## Delegation

The main agent delegates the entire Git task to one subagent using `collaboration.spawn_agent` with `fork_turns="none"`. Omit `model` and `reasoning_effort` so the subagent inherits both from the main agent.

Supply a concise summary of relevant conversation, task requirements, applicable AGENTS.md instructions, and confirmed validation results when useful. Pass any repository target explicitly named by the user, the absolute paths of changed files relevant to this commit request (including changes outside the current project), and the current project or directory as separate inputs. Include this skill's location or its workflow instructions, without the full conversation. Use the invocation path for repository selection only when the user specifies it as the target or the skill file is among the relevant changes. Identify any key revisions whose inclusion needs to be verified. The main agent waits for the subagent and relays its verified result to the user.

The subagent executes the workflow below directly; it does not delegate again.

## Workflow

1. **Choose the repository before checking staged changes.** Use the repository target explicitly specified by the user. Otherwise, resolve each relevant changed file's worktree root with read-only `git -C <file-directory> rev-parse --show-toplevel` and use the unique root. Fall back to the current project or directory only when there are no relevant changed-file paths. Ask if the target is unresolved or the relevant paths span multiple worktrees without an explicit target. Report the absolute worktree root and scope all subsequent Git operations to it. Do not switch repositories based on staged state or include other repositories or submodule updates automatically.

2. **Check staged changes.** If nothing is staged, report that and stop. Ignore unstaged changes and untracked files.

3. **Write the message.** Read the staged diff and describe its actual changes, using confirmed context where useful. Add a body only when needed.

4. **Commit.** Before the first Git write, check the active sandbox policy for the repository's Git directory and common Git directory. If the sandbox restricts writes there, request escalation on the first `git commit` call with `sandbox_permissions: "require_escalated"`. Create the commit using the subject and optional body, then record its hash. For each key revision identified in the handoff, inspect the committed diff with `git show <hash> -- <path>` and report whether the commit includes it.

5. **Push if possible.** Check for an upstream with `git rev-parse --abbrev-ref --symbolic-full-name '@{upstream}'`. Use this result only to decide whether to push. If none resolves, retain the commit and skip the push. Otherwise run plain `git push` in a separate call. If Git metadata writes are restricted, request escalation on the first push call too, since push can update local remote-tracking refs. The commit call's escalation applies only to that call.

On failure, stop and report the error, preserving any successful commit. Never force-push, bypass hooks, pull, merge, rebase, amend, or change the destination to recover automatically.

Report the worktree root, commit hash, and commit message to the main agent. Use the `To` line and ref status lines from the actual `git push` output to report the destination repository, destination refs, and their outcomes. Mark any destination detail the output does not establish as unverified. If the push was skipped or failed, report why. Report a successful remote update separately from any local tracking-ref update error, even if Git exits successfully.
