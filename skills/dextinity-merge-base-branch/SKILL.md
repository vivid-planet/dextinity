---
name: dextinity-merge-base-branch
description: Merging a base branch into a long-lived branch of the Dextinity repository through a pull request — `main` into `next`, or `main` or `next` into a `feature/…` branch. Covers the merge branch, conflict resolution, regenerating generated files, finding breakage that merged without conflicts, and the pull request. Use when asked to merge, sync or update `next` or a feature branch with its base, e.g. "merge next into feature/admin-ai-mode" or "bring next up to date with main".
metadata:
    internal: true
---

# Merging a base branch into a long-lived branch

The long-lived branches of this repository fall behind their base branch:

- `next` (the upcoming major) is based on `main`.
- A `feature/…` branch is based on `main` or `next`, whichever it will be merged into. If you don't know which, ask the user.

`next` and `feature/…` branches are protected. Bring the base branch in through a merge branch and a pull request, never by pushing to the target directly.

In this skill, **source** is the base branch you merge from and **target** is the long-lived branch you merge into.

## 1. Create the merge branch

Name it `merge-<source>-into-<target>`, replacing `/` with `-`, e.g. `merge-main-into-next` or `merge-next-into-feature-admin-ai-mode`. The labeler workflow relies on the `merge-main-`/`merge-next-` prefix. If a branch with that name still exists on `origin`, append a counter: `merge-next-into-feature-admin-ai-mode-2`.

Work with the remote branches, so a stale local branch can't end up in the merge:

```bash
git fetch origin <source> <target>
git switch -c merge-<source>-into-<target> origin/<target>
git merge --no-ff origin/<source> -m "Merge <source> into <target>"
```

Also fast-forward the local source and target branches, so they don't stay behind:

```bash
git fetch origin <source>:<source> <target>:<target>
```

It refuses to update a branch that is checked out or has commits that aren't on `origin`. That doesn't affect the merge: leave such a branch as it is, and tell the user it wasn't updated.

Merge, don't rebase, and never squash: the merge commit must reach the target as it is, otherwise git doesn't know the source was merged and the next merge brings the same conflicts again.

## 2. Resolve conflicts

Each side's intent must survive the merge. When the two sides do the same thing differently, follow the side that is further ahead:

- **`main` into `next`**: `next` wins on conventions. Dependency bumps from `main` keep `next`'s major versions. Dependencies that `next` removed stay removed. Code that `main` added is ported to `next`'s APIs and conventions, e.g. ESM imports or renamed exports. Package versions and changelogs depend on whether `next` has beta releases enabled:
    - Without `.changeset/pre.json` on `next`, versions in `package.json` files and `CHANGELOG.md` files come from `main`, because only `main` releases.
    - With `.changeset/pre.json` on `next` (Changesets pre-release mode), `next` releases betas: keep `next`'s versions (e.g. `11.0.0-beta.2`) and `.changeset/pre.json`. In `CHANGELOG.md` files, keep `next`'s beta entries at the top and add `main`'s new release entries below them, ordered by version. A beta release moves the changesets it used to `.changeset/pre/`, which becomes the changelog of the major when `next` leaves pre-release mode. Delete the ones that `main` released, so the major's changelog doesn't list them again.
- **Files that one side deleted**: a file in a package or directory that the other side removed stays deleted, also when it was changed on the side that kept it.
- **`main` or `next` into a `feature/…` branch**: the source wins on everything outside the feature. The feature's own code is adapted to the source's changes, e.g. a renamed API, a moved file or a new convention.

Hunks where one side only changed the formatting, e.g. `main` putting each sentence of the docs on its own line, keep the other side's content in the new format. Compare both sides with the merge base (`git merge-base origin/<source> origin/<target>`) to find out which side changed the content.

When both sides changed the imports of a file, e.g. the target added `.js` extensions and the source imports a moved module, don't keep only one side's import block. Port the source's new and changed imports into the target's block, then check that every identifier the file uses is imported.

Don't resolve generated files by hand, regenerate them (see step 3). Take the target's version to get rid of the conflict markers first:

```bash
git checkout --ours -- pnpm-lock.yaml
```

If a conflict can only be resolved by redesigning part of the target, e.g. the source rewrote an API the feature is built on, stop and ask the user before changing it.

Commit the resolved merge with `git commit --no-edit --no-verify`. The pre-commit hook would run lint-staged on every file the merge touched, which fails before the packages are built; step 4 runs the checks instead. Before you commit, make sure the resolutions are staged: `git status` must not list files as modified but unstaged.

## 3. Regenerate generated files

After resolving the `package.json` files, run `pnpm install` to update `pnpm-lock.yaml`. Build the packages you need, then regenerate whatever the merge touched:

| Generated file                                    | Command                                                                                               |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `packages/api/cms-api/schema.gql`                 | `pnpm --filter @dextinity/cms-api run generate-schema`                                                |
| `packages/api/cms-api/block-meta.json`            | `pnpm --filter @dextinity/cms-api run generate-block-meta`                                            |
| `demo/api/src/**/generated/`                      | `pnpm --filter dextinity-demo-api run api-generator`                                                  |
| `demo/api/schema.gql`, `demo/api/block-meta.json` | `pnpm --filter dextinity-demo-api run console --help`                                                 |
| `demo/admin/src/**/generated/`                    | `pnpm --filter dextinity-demo-admin run admin-generator`                                              |
| GraphQL and block types in demo admin and site    | `pnpm --filter <demo package> run gql:types`, `pnpm --filter <demo package> run generate-block-types` |

Skip a row when the target doesn't have its script, e.g. the generators, which `next` removed.

Commit regenerated files separately from the merge, prefixed with the package name, e.g. `cms-api: Regenerate schema`.

## 4. Find breakage that merged without conflicts

Git only reports lines both sides changed. The target's own changes can still break on the source's changes, so look at what the source changed since the last merge:

```bash
git diff --stat origin/<target>...origin/<source>
```

Check the target's own code against these kinds of changes in the source:

- renamed or removed exports, props, options and secrets, e.g. a renamed workflow secret
- moved or renamed files and new file conventions, e.g. development stories moving to `*.dev.stories.tsx`
- changed module wiring, e.g. a guard that now needs a service from a module the target's test apps don't import
- new lint rules that the target's code violates

Then build the affected packages and run their `lint` (includes `tsc`) and tests. Fix what fails in separate commits on top of the merge. Don't amend the merge commit after you pushed it.

## 5. Changesets and migration guide

- Keep the changesets of both sides. A changeset that the source deleted by releasing it stays deleted.
- Don't add a changeset or a migration guide entry for the merge itself. Add one only for a change you had to make that is user-facing in its own right, which is rare.

## 6. Open the pull request

Push the branch and open the pull request against the target:

- Title: `Merge <source> into <target>`.
- Add the `skip-greptile-review` label when creating it.
- Description: one sentence on why, then only the resolutions that needed a decision, so the reviewer can check them: which side a conflict followed and why, and what you changed to fix breakage from step 4. Leave out conflicts that resolved mechanically and regenerated files.
- Follow the pull request rules in `AGENTS.md` for everything else.

The pull request must be merged with a merge commit, not squashed.
