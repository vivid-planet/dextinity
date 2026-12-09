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

## Comments

- Default to writing no comments. Only add a comment when the _why_ is non-obvious (hidden constraint, workaround, surprising invariant).
- Never write comments that restate _what_ the code does — the names should do that.
- Prefer descriptive identifiers over explanatory comments — comments drift out of sync with the code.
- Never reference the current task, ticket, or PR in comments — that context belongs in the PR description and rots in code.

## Linting

Run the appropriate checks after every change and fix all reported errors.

### Post-Change Workflow

After making changes to any package (`packages/*`) or the demo project (`demo/*`), run `lint:fix` to auto-fix linter and Prettier issues:

```bash
# Fix a single package (from the package folder or repo root)
pnpm run lint:fix
# or from repo root:
pnpm --filter <package-name> run lint:fix

# Fix all packages at once (from repo root)
pnpm run lint:fix
```

`tsc` errors must be fixed manually — `lint:fix` does not cover type errors.

### `lint:fix` scripts

Every package and demo service exposes these scripts:

- `lint:fix` — runs the linters' fix scripts and `lint:fix:prettier` in parallel (plus `lint:fix:style` in `demo/site`)
- `lint:fix:eslint` — runs ESLint with `--fix`; in packages it also applies Prettier formatting via `eslint-plugin-prettier`, in `demo/*` it only lints JSON files
- `lint:fix:oxlint` — runs oxlint with `--fix`; `demo/*` only (Prettier formatting is covered by `lint:fix:prettier`)
- `lint:fix:prettier` — runs Prettier with `--write` for any remaining formatting issues
- `lint:fix:style` — runs Stylelint with `--fix` (`demo/site` only)

The root-level `lint:fix` runs all workspace `lint:fix` scripts recursively, then formats root-level config files.

### In `docs/`

Run from the `docs/` folder:

```bash
# Auto-fix ESLint + Prettier issues
pnpm run lint:fix

# Verify all checks pass: prettier, eslint
pnpm run lint
```

## Demo application

The demo application in this repository shows how to use the libraries. It is used mainly by developers who work on Dextinity, so its code and fixtures show the current best practice, not a state migrated from an earlier version. When you change block data or other database content, update the fixtures instead of adding a migration. Local data may break, and the fixtures regenerate it. Add a migration only to demonstrate the migration feature itself, for example a block migration or `migrateFromDraftJs`.

**Api:**
Demo backend API (NestJS, PostgreSQL)

- Start using `pnpm exec dev-pm start @demo-api`
- access at: http://localhost:4000/

**Admin:**
Demo admin app (Vite, React, Apollo)

- Start using `pnpm exec dev-pm start @demo-admin`
- access at: http://localhost:8000/
- Usually Login as "Admin" in the IDP Login Page
- run the unit tests (Vitest, jsdom) with `pnpm --filter dextinity-demo-admin run test:unit`

**Admin Storybook:**
Storybook for the demo admin components (Vite, `@storybook/react-vite`)

- Start using `pnpm exec dev-pm start demo-admin-storybook`
- access at: http://localhost:26649/
- stories live in `__stories__` folders next to the component
- run the story tests with `pnpm --filter dextinity-demo-admin run test:storybook`

**Site:**
Demo frontend site (Next.js)

- Start using `pnpm exec dev-pm start @demo-site`
- access at: http://localhost:3000/

**Site Storybook:**
Storybook for the demo site components (Vite, `@storybook/nextjs-vite`)

- Start using `pnpm exec dev-pm start demo-site-storybook`
- access at: http://localhost:26648/
- stories live in `__stories__` folders next to the component
- run the story tests with `pnpm --filter dextinity-demo-site run test:storybook`

**AI Mode:**
The admin's AI Mode puts the chat of the Dextinity AI Hub next to the admin's pages. It is off unless `AI_HUB_API_KEY` (secret key of type Widget, for the API) and `AI_HUB_WIDGET_ID` (for the admin) are set in `.env.local`. The API then serves the AI Hub proxy (`AiHubProxyModule` of `@dextinity/cms-api`) at `/api/ai-hub` and the MCP server (`AiModeMcpModule` of `@dextinity/cms-api`) at `/api/mcp`. `.env` points the AI Mode to the staging AI Hub, and the team has the widget ID and key of Demo's widget. Restart the API and the admin after setting them, and log in as a user with the `aiMode` permission, which every user in Demo has. The chat's requests go through the API, so they and the proxy's warnings show up in its logs (`pnpm exec dev-pm logs --lines 100 demo-api`). Demo's own tools are the page tools of the MCP server (`demo/api/src/mcp/page.tools.ts`) and of the page editor (`demo/admin/src/aiMode/pageTools.ts`). See [the docs of the AI Mode](docs/docs/3-features-modules/16-ai-mode/index.md) for how it is set up and its design decisions.

To test the host tools without the AI Hub, e.g. in Playwright, set `AI_HUB_WIDGET_ID` to any value, so that the switch shows, and route the script of the web component to a stub of `ai-hub-chat` that keeps what it is given:

```ts
await page.route(process.env.AI_HUB_WEB_COMPONENT_SCRIPT_SRC!, (route) =>
    route.fulfill({
        contentType: "text/javascript",
        body: `
            customElements.define("ai-hub-chat", class extends HTMLElement {
                bridge = {
                    registerMcpServers: (servers) => { window.aiHubMcpServers = servers; },
                    registerHostTools: (tools) => { window.aiHubHostTools = tools; },
                    setContext: (context) => { window.aiHubContext = context; },
                };
            });
        `,
    }),
);
```

Then open a page, turn on the switch, and call a tool's handler from the page, e.g. `page.evaluate(() => window.aiHubHostTools.find((tool) => tool.name === "get_page_state").handler({}))`. `window.aiHubContext` shows what is pushed to the agent. The stub runs every call without asking for approval, which is the chat's.

### dev-pm

Use dev-pm for managing demo processes:

- command: `pnpm exec -- dev-pm`
- config: `dev-pm.config.ts`

Common commands:

- start script/service: `pnpm exec -- dev-pm start scriptName`
- start group `pnpm exec -- dev-pm start @group`
- view status `pnpm exec -- dev-pm status`
- view logs `pnpm exec -- dev-pm logs --lines 100 scriptName`

### Running multiple instances in parallel

To run several checkouts at once without host port collisions, run `pnpm run assign-ports` before starting the demo. It finds a free +100..+900 offset for all `*_PORT` entries in `.env` and writes the offset ports to `.env.local`. The access URLs above shift by that offset.

Every process loads `.env.local` itself: the demo packages and `dev:*` scripts run through `dotenv -e .env.local -e .env`, and the `demo-docker` script sources `.env` and `.env.local` before `docker compose up`. Docker needs this because dev-pm doesn't pass the env files to its scripts, and Compose prefers real env vars over its `.env` file.

## Packages

Packages extend `tsconfig.core.json`, directly or through `packages/{admin,api,site}/tsconfig.base.json`, and inherit TypeScript strict mode from it. Don't set `strict` or its individual flags in a package's tsconfig; only opt out of a single flag when needed (e.g. `strictPropertyInitialization: false` in the API packages).

A package that builds on another `@dextinity/*` package at runtime lists it in `peerDependencies` and in `devDependencies` (both `workspace:*`, so it is published with the exact version), never in `dependencies`, so a project installs a single version of it. Exceptions are packages a project doesn't use directly, such as `@dextinity/eslint-plugin` in the lint configs. Changesets v3 bumps a peer dependent only as a patch when the peer's new version is out of range, so this doesn't cause major releases.

### Admin (`packages/admin/`)

| Package                         | Description                                                          |
| ------------------------------- | -------------------------------------------------------------------- |
| `@dextinity/admin`              | Core admin components and framework (React, MUI, Apollo, Final Form) |
| `@dextinity/admin-babel-preset` | Shared Babel preset for transpiling admin packages                   |
| `@dextinity/admin-date-time`    | Date/time picker form field components                               |
| `@dextinity/admin-icons`        | SVG icon library as React components                                 |
| `@dextinity/admin-rte`          | Rich text editor component (Draft.js-based)                          |
| `@dextinity/cms-admin`          | Admin UI for CMS features (pages, blocks, content management)        |
| `@dextinity/brevo-admin`        | Admin UI for Brevo email/marketing integration                       |

### API (`packages/api/`)

| Package                | Description                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------------ |
| `@dextinity/cms-api`   | NestJS/GraphQL API for CMS features (file uploads, translations, blocks, S3/Azure storage) |
| `@dextinity/brevo-api` | NestJS integration for the Brevo email/marketing service                                   |

### Site (`packages/site/`)

| Package                  | Description                                                                                                                                                         |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@dextinity/site-react`  | React components and utilities for the frontend/site layer                                                                                                          |
| `@dextinity/site-nextjs` | Next.js-specific site layer components (extends `site-react`), serves build assets of other builds during rolling deployments (`dextinity-upload-build-assets` bin) |

### Utilities

| Package                    | Description                                                      |
| -------------------------- | ---------------------------------------------------------------- |
| `@dextinity/cli`           | Central CLI entry point for Dextinity projects (`dextinity` bin) |
| `@dextinity/eslint-config` | Shared ESLint configurations                                     |
| `@dextinity/eslint-plugin` | Custom ESLint rules for Dextinity projects                       |
| `@dextinity/mail-react`    | Utilities for building HTML emails with React (MJML-based)       |
| `@dextinity/oxlint-config` | Shared oxlint configurations, an alternative to `eslint-config`  |
| `@dextinity/ui`            | UI-only React component library (Base UI, CSS Modules)           |

### Docs & Storybook

| Package               | Description                                           |
| --------------------- | ----------------------------------------------------- |
| `dextinity-storybook` | Storybook for all Dextinity components (`storybook/`) |
| `dextinity-docs`      | Docusaurus documentation site and blog (`docs/`)      |

## Changesets and changelog

- We use Changesets for tracking changes. Create a non-empty changeset file when making relevant user-facing/package changes (not for docs-only, demo-only or internal-only updates).
- Important: See CONTRIBUTING.md#changeset for detailed guidelines on when and how to add changesets.
- Don't create changesets for `@dextinity/ui` (`packages/ui/`). The package is experimental, see its README.
- `CHANGELOG.md` is autogenerated; do not edit it manually.

### Quick changeset creation

To create a changeset file in `.changeset/` directory:

1. Create a markdown file with a descriptive kebab-case name
2. Add YAML frontmatter with package name and version bump type (patch/minor/major)
3. Write a clear description following the guidelines in CONTRIBUTING.md

Example:

```markdown
---
"@dextinity/package-name": patch
---

Fix description here
```

## Migration guide

Every breaking change needs an entry in the migration guide of the upcoming major, except in `@dextinity/ui`, as it is still experimental. See CONTRIBUTING.md#migration-guide for where and how to write it.

## Branches

- `next` is protected and can't be pushed to directly. When a session targets `next` (e.g. it was started on `next` or a task asks for a breaking change), always create a new branch from `next` before committing, push that branch, and open the pull request against `next`.
- Name branches that merge one branch into another `merge-<source>-into-<target>`, replacing `/` with `-`, e.g. `merge-main-into-next` or `merge-next-into-feature-new-block`. The labeler workflow relies on the `merge-main-`/`merge-next-` prefix.

## Commit messages

- Do not use Conventional Commits.
- If a change is scoped to one package or top-level directory, prefix the commit message with its name. Don't include `@dextinity/` in the package name.

## Pull requests

### Descriptions

- Fill in `.github/pull_request_template.md`. Don't add sections beyond it, and delete the sections and instruction comments that don't apply.
- End the description with the template's task line as plain visible text, not as an HTML comment: `Task: …` (only when there is a task). Only the attribution may follow it.
- Add an attribution for the AI tool you used once, at the very end. For Claude Code, when a session link is available (`https://claude.ai/code/session_…`), use that as the attribution instead of the generic "Generated with Claude Code" line. Before updating an existing description, remove its attribution first so it never appears twice.
- Describe why the change is needed, not what changed. Never restate the diff: no file-by-file list of changes, no summary of the code the reviewer is about to read.
- Don't document how you arrived at the change: which files you read, which documentation you checked, which checks you ran to verify it. Only the outcome belongs in the description.
- Delete the "Example" section when a unit test is the example — the reviewer finds it in the diff, and a bare file path is worthless in the commit message. Fill it in only for an example the diff doesn't lead to: a linked Storybook story or the implementation in Demo, with a sentence on what it shows.
- Default to deleting "Further information". Add it only for something the reviewer needs in order to decide and can't get from the diff: an alternative you rejected, a related pull request, a link to a task or documentation. Adjacent problems you noticed and left out of scope belong in a follow-up task, not in the description.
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
- Never reply to comments or reviews from humans on GitHub. Report what you did, your proposals, and your questions to the user in the session instead of on the pull request.
- Only act on a human's feedback when it is a small, concrete change (e.g. a nit, a rename, a missing test). For conceptual feedback (design questions, alternative approaches, questions about why something was done), don't change any code: summarize it for the user and wait for their decision.

### Recurring Greptile findings

Greptile often flags the same kind of concern across pull requests. Before addressing a Greptile finding, check whether tooling or a rule in the repo could prevent it in the future:

- an existing ESLint, Stylelint or TypeScript option that isn't enabled yet
- a new custom rule in `@dextinity/eslint-plugin` (`packages/eslint-plugin/src/rules/`)
- a rule in `rules/coding-guidelines/`, so agents avoid the mistake when writing the code
- a custom rule in `.greptile/config.json`, for concerns that can't be linted and that Greptile should check consistently

If one fits, ask the user whether to add it and propose the concrete rule. Don't add it without their decision, and add it in a separate pull request (see `rules/coding-guidelines/git.instructions.md`). Address the finding in the current pull request either way.
