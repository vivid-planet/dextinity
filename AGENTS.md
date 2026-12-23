# Agent Instructions

## Keeping This File Up to Date

When making changes that affect project structure, commands, architecture, ports, conventions, or configuration, update the relevant section of this file to reflect the new state. This includes:

- Adding or removing packages or demo services
- Changing commands or scripts
- Introducing new patterns or conventions
- Modifying ports, environment files, or Docker services
- Updating tooling or linting configuration

## Local Usage (IDE / CLI)

- you can expect setup is already done: all dependencies are installed and builds are done
- when making changes, affected packages need to be built, except the build watcher process is running (managed by dev-pm)
- services can be started by dev-pm

## Cloud / Web Usage (Fresh Clone)

When running in the cloud/web environment and repo is cloned from scratch, if required you can:

1. Install dependencies (**only** run if not yet done by eg. pipeline setup, check if `node_modules` exists)
    - `NODE_USE_ENV_PROXY=1 ./install.sh`
    - The demo translations (`demo/*/lang/`) are cloned by `intl:compile` when they're missing, which `build`, `lint` and starting the demo run. To pull the latest translations, run `pnpm --dir demo/<admin|api|site> run intl:update`.
2. Run build for packages you are working on (**only** run if build file doesn't exist yet, check if `lib` exists in package)
    - `pnpm --recursive --filter '<package-name>' run build`

**If Docker is available:**

- You can start the full demo application using dev-pm and access it at localhost. Do **not** use docker compose directly, always use dev-pm and start `demo-docker`.

**If Docker is not available:**

- You cannot start the full demo application

When making changes to demo api, either start the api and verify it's running or at least run `pnpm run console --help` to verify AppModule is configured correctly and schema.gql/block-meta.json regenerates.

## Linting

After every change to a package or demo service, run `pnpm --filter <package-name> run lint:fix` (or `pnpm run lint:fix` in the repo root for all packages) and fix all remaining errors. `tsc` errors must be fixed manually — `lint:fix` does not cover type errors.

## Demo application

The demo application in this repository shows how to use the libraries. It is used mainly by developers who work on Dextinity, so its code and fixtures show the current best practice, not a state migrated from an earlier version. When you change block data or other database content, update the fixtures instead of adding a migration. Local data may break, and the fixtures regenerate it. Add a migration only to demonstrate the migration feature itself, for example a block migration or `migrateFromDraftJs`.

Start services with `pnpm exec dev-pm start <name>` (see the `dev-pm` skill):

| Service                                   | dev-pm name            | URL                     |
| ----------------------------------------- | ---------------------- | ----------------------- |
| API (NestJS, PostgreSQL)                  | `@demo-api`            | http://localhost:4000/  |
| Admin (Vite, React, Apollo)               | `@demo-admin`          | http://localhost:8000/  |
| Site (Next.js)                            | `@demo-site`           | http://localhost:3000/  |
| Admin Storybook (`@storybook/react-vite`) | `demo-admin-storybook` | http://localhost:26649/ |
| Site Storybook (`@storybook/nextjs-vite`) | `demo-site-storybook`  | http://localhost:26648/ |

- In the admin, usually log in as "Admin" on the IDP login page.
- Stories live in `__stories__` folders next to the component.
- The admin's AI Mode is off unless `AI_HUB_API_KEY` and `AI_HUB_WIDGET_ID` are set in `.env.local`. See [the docs](docs/docs/3-features-modules/16-ai-mode/index.md) for how it is set up, and [Testing](docs/docs/3-features-modules/16-ai-mode/4-how-it-works.md#testing) for how to test it in Demo.

### Running multiple instances in parallel

To run several checkouts at once without host port collisions, run `pnpm run assign-ports` before starting the demo. It writes offset ports to `.env.local`; the URLs above shift by that offset.

## Packages

Packages live in `packages/admin/`, `packages/api/`, `packages/site/` and `packages/` (utilities such as `cli`, `eslint-config`, `oxlint-config`, `eslint-plugin`, `mail-react`, `ui`). Storybook for all Dextinity components is in `storybook/`, the Docusaurus docs in `docs/`. Non-obvious details:

- `@dextinity/site-nextjs` serves build assets of other builds during rolling deployments (`dextinity-upload-build-assets` bin).
- CLI: `dextinity` (`@dextinity/cli`).
- Packages extend `tsconfig.core.json`, directly or through `packages/{admin,api,site}/tsconfig.base.json`, and inherit TypeScript strict mode from it. Don't set `strict` or its individual flags in a package's tsconfig; only opt out of a single flag when needed (e.g. `strictPropertyInitialization: false` in the API packages).
- A package that builds on another `@dextinity/*` package at runtime lists it in `peerDependencies` and in `devDependencies` (both `workspace:*`, so it is published with the exact version), never in `dependencies`, so a project installs a single version of it. Exceptions are packages a project doesn't use directly, such as `@dextinity/eslint-plugin` in the lint configs. Changesets v3 bumps a peer dependent only as a patch when the peer's new version is out of range, so this doesn't cause major releases.

## Documentation

Code and its documentation change in the same pull request. When you add, rename, remove or change the behavior of an API, prop, option, default value, command or file path, search for it outside the code and update every match:

```bash
grep -rn "<identifier>" docs/docs skills rules demo storybook
```

Where documentation lives:

- `docs/docs/`: features, guides and admin components for people using Dextinity. Exclude the migration guides of released majors in `docs/docs/7-migration-guide/`, which describe the state of their version.
- `skills/` and `rules/`: skills and rules that AI agents in Dextinity projects follow, published with `@dextinity/agent-features`. Agents copy their code examples, so an outdated example produces broken code in projects. Changes need a changeset for `@dextinity/agent-features`.
- `docs/docs/11-agent-skills/`: describes the skills in `skills/`. Update it when a skill's scope or output changes.
- `rules/coding-guidelines/` and `docs/docs/9-coding-guidelines/`: the same coding guidelines, once for agents and once for people. A change to one needs the matching change in the other.
- `AGENTS.md`: see [Keeping This File Up to Date](#keeping-this-file-up-to-date).

When writing or changing documentation:

- Check every identifier, prop, option and command against the code. Don't write them from memory.
- Don't copy details the reader finds in the code, Storybook or the generated API types, such as complete prop lists or default values. Copies go out of date without anyone noticing. Link to the source instead.
- Describe the current state. Don't describe how it was before the change; that belongs in the changeset or the migration guide.

## Changesets, changelog and migration guide

- Add a changeset for user-facing package changes, following CONTRIBUTING.md#changeset. `CHANGELOG.md` is autogenerated; do not edit it.
- Every breaking change needs an entry in the migration guide of the upcoming major, following CONTRIBUTING.md#migration-guide.
- `@dextinity/ui` (`packages/ui/`) is experimental, see its README: it gets neither changesets nor migration guide entries.

## Branches

- `next` is protected and can't be pushed to directly. When a session targets `next` (e.g. it was started on `next` or a task asks for a breaking change), always create a new branch from `next` before committing, push that branch, and open the pull request against `next`.
- Name branches that merge one branch into another `merge-<source>-into-<target>`, replacing `/` with `-`, e.g. `merge-main-into-next` or `merge-next-into-feature-new-block`. The labeler workflow relies on the `merge-main-`/`merge-next-` prefix.
- To merge `main` into `next`, or `main` or `next` into a `feature/…` branch, follow the `dextinity-merge-base-branch` skill.

## Commit messages

- Do not use Conventional Commits.
- If a change is scoped to one package or top-level directory, prefix the commit message with its name. Don't include `@dextinity/` in the package name.

## Pull requests

### Descriptions

- Fill in `.github/pull_request_template.md`. Don't add sections beyond it, and delete the sections and instruction comments that don't apply.
- Put the template's task line as plain visible text, not as an HTML comment, as the last line of "Further information": `Task: …` (only when there is a task). Only the attribution may follow it.
- Add an attribution for the AI tool you used once, at the very end. For Claude Code, when a session link is available (`https://claude.ai/code/session_…`), use that as the attribution instead of the generic "Generated with Claude Code" line. Before updating an existing description, remove its attribution first so it never appears twice.
- Describe why the change is needed, not what changed. Never restate the diff: no file-by-file list of changes, no summary of the code the reviewer is about to read.
- Don't document how you arrived at the change: which files you read, which documentation you checked, which checks you ran to verify it. Only the outcome belongs in the description.
- Delete the "Example" section when a unit test is the example — the reviewer finds it in the diff, and a bare file path is worthless in the commit message. Fill it in only for an example the diff doesn't lead to: a linked Storybook story or the implementation in Demo, with a sentence on what it shows.
- Keep "Further information" for the task line, and delete it when there is no task and nothing else for it. Add more only for something the reviewer needs in order to decide and can't get from the diff: an alternative you rejected, a related pull request, a link to documentation. Adjacent problems you noticed and left out of scope belong in a follow-up task, not in the description.
- Keep the length proportional to the change. A one-line fix gets a paragraph, not a report.
- The description becomes the message of the squashed commit. See CONTRIBUTING.md#pull-requests.
- After opening a pull request, always check its description and rewrite it to follow these rules, also when the pull request was created by a tool or UI that generated the description.

### Labels

- When opening a pull request from a feature branch (`feature/…`) or a `merge-main-…`/`merge-next-…` branch, add the `skip-greptile-review` label when creating it. The labeler workflow sets it as well, but may run after Greptile has already started its review.

### Watching

- After opening a pull request, always start watching it without asking, unless the user explicitly said not to.

### Comments

- When watching or driving a pull request, reply on GitHub only to comments and reviews from bots (e.g. Greptile, Claude Code Review, lint bots). Bot accounts end in `[bot]` or are review/CI tools.
- Reply to each bot finding exactly once. Reply in the finding's review thread. Post a top-level comment only for findings that have no thread, e.g. Greptile's comments outside the diff in its summary. Never also post a top-level comment for a finding you already replied to in its thread.
- Never post a comment explaining why a check fails. The reviewer sees the failure and its log in the GitHub UI, and a comment quoting the log may expose internals.
- Never reply to comments or reviews from humans on GitHub. Report what you did, your proposals, and your questions to the user in the session instead of on the pull request.
- Only act on a human's feedback when it is a small, concrete change (e.g. a nit, a rename, a missing test). For conceptual feedback (design questions, alternative approaches, questions about why something was done), don't change any code: summarize it for the user and wait for their decision.

### Recurring Greptile findings

Greptile often flags the same kind of concern across pull requests. Before addressing a Greptile finding, check whether tooling or a rule in the repo could prevent it in the future:

- an existing ESLint, Stylelint or TypeScript option that isn't enabled yet
- a new custom rule in `@dextinity/eslint-plugin` (`packages/eslint-plugin/src/rules/`)
- a rule in `rules/coding-guidelines/`, so agents avoid the mistake when writing the code
- a custom rule in `.greptile/config.json`, for concerns that can't be linted and that Greptile should check consistently

If one fits, ask the user whether to add it and propose the concrete rule. Don't add it without their decision, and add it in a separate pull request (see `rules/coding-guidelines/git.instructions.md`). Address the finding in the current pull request either way.
