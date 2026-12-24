# Agent Toolkit

个人 Codex 插件市场。

| 插件 | 用途 |
| --- | --- |
| `arman` | 个人原创 Skill 集合 |
| `community` | 社区开源 Skill 集合 |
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
