---
name: vp-update-deps
description: Update project dependencies, Vite+, Node.js, and pnpm in a Git repository to their latest compatible stable versions on explicit invocation.
---

# Vp Update Deps

Run only when explicitly invoked. Follow the target repository's instructions, defaulting to the current repository.

- Discover updates with `pnpm outdated --format json`, or `pnpm -r --include-workspace-root outdated --format json` in a workspace. Omit `--compatible`. Compare `current` with `latest` and trace updates to the owning manifests, aliases, and catalogs. Accept exit code 1 only with valid, nonempty outdated results.
- Verify stable releases against official sources. Use the latest compatible Node.js and pnpm majors in `devEngines.runtime.version` and `devEngines.packageManager.version` (e.g. `26.x` and `12.x`), both with `onFail: download`. Match those majors in existing CI.
- Follow the target release's [migration guide](https://viteplus.dev/guide/migrate). For first-time adoption, upgrade and verify any prerequisites first. Keep the resulting manifests, lockfile, and installed packages so the migrator can detect the previous Vitest version. For existing Vite+ projects, use upgrade-only mode.
- Run the target CLI's `vp migrate --no-interactive --no-hooks --no-agent --no-editor` from the workspace root. Review migration warnings and generated configuration. Consolidate overlapping settings and remove redundant generated files or compatibility options only when checks confirm behavior is preserved. Keep the Vite alias and Vitest packages aligned with Vite+. Preserve build outputs, externals, test coverage, and formatting conventions. Avoid unrelated rewrites.
- Upgrade remaining dependencies in compatible batches. Refresh the lockfile and verify the exact Node.js and pnpm resolutions are the latest compatible stable releases within the selected majors.
- Verify `pnpm install --frozen-lockfile`, relevant checks, tests, coverage, and affected workspace builds and outputs. Re-run the same `pnpm outdated` command. Report failures and explain any remaining updates or intentional version constraints.
