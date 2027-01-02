# Marketplace

个人常用的 Codex 插件及安装命令。

## [Agent Toolkit](https://github.com/Arman19941113/agent-toolkit)

个人 Codex 插件市场，包含 <img src="plugins/personal/assets/icon.svg" width="20" align="middle" alt=""> [Personal](#personal-skills) 和 <img src="plugins/community/assets/icon.svg" width="20" align="middle" alt=""> [Community](#community-skills) 两个插件。

### 安装与更新

```sh
# 添加插件市场
codex plugin marketplace add Arman19941113/agent-toolkit

# A Personal · 自用 Skill
codex plugin add personal@agent-toolkit

# A Community · 社区开源 Skill
codex plugin add community@agent-toolkit
```

```sh
# 更新市场快照
codex plugin marketplace upgrade agent-toolkit
```

### Personal Skills

| Skill | 用途 | 自动调用 |
| --- | --- | :---: |
| [check-docs-and-tests](plugins/personal/skills/check-docs-and-tests/SKILL.md) | 核对文档、注释和提示词，检查测试能否发现回归 |  |
| [git-commit](plugins/personal/skills/git-commit/SKILL.md) | 仅提交已暂存的更改，按需推送并设置上游分支 |  |
| [init-react-project](plugins/personal/skills/init-react-project/SKILL.md) | 在空目录初始化 React + TypeScript 项目，配置 Vite+、Tailwind CSS 和 shadcn/ui，分四次提交 |  |
| [lark](plugins/personal/skills/lark/SKILL.md) | 用 `lark-cli` 管理飞书文档、知识库、表格、画板、消息和日历 | ✅ |
| [prompt-coach](plugins/personal/skills/prompt-coach/SKILL.md) | 复盘提问习惯，提供改写示例和练习 |  |
| [prune-project](plugins/personal/skills/prune-project/SKILL.md) | 精简代码、文档和测试，保留原有行为和测试覆盖 |  |
| [refactor-project](plugins/personal/skills/refactor-project/SKILL.md) | 优化项目结构、模块职责、命名、界面文案和本地化 |  |
| [skill-authoring](plugins/personal/skills/skill-authoring/SKILL.md) | 规范 Skill 命名和文案，检查插件版本 | ✅ |
| [translate](plugins/personal/skills/translate/SKILL.md) | 中英互译、词义解释和英文润色 |  |
| [update-dev-tools](plugins/personal/skills/update-dev-tools/SKILL.md) | 列出 Homebrew、Vite+ 和 Rust 的升级命令及 Node.js、pnpm 版本设置命令，默认不执行 |  |
| [update-vp-project](plugins/personal/skills/update-vp-project/SKILL.md) | 迁移或升级 Vite+ 项目，更新依赖、Node.js、pnpm 和 CI 配置 |  |

### Community Skills

| Skill | 用途 | 自动调用 |
| --- | --- | :---: |
| [handoff](plugins/community/skills/handoff/SKILL.md) | 将会话决策、进展和待办整理成交接文档 |  |
| [mmx-cli](plugins/community/skills/mmx-cli/SKILL.md) | 用 MiniMax 生成文本、图像、语音和 [H3 视频](plugins/community/skills/mmx-cli/h3-video/SKILL.md)，支持转写和搜索 | ✅ |
| [opensrc](plugins/community/skills/opensrc/SKILL.md) | 按版本获取依赖源码，追踪函数调用 | ✅ |
| [retro](plugins/community/skills/retro/SKILL.md) | 复盘编程会话，分析返工原因和工具使用效率 |  |
| [scrapling-official](plugins/community/skills/scrapling-official/SKILL.md) | 抓取静态和动态网页，提取结构化数据 | ✅ |
| [slidev](plugins/community/skills/slidev/SKILL.md) | 用 Markdown 和 Vue 制作交互式技术幻灯片 |  |

## [OpenAI Curated Remote](https://chatgpt.com/plugins)

OpenAI 为 Codex 提供的精选插件市场。

```sh
# Adobe · 设计、合成和编辑图像
codex plugin add app-69312da8e4dc81919370cb86fd172b6c@openai-curated-remote

# Build macOS Apps · 用 SwiftUI 和 AppKit 开发、调试和打包 macOS 应用
codex plugin add build-macos-apps@openai-curated-remote

# Build Web Apps · 构建 Web 应用并在浏览器中测试
codex plugin add build-web-apps@openai-curated-remote

# Figma · 读取设计稿、生成代码和维护设计系统
codex plugin add figma@openai-curated-remote

# GitHub · 管理 Issue、审查 PR 和排查 CI 失败
codex plugin add github@openai-curated-remote

# Gmail · 搜索、阅读和管理邮件
codex plugin add gmail@openai-curated-remote

# HyperFrames by HeyGen · 用 HTML 和动画制作视频
codex plugin add hyperframes@openai-curated-remote

# Notion · 管理页面、任务和数据库
codex plugin add notion@openai-curated-remote

# Obsidian · 搜索和整理本地笔记，创建 Bases 视图和 Canvas 画布
codex plugin add obsidian@openai-curated-remote

# Product Design · 探索产品设计方案并制作交互原型
codex plugin add product-design@openai-curated-remote

# Sentry · 查看错误事件并排查线上问题
codex plugin add sentry@openai-curated-remote
```

## [Gemini DemoLab](https://github.com/google-gemini/demolab)

Google Gemini 团队的 Skill 集合，涵盖深度研究、数据可视化、前端设计和滚动视差效果。

```sh
# 添加插件市场
codex plugin marketplace add google-gemini/demolab

# 安装插件
codex plugin add demolab@demolab
```
