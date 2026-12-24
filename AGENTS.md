# Agent Toolkit

个人 Codex 插件市场。插件位于 `plugins/`，在 `.agents/plugins/marketplace.json` 中注册。

## 维护规则

- 直接维护 `plugins/arman/` 下的原创 Skill，逐个配置调用方式。
- 在 `sources.json` 中管理第三方 Skill。默认沿用上游策略，设为 `"manual": true` 可限制为仅手动调用。
- 按 [UPDATE.md](UPDATE.md) 同步第三方 Skill，不手改同步产物或 `sources.lock.json`。
- 保留 `mmx-cli/h3-video` 的嵌套结构，不单独注册 H3。
