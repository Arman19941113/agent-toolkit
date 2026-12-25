---
name: skill-style-guide
description: "新建或修改 Skill 时，统一 SKILL.md 的命名、描述和正文语言，以及 agents/openai.yaml 的界面文案。仅使用或安装已有 Skill 时不触发。"
---

# 技能编写规范

## 名称与正文

- `SKILL.md` 的 YAML 前置信息中，`name` 使用全英文 kebab-case，例如 `skill-style-guide`。英文单词全小写，词间用单个连字符连接。目录名与 `name` 保持一致。
- `description` 和整篇正文（包括标题）使用同一种语言，统一写中文或统一写英文。按用户指定的语言编写，未指定时沿用原文的主要语言，新建时跟随用户的请求语言。
- 中文行文中保留必要的英文术语、专业词汇和专有名称。代码、命令、路径、字段名和标识符保持原样。

## 界面文案

无论正文使用哪种语言，`agents/openai.yaml` 的 `interface` 都遵循以下规则。

- `display_name` 使用全英文 Title Case，例如 `Skill Style Guide`，保留缩写和产品名的规范大小写。
- `short_description` 用中文简述 Skill 的用途。
- `default_prompt` 写成一句可直接使用的中文请求，保留调用标识（如 `$skill-style-guide`）。
- 这两个字段都要保留相关的英文专业术语和产品名称，沿用原有拼写、大小写和符号。例如，写“初始化 React 项目”和“升级 Vite+、Node.js 和 pnpm”，避免用“前端项目”或“构建工具”等泛称替代具体名称。

完成后对照两个文件核对名称、调用标识和语言。修改已有技能时，保留原有触发条件、调用策略和功能语义。
