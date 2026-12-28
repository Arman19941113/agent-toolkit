# 项目维护

## 常用命令

在仓库根目录用 [uv](https://docs.astral.sh/uv/getting-started/installation/) 运行。

```sh
# 预览变更，不写入仓库
uv run tools/cli.py sync --check

# 写入社区 Skill、许可证和锁文件
uv run tools/cli.py sync

# 从锁定提交重建内容，核对锁文件和本地文件
uv run tools/cli.py sync --locked

# 修改插件或 Skill 后运行本地校验
uv run tools/cli.py validate

# 同步社区 Skill 或修改维护脚本后运行单元测试
uv run tools/cli.py test
```

增删 Skill 或更改名称、用途、调用方式时，同步更新 [README](README.md)。

## 个人 Skill

修改 [个人 Skill](plugins/personal/skills/) 后，核对 `agents/openai.yaml`，按 [版本规则](plugins/personal/skills/skill-authoring/SKILL.md#version-plugins-in-agent-toolkit) 更新插件版本。

## 社区 Skill

- 在 [来源清单](tools/sync/sources.json) 中配置 Skill。`manual: true` 表示仅手动调用。
- 在 [tools/sync/icons/](tools/sync/icons/) 中为每个 Skill（含嵌套 Skill）提供同名 SVG。
- 配置变更后运行 `sync` 并审查结果。来源或许可有变时，更新 [第三方来源与许可](#第三方来源与许可)。

已有 [锁文件](tools/sync/sources.lock.json) 时，若 Skill 或许可证内容变化，`sync` 会自动递增 [社区插件](plugins/community/plugin.json) 的补丁版本号。

## 第三方来源与许可

| Skill | 上游仓库 | 许可证 |
| --- | --- | --- |
| `handoff`、`retro` | [mattpocock/skills](https://github.com/mattpocock/skills) | [MIT](plugins/community/licenses/mattpocock/skills/LICENSE) |
| `mmx-cli`、`mmx-h3-video` | [MiniMax-AI/cli](https://github.com/MiniMax-AI/cli) | [上游 README 标注 MIT](https://github.com/MiniMax-AI/cli/blob/95de8fee916b1f1ae1d96069b31b9d7be05ed391/README.md#license) |
| `opensrc` | [vercel-labs/opensrc](https://github.com/vercel-labs/opensrc) | [Apache-2.0](plugins/community/licenses/vercel-labs/opensrc/LICENSE) |
| `scrapling-official` | [D4Vinci/Scrapling](https://github.com/D4Vinci/Scrapling) | [BSD-3-Clause](plugins/community/licenses/D4Vinci/Scrapling/LICENSE) |
| `slidev` | [slidevjs/slidev](https://github.com/slidevjs/slidev) | [MIT](plugins/community/licenses/slidevjs/slidev/LICENSE) |

MiniMax 的锁定提交未附独立的 LICENSE 文件，公开分发前请核实许可文本。
