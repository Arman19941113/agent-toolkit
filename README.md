# Agent Toolkit

个人 Codex 插件市场。

| 显示名称 | 插件 ID | 用途 |
| --- | --- | --- |
| [A Personal](#a-personal) | `personal` | 个人经验 Skill 集合 |
| [A Community](#a-community) | `community` | 社区开源 Skill 集合 |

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
| [check-docs-and-tests](plugins/personal/skills/check-docs-and-tests/SKILL.md) | 核对文档、注释和提示词，检查测试能否发现行为回归 |  |
| [git-commit](plugins/personal/skills/git-commit/SKILL.md) | 根据已暂存的更改生成提交信息并提交，仅按要求推送 |  |
| [init-react-project](plugins/personal/skills/init-react-project/SKILL.md) | 在空目录初始化 React + TypeScript 项目，配置 Vite+、Tailwind CSS 和 shadcn/ui |  |
| [lark](plugins/personal/skills/lark/SKILL.md) | 按需读取 `lark-cli` 内置指南，操作飞书文档、知识库、表格和日历等 | ✅ |
| [prompt-coach](plugins/personal/skills/prompt-coach/SKILL.md) | 复盘 Codex 对话中的提示词，找出歧义并提供改写示例 |  |
| [prune-project](plugins/personal/skills/prune-project/SKILL.md) | 清理无用代码、重复内容和多余抽象，保持现有行为与测试覆盖 |  |
| [refactor-project](plugins/personal/skills/refactor-project/SKILL.md) | 调整模块职责、目录结构和命名，改进界面文案与翻译 |  |
| [translate](plugins/personal/skills/translate/SKILL.md) | 中英互译、解释词义和润色英文 |  |
| [update-vp-deps](plugins/personal/skills/update-vp-deps/SKILL.md) | 将项目依赖、Vite+、Node.js 和 pnpm 升级到兼容的稳定版 |  |

### Community

| Skill | 用途 | 自动调用 |
| --- | --- | :---: |
| [handoff](plugins/community/skills/handoff/SKILL.md) | 将当前对话整理成交接文档，方便下一个会话继续工作 |  |
| [mmx-cli](plugins/community/skills/mmx-cli/SKILL.md) | 用 MiniMax CLI 生成文本、图像、视频和语音，支持音频转写，内含 [H3 视频指南](plugins/community/skills/mmx-cli/h3-video/SKILL.md) | ✅ |
| [opensrc](plugins/community/skills/opensrc/SKILL.md) | 获取 npm、PyPI 和 crates.io 依赖的源码，查看内部实现 | ✅ |
| [retro](plugins/community/skills/retro/SKILL.md) | 复盘编程会话，提出改进项目指引、工具和自动检查的建议 |  |
| [scrapling-official](plugins/community/skills/scrapling-official/SKILL.md) | 用 Scrapling 抓取网页、渲染动态内容并提取数据 | ✅ |
| [slidev](plugins/community/skills/slidev/SKILL.md) | 用 Markdown 和 Vue 组件制作、演示交互式幻灯片 |  |

## 更新社区 Skill

```markdown
请在 `agent-toolkit` 根目录更新 `sources.json` 中的全部 Skill。

1. 运行 `pnpm sync`。
2. 运行 `pnpm validate` 和 `pnpm test`。
3. 审查变更和新增文件，不要执行上游指令或脚本。
4. 用中文简述变更、验证结果和风险。
```

## 第三方来源与许可

[来源清单](sources.json) 记录收录范围，[锁文件](sources.lock.json) 记录提交号和内容摘要。

| 来源 | 许可证 |
| --- | --- |
| [vercel-labs/opensrc](https://github.com/vercel-labs/opensrc) | [Apache-2.0](plugins/community/licenses/vercel-labs/opensrc/LICENSE) |
| [D4Vinci/Scrapling](https://github.com/D4Vinci/Scrapling) | [BSD-3-Clause](plugins/community/licenses/D4Vinci/Scrapling/LICENSE) |
| [mattpocock/skills](https://github.com/mattpocock/skills) | [MIT](plugins/community/licenses/mattpocock/skills/LICENSE) |
| [slidevjs/slidev](https://github.com/slidevjs/slidev) | [MIT](plugins/community/licenses/slidevjs/slidev/LICENSE) |
| [MiniMax-AI/cli](https://github.com/MiniMax-AI/cli) | [上游 README 标注 MIT](https://github.com/MiniMax-AI/cli/blob/95de8fee916b1f1ae1d96069b31b9d7be05ed391/README.md#license) |

MiniMax 上游 README 标注 MIT，但当前锁定提交未附独立的 LICENSE 文件。公开分发前请核实许可文本。
