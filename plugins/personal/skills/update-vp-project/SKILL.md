---
name: update-vp-project
description: "Migrate a project to Vite+ or upgrade an existing Vite+ project. Align dependencies, Node.js, pnpm, and CI configuration with compatible stable releases. Use only when explicitly invoked as $update-vp-project."
---

# Update Vite+ Project

Work from the project or workspace root in the Git repository. Target the latest compatible stable releases and preserve unrelated changes. Limit changes to the current project. Leave the global Vite+ CLI, runtime and package manager defaults, and globally installed packages unchanged.

## Assess the project

- Run `pnpm outdated --format json` or, in a workspace, `pnpm -r --include-workspace-root outdated --format json`. Omit `--compatible`. Accept exit code 1 only with valid, nonempty outdated results. Compare `current` with `latest` and trace each entry to its manifest, alias, or catalog.
- Check compatibility and stable releases against official sources. Set `devEngines.runtime.version` and `devEngines.packageManager.version` to the selected Node.js and pnpm major ranges, both with `onFail: download`. Align existing CI with those majors.

## Migrate or upgrade Vite+

Choose the path based on the project's dependencies before editing them.

- **First migration.** Follow the target release's [migration guide](https://viteplus.dev/guide/migrate). Upgrade and verify any prerequisites first. Keep the manifests, lockfile, and installed packages so the migrator can detect the previous Vitest version. Let the migrator add `vite-plus` to the project.
- **Existing Vite+ project.** Use the default [upgrade behavior](https://viteplus.dev/guide/upgrade-project). Omit `--full` to preserve existing setup.

In either case, use the target release's CLI to run `vp migrate --no-interactive --no-hooks --no-agent --no-editor` from the workspace root. Review warnings and generated changes.

## Update dependencies

Upgrade the remaining dependencies in compatible batches. Keep the Vite alias and Vitest packages aligned with Vite+. Remove redundant migration settings only after verifying that behavior is preserved.

## Verify the project

Refresh the lockfile and confirm that Node.js and pnpm resolve to the latest compatible stable versions within the selected majors. Run `pnpm install --frozen-lockfile`, relevant checks, tests, coverage, and affected workspace builds. Check outputs, externals, and formatting conventions. Repeat the same outdated command and explain remaining updates, intentional constraints, and verification failures.
