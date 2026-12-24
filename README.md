# Agent Toolkit

个人 Codex 插件市场。

| 插件 | 用途 |
| --- | --- |
| `arman` | 项目初始化、代码审查、重构和提示词复盘 |
| `community` | 源码阅读、网页抓取、会话交接、复盘和 Slidev 演示 |
| `lark` | 飞书文档、画板、知识库和 OpenAPI |
| `minimax` | MiniMax 多媒体处理和 H3 视频生成 |

## 安装

```sh
codex plugin marketplace add Arman19941113/agent-toolkit
codex plugin add arman@agent-toolkit
codex plugin add community@agent-toolkit
codex plugin add lark@agent-toolkit
codex plugin add minimax@agent-toolkit
```

社区插件中的 `handoff`、`retro` 和 `slidev` 仅支持手动调用，例如 `$community:handoff`。

## 更新

- 刷新市场快照用 `codex plugin marketplace upgrade agent-toolkit`。
- 同步仓库中的开源 Skill，请将 [更新提示词](UPDATE.md) 发给 Agent。

[第三方来源与许可](THIRD_PARTY.md)
