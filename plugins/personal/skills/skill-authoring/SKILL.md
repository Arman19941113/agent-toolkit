---
name: skill-authoring
description: Apply naming, language, and UI conventions when creating or revising Codex skills. Check plugin versions in agent-toolkit. Skip requests that only install or use a skill.
---

# Skill Authoring

For skills in the `personal` plugin, edit the source under `$HOME/_code/public/agent-toolkit/plugins/personal/skills/<skill-name>/`. Leave the installed plugin cache untouched.

Preserve the skill's behavior, activation criteria, and invocation policy unless the user asks to change them.

## Write `SKILL.md`

- Match the folder name to the frontmatter `name`. Use lowercase English words separated by single hyphens, as in `skill-authoring`.
- Use the same language for the frontmatter `description`, headings, and body. Follow the user's language choice. Otherwise, keep the existing skill's primary language or use the language of the request for a new skill.
- Describe what the skill does and when to select it. Add exclusions only where similar requests could trigger it by mistake.
- Organize instructions around the decisions the agent needs to make. Put conditions before the steps they govern. Specify an exact sequence only when order matters for correctness or safety.
- Keep essential constraints in the body. Link to longer references where needed and remove repeated guidance.

## Check `agents/openai.yaml`

After every content change, check that `short_description` still describes the skill and `default_prompt` still gives a usable example. Update only the fields that need to change. The following UI conventions apply regardless of the language of `SKILL.md`.

| Field               | Convention                                                                                                                     |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `display_name`      | Use English Title Case and preserve the casing of acronyms and product names.                                                  |
| `short_description` | Summarize the skill's purpose in concise Chinese.                                                                              |
| `default_prompt`    | Write one ready-to-use request in Chinese. Include the exact invocation token derived from `name`, such as `$skill-authoring`. |

In Chinese prose and UI text, preserve technical terms and product names such as Vite+, Node.js, and pnpm. Keep code, commands, paths, field names, and identifiers unchanged.

## Version plugins in `agent-toolkit`

Version each plugin independently in `plugins/<plugin-name>/plugin.json`. Start from its last published version and apply the highest bump required by all unreleased changes to that plugin.

| Change                                                         | Bump  |
| -------------------------------------------------------------- | ----- |
| Repository README only                                         | None  |
| Skill instructions, descriptions, prompts, icons, or bug fixes | Patch |
| New skill                                                      | Minor |
| Skill rename or removal during `0.x`                           | Minor |

Use one target version per release, even across multiple skills or commits. Keep the current target if it already covers the changes. If a later change requires a larger bump, recalculate from the last published version.

For example, a prompt edit after `0.1.4` sets the target to `0.1.5`. Renaming a skill before release raises the target to `0.2.0`. Further edits to the instructions leave it at `0.2.0`.
