---
name: init-react-project
description: Only when the user explicitly invokes $init-react-project, initialize a minimal React + TypeScript project in the current empty directory, configure Vite+, Tailwind CSS, shadcn/ui with the Lyra preset and Button, and create a Git commit for each stage.
---

# Init React Project

Create a buildable React project in the current directory with four separate commits.

## Execution Rules

- Explicit invocation of this skill authorizes the dependency downloads listed below, `git init`, `git add --all`, and four `git commit` operations. It does not authorize installing `vp` globally, changing global Git configuration, or pushing to a remote.
- Use the active Node.js, pnpm, and Vite+ versions without switching or pinning them. Let pnpm resolve package requests using its defaults. Preserve generated dependency ranges and the lockfile.
- If scaffolding or migration adds a Node.js or pnpm version pin in `packageManager`, `devEngines`, `.node-version`, or `.nvmrc`, remove that pin before continuing.
- Verify commands, flags, and configuration against the official documentation for the resolved versions of create-vite, Vite+, Tailwind CSS, and shadcn/ui.
- If a tool is incompatible, stop and report its version and the specific conflict. Preserve the React Compiler template, Lyra preset, and four commit boundaries.
- Validate each stage before committing it. For stages 2–4, run `vp check --fix`, `vp check`, and `vp build` in order. Only after all three succeed, run `git add --all` and `git commit -m` with the stage's message. Stop on failure before proceeding to the next stage.

## Preflight

Complete these checks before creating project files:

- Confirm that the current directory is empty, including hidden files, and outside any existing Git working tree.
- Confirm that `node`, `pnpm`, `git`, and `vp` are available. Report any missing tool and stop. For a missing `vp`, point the user to the official installation instructions.
- Before invoking `pnpm` or a wrapper that uses it, inspect the user-level pnpm store configuration and sandbox access through read-only checks without invoking those commands. Request elevated permissions if access is unavailable or uncertain; never create a repository-local `.pnpm-store/`.
- Record the active versions with `node --version`, `pnpm --version`, and `vp --version`. Verify that Node.js can run the selected CLIs and that Git has a usable author and committer identity. Report any unmet requirement without changing global configuration.
- Check the template and flags below with `pnpm create vite --help`, `vp help migrate`, `pnpm dlx shadcn init --help`, and `pnpm dlx shadcn add --help`.
- Base compatibility checks and the final report on CLI version output, execution banners, or resolved package metadata. Treat `pnpm view` as supplementary. If execution reveals a different version than the one checked, verify that version and its output before continuing. A version difference alone does not require rerunning the command.

## Stage 1: Initialize the Project

Run:

```bash
pnpm create vite . \
  --template react-compiler-ts \
  --no-eslint \
  --no-immediate \
  --no-interactive
```

Install dependencies explicitly without starting a development server:

```bash
pnpm install
```

Inspect the generated imports and HTML references before removing the Vite demo code.

- Replace `src/App.tsx` with:

```tsx
function App() {
  return <div>Hello World</div>
}

export default App
```

- Remove demo styles and assets from `src/` and `public/`, including `src/App.css`, demo files in `src/assets/`, and any template icons such as `vite.svg`, `favicon.svg`, or `icons.svg`. Remove empty demo directories.
- Empty `src/index.css`, keeping its import in `src/main.tsx`.
- Set the title in `index.html` to `React App` and remove the template favicon link. Check that no demo assets or references to deleted files remain.

Validate and commit:

```bash
pnpm run build
git init
git add --all
git commit -m 'feat: init project'
```

## Stage 2: Configure Vite+

Run:

```bash
vp migrate --no-interactive --no-agent --no-editor --no-hooks
```

Ensure `package.json` includes `"check": "vp check"` under `scripts`.

Preserve the migrated Vite configuration in `vite.config.ts` and ensure it includes:

```ts
export default defineConfig({
  fmt: {
    ignorePatterns: ['src/components/ui/**'],
  },
  lint: {
    options: {
      typeAware: true,
      typeCheck: true,
    },
  },
})
```

Remove `.vscode/*` and `!.vscode/extensions.json` from `.gitignore`.

Create `.vscode/extensions.json`:

```json
{
  "recommendations": ["oxc.oxc-vscode"]
}
```

Create `.vscode/settings.json`:

```json
{
  "editor.defaultFormatter": "oxc.oxc-vscode",
  "editor.codeActionsOnSave": {
    "source.fixAll.oxc": "explicit"
  },
  "oxc.fmt.configPath": "./vite.config.ts"
}
```

Replace the template `README.md` with a short guide to `vp install`, `pnpm run dev`, `pnpm run check`, and `pnpm run build`. Point to `vite.config.ts` for lint and formatting settings. Confirm the scripts match `package.json` and all documented files exist after migration.

Run `vp install`, then validate and commit with `chore: configure Vite+`.

## Stage 3: Configure Tailwind CSS

Install Tailwind CSS and its Vite plugin.

```bash
vp add tailwindcss @tailwindcss/vite
```

- Add `tailwindcss()` to `plugins` in `vite.config.ts`, preserving the React and Vite+ configuration.
- Set `src/index.css` to:

```css
@import "tailwindcss";
```

Validate and commit with `feat: configure Tailwind CSS`.

## Stage 4: Configure shadcn/ui

Configure the `@/*` alias following the shadcn/ui documentation for existing Vite projects:

- Map `@/*` to `./src/*` in `tsconfig.json` and `tsconfig.app.json`.
- Resolve `@` to `./src` in `vite.config.ts`, preserving the Vite+, Tailwind CSS, lint, and fmt configuration.

Run:

```bash
vp add -D @types/node
pnpm dlx shadcn init --preset lyra --yes --no-monorepo
pnpm dlx shadcn add button --yes
```

Confirm that `components.json` uses the Lyra style and that `src/lib/utils.ts` and `src/components/ui/button.tsx` exist. Do not rewrite `App.tsx` to add a demo.

Validate and commit with `feat: configure shadcn/ui`.

## Completion

Report the actual tool versions, short hashes of all four commits, validation results, and final `git status --short` output.
