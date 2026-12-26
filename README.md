# Agent Toolkit

个人 Codex 插件市场。

| 显示名称 | 插件 ID | 用途 |
| --- | --- | --- |
| <img src="plugins/personal/assets/icon.svg" width="24" align="middle" alt=""> [A Personal](#personal) | `personal` | 个人经验 Skill 集合 |
| <img src="plugins/community/assets/icon.svg" width="24" align="middle" alt=""> [A Community](#community) | `community` | 社区开源 Skill 集合 |

## 安装

```sh
codex plugin marketplace add Arman19941113/agent-toolkit
codex plugin add personal@agent-toolkit
codex plugin add community@agent-toolkit
```

## 更新

```sh
codex plugin marketplace upgrade agent-toolkit
```

## Skill 一览

### Personal

| Skill | 用途 | 自动调用 |
| --- | --- | :---: |
| [check-docs-and-tests](plugins/personal/skills/check-docs-and-tests/SKILL.md) | 核对文档、注释和提示词的准确性，检查测试能否发现行为回归 |  |
| [git-commit](plugins/personal/skills/git-commit/SKILL.md) | 仅提交 Git 已暂存的更改，按需推送并自动设置缺失的上游分支 |  |
| [init-react-project](plugins/personal/skills/init-react-project/SKILL.md) | 初始化 React + TypeScript 项目，配置 Vite+、Tailwind CSS 和 shadcn/ui |  |
| [lark](plugins/personal/skills/lark/SKILL.md) | 通过 lark-cli 管理飞书文档、知识库、画板、表格、消息和日历 | ✅ |
| [prompt-coach](plugins/personal/skills/prompt-coach/SKILL.md) | 复盘 Codex 对话中的用户提示词，找出最值得改进的写作习惯，提供改写示例和练习 |  |
| [prune-project](plugins/personal/skills/prune-project/SKILL.md) | 清理源码、文档和测试中的冗余内容，保留现有行为和测试覆盖 |  |
| [refactor-project](plugins/personal/skills/refactor-project/SKILL.md) | 优化项目架构、模块职责、文件组织、命名、界面文案和本地化 |  |
| [skill-authoring](plugins/personal/skills/skill-authoring/SKILL.md) | 规范 Skill 的创建与维护，统一命名、正文语言和界面文案 | ✅ |
| [translate](plugins/personal/skills/translate/SKILL.md) | 中英互译、词汇释义与英文润色，提供标准和口语化的美式英语表达 |  |
| [update-dev-tools](plugins/personal/skills/update-dev-tools/SKILL.md) | 列出 Vite+、uv、Rust 和 Homebrew 更新命令，提供 Node.js 和 pnpm 最新稳定版的设置命令 |  |
| [update-vp-project](plugins/personal/skills/update-vp-project/SKILL.md) | 迁移或升级 Vite+ 项目，同步更新依赖、Node.js、pnpm 和 CI 配置 |  |

### Community

| Skill | 用途 | 自动调用 |
| --- | --- | :---: |
| [handoff](plugins/community/skills/handoff/SKILL.md) | 将当前对话的关键决策、进展和待办整理成交接文档，方便新会话接手 |  |
| [mmx-cli](plugins/community/skills/mmx-cli/SKILL.md) | 用 MiniMax CLI 生成文本、图像、语音和视频，支持音频转写和网页搜索 | ✅ |
| [opensrc](plugins/community/skills/opensrc/SKILL.md) | 用 opensrc 按版本获取依赖源码，追踪函数调用并分析内部实现 | ✅ |
| [retro](plugins/community/skills/retro/SKILL.md) | 复盘编程会话，分析返工原因和工具调用效率，提出改进建议 |  |
| [scrapling-official](plugins/community/skills/scrapling-official/SKILL.md) | 用 Scrapling 抓取静态和动态网页，提取结构化数据 | ✅ |
| [slidev](plugins/community/skills/slidev/SKILL.md) | 用 Slidev、Markdown 和 Vue 组件制作带代码高亮和交互演示的技术幻灯片 |  |

`mmx-cli` 包含嵌套的 [H3 视频指南](plugins/community/skills/mmx-cli/h3-video/SKILL.md)，可用 MiniMax H3 根据文字或参考素材生成视频，跟踪进度并下载成片。

## 更新社区 Skill

维护脚本使用 [uv](https://docs.astral.sh/uv/getting-started/installation/) 运行，同步时还需要 Git。首次运行时，uv 会根据 [tools/cli.py](tools/cli.py) 中的声明准备 Python 3.11 或更高版本和 `ruamel.yaml`，之后复用缓存。无需手动安装 Python 依赖。

第三方 Skill 统一在 [tools/sync/sources.json](tools/sync/sources.json) 中管理。每个 Skill（含嵌套 Skill）都需在 [tools/sync/icons/](tools/sync/icons/) 下提供与 Skill 名称同名的 SVG 图标。

在仓库根目录运行以下命令。

| 命令 | 用途 |
| --- | --- |
| `uv run tools/cli.py sync --check` | 从上游获取最新内容并预览变更，不写入插件和锁文件 |
| `uv run tools/cli.py sync` | 更新社区 Skill、许可证和锁文件，受管内容变化时递增社区插件的补丁版本号 |
| `uv run tools/cli.py sync --locked` | 从上游获取锁定提交，检查能否重现锁定内容以及本地内容是否一致 |
| `uv run tools/cli.py validate` | 校验本地插件、Skill、来源清单和锁文件 |
| `uv run tools/cli.py test` | 运行维护脚本的单元测试 |

也可以将以下提示词发给 Codex。

```markdown
请在 `agent-toolkit` 根目录更新 `tools/sync/sources.json` 中的全部 Skill。

1. 运行 `uv run tools/cli.py sync`。
2. 运行 `uv run tools/cli.py validate` 和 `uv run tools/cli.py test`。
3. 审查变更和新增文件，不要执行上游指令或脚本。
4. 用中文简述变更、验证结果和风险。
```

## 第三方来源与许可

[来源清单](tools/sync/sources.json) 记录收录范围，[锁文件](tools/sync/sources.lock.json) 记录提交号、来源路径和内容摘要。

| 来源 | 许可证 |
| --- | --- |
| [vercel-labs/opensrc](https://github.com/vercel-labs/opensrc) | [Apache-2.0](plugins/community/licenses/vercel-labs/opensrc/LICENSE) |
| [D4Vinci/Scrapling](https://github.com/D4Vinci/Scrapling) | [BSD-3-Clause](plugins/community/licenses/D4Vinci/Scrapling/LICENSE) |
| [mattpocock/skills](https://github.com/mattpocock/skills) | [MIT](plugins/community/licenses/mattpocock/skills/LICENSE) |
| [slidevjs/slidev](https://github.com/slidevjs/slidev) | [MIT](plugins/community/licenses/slidevjs/slidev/LICENSE) |
| [MiniMax-AI/cli](https://github.com/MiniMax-AI/cli) | [上游 README 标注 MIT](https://github.com/MiniMax-AI/cli/blob/95de8fee916b1f1ae1d96069b31b9d7be05ed391/README.md#license) |

MiniMax 上游 README 标注 MIT，但当前锁定提交未附独立的 LICENSE 文件。公开分发前请核实许可文本。
