# Review Rationale

Sources checked on 2026-11-06. The Git discovery sequence, review scope, and authorization rules are local requirements; source examples do not grant additional permissions.

## Skill and Prompt Design

- [Anthropic: Skill authoring best practices](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices): Include context the model needs, match specificity to task fragility, and iterate on representative tasks. The Git sequence needs precision; review judgments need contextual discretion. Do not import fixed evaluation counts or Claude-specific setup.
- [OpenAI: Rethinking skills and prompts for GPT-6 Astra](https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra) (2026-09-11): Keep descriptions focused and references conditional; reconsider inherited instructions. Apply these context-management principles without generalizing model-specific advice about reducing testing.
- [OpenAI: Custom Code Review rules for Codex](https://developers.openai.com/blog/custom-code-review-rules-for-codex): State consequential invariants, scope, and safe exceptions. Evaluate true violations, legitimate exceptions, and unrelated changes; leave mechanical checks to tools.
- [OpenAI: Testing Agent Skills Systematically with Evals](https://developers.openai.com/blog/eval-skills) (2026-01-22): Define observable success and inspect actions and artifacts. This supports evaluating behavioral prompt changes; it does not require the article's demo commands or a new evaluation framework for every edit.

## Documentation and Tests

- [Diataxis: Start here](https://www.diataxis.fr/start-here/) and [Diataxis as a guide to work](https://diataxis.fr/how-to-use-diataxis/): Review content against reader needs and improve it locally; the four information types do not require a directory template.
- [Google: Test Behavior, Not Implementation](https://testing.googleblog.com/2013/08/testing-on-toilet-test-behavior-not.html): Prefer behavior assertions while allowing necessary implementation checks. Treating contractual interactions as worth testing is this skill's practical interpretation.
- [Software Engineering at Google: Testing Overview](https://abseil.io/resources/swe-book/html/ch11.html): Control external state and nondeterminism. Its coverage discussion also explains why execution coverage cannot establish test quality; no Google-specific percentages or test-size rules are adopted. Retaining rare tests based on failure consequences is this skill's design choice.
