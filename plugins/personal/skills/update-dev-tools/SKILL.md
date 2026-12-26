---
name: update-dev-tools
description: 提供本机 Vite+、uv、Rust 和 Homebrew 的更新命令，以及 Node.js 和 pnpm 最新稳定版的全局默认版本设置命令。
---

# 更新本机开发工具

查询 Node.js 和 pnpm 的版本，按下方模板回复。默认只展示命令，不执行升级或设置。

- **当前版本**：在用户主目录下分别运行 `node --version` 和 `pnpm --version`，去掉 Node.js 版本号的前缀 `v`。某项读取失败时，该格填“未检测到”。
- **最新稳定版**：在本 Skill 目录下运行 `python3 scripts/latest_versions.py`，将最新稳定版填入对应的 `vp env default` 命令。若查询失败，在表中简述原因并省略该项的设置命令。

## 回复模板

````markdown
更新本机开发工具：

```sh
# Vite+ CLI
vp upgrade

# uv
uv self update

# Rust
rustup update

# Homebrew
brew update && brew upgrade --no-quit
```

| 工具                                          | 当前版本           | 最新稳定版           |
| --------------------------------------------- | ------------------ | -------------------- |
| [Node.js](https://nodejs.org/dist/index.json) | <Node.js 当前版本> | <Node.js 最新稳定版> |
| [pnpm](https://registry.npmjs.org/pnpm)       | <pnpm 当前版本>    | <pnpm 最新稳定版>    |

```sh
# 设置全局默认版本（可选）
vp env default <Node.js 最新稳定版>
vp env default pnpm@<pnpm 最新稳定版>

# 将全局包切换到 latest，并重装 Node.js 版本不匹配的包
vp up -g --latest --reinstall-node-mismatch
```
````
