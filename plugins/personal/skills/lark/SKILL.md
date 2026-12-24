---
name: lark
description: 使用 lark-cli 操作飞书（Lark）文档、知识库、画板、表格、消息、日历等，或处理飞书 CLI 的登录与授权。适用于飞书链接和明确的飞书操作请求。
---

# 飞书

先用 `lark-cli skills read lark-shared` 了解身份、授权和安全规则。再按任务读取对应的内置指南并遵循其说明。不确定名称时，用 `lark-cli skills list` 按描述查找。

```sh
# 读写文档正文，包括 /wiki/ 链接指向的文档
lark-cli skills read lark-doc

# 管理知识库目录、节点和成员
lark-cli skills read lark-wiki

# 查看或编辑文档中的画板
lark-cli skills read lark-whiteboard
```

指南中的相对路径指向 CLI 内置文件，按需读取。例如：

```sh
# lark-doc 中的 references/lark-doc-fetch.md
lark-cli skills read lark-doc references/lark-doc-fetch.md

# 跨 Skill 引用 ../lark-drive/SKILL.md
lark-cli skills read lark-drive
```
