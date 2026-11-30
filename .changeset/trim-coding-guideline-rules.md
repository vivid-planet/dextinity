---
"@dextinity/agent-features": patch
---

Remove outdated and redundant content from the coding guideline rules

Agents no longer name normal branches `feature/…`, because the `naming` rule now says the prefix is reserved for protected feature branches.
The `postgresql` rule is merged into the `api-nestjs` rule. `install-agent-features` doesn't remove rules that no longer exist, so delete `coding-guidelines/postgresql.instructions.md` from `.agents/rules/`, `.claude/rules/`, `.cursor/rules/` and `.github/instructions/` after updating.
The `git` rule no longer covers deployment, and the `security`, `libraries`, `react` and `styling` rules no longer contain general principles that agents follow anyway or rules ESLint already enforces.
