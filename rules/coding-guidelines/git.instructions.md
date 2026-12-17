---
description: Git, commit, PR, and changeset conventions for this repo
applyTo: "**"
alwaysApply: false
---

# Git Rules

## Pull requests

- One PR per change (feature, fix, or refactor).
  Never combine unrelated tasks (e.g. bugfix + new feature) in one PR, not even as a separate commit.
  Open a follow-up PR instead.
- Keep PRs as small as possible.
  Avoid unnecessary new dependencies.
- Don't write in the PR description what the reader can get from the diff: no code copied from it, no account of how the code changes.
  A usage example of a new API is fine.

## Commits

- Write commit messages in English, in the imperative, starting with a capital letter: `Add margin to footer` (not `Added margin` or `fix`).
- Explain **what** and **why**, not **how**: `Add margin to nav items to prevent them from overlapping the logo`.
- Don't write in the commit body what the reader can get from the diff: no code copied from it, no account of how the code changes.
  A usage example of a new API is fine.
- Never leave vague messages like `fix`, `polish`, `wip`, `another try` in a branch that is merged without squashing.
- Put codemod or CRUD-generator output in its own commit so reviewers can skip it.
- Don't split changes to `api`, `admin`, and `site` that belong to one change into separate commits.

## Merging

- If the `main` pipeline is red, don't merge anything that doesn't help fix it.
- Merge only when all reviewers approved and all concerns are resolved.
- Squash-merge by default.
  A PR with a messy commit history must be squashed.
- Never squash-merge a `feature/` branch.
  To resolve its conflicts with `main`, merge `main` into a new branch and open a new PR for it.

## Reviews

- The reviewer resolves their own concerns, except obvious ones like typos.
- Prefix optional suggestions with `OPT:`, `Note:` or `Nit:`.

## Branches

- Use the `feature/` prefix only for a long-lived branch that collects several PRs for one feature.
  Such a branch is protected, so changes reach it through normal branches and PRs that target it.
  Never use the prefix for any other branch.

## Stacked pull requests

A stacked PR targets the branch of another open PR (its parent) instead of `main` or a `feature/` branch.

- When the parent PR merges, rebase the stacked branch onto the parent's target branch.
  Because the parent was squash-merged, its original commits are still in the stacked branch, and merging the target into the stacked branch would bring the parent's changes in twice and cause conflicts.
  Drop them with `git rebase --onto origin/<target> <last parent commit>`, so only the stacked PR's own commits remain.
  The last parent commit is the commit in the stacked branch just before its own first commit.
  Don't use the parent's final commit, because the parent may have been amended or rebased after the stacked branch was created.
- Push the rebased branch with `git push --force-with-lease`.
  This is the one case where force-pushing a branch with an open PR is expected.
- Set the stacked PR's base to the parent's target branch if GitHub didn't change it when the parent branch was deleted.
- Rebase a stacked branch only if you created it.
  If someone else did, tell them the parent merged instead of rebasing it.
- Never rebase a `feature/` or `merge-…` branch.
  These are merged without squashing, so their history must stay as it is.
