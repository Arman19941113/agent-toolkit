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
| [skill-style-guide](plugins/personal/skills/skill-style-guide/SKILL.md) | 规范 Skill 命名和界面文案，统一描述与正文的语言 | ✅ |
| [translate](plugins/personal/skills/translate/SKILL.md) | 中英互译、词汇释义与英文润色，提供标准和口语化的美式英语表达 |  |
| [update-vp-deps](plugins/personal/skills/update-vp-deps/SKILL.md) | 迁移或升级 Vite+，将项目依赖、Node.js 和 pnpm 升级到兼容的最新稳定版 |  |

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

第三方 Skill 统一在 [tools/sync/sources.json](tools/sync/sources.json) 中管理。每个 Skill（含嵌套 Skill）都需在 [tools/sync/icons/](tools/sync/icons/) 下提供与 Skill 名称同名的 SVG 图标。

```markdown
请在 `agent-toolkit` 根目录更新 `tools/sync/sources.json` 中的全部 Skill。

1. 运行 `pnpm sync`。
2. 运行 `pnpm validate` 和 `pnpm test`。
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
