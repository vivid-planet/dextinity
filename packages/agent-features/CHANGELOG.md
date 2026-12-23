# @comet/agent-features

## 11.0.0-beta.1

### Minor Changes

- 9575247: Add the `dextinity-action-log` skill, which adds the action log to an entity in the API and the admin
- 8e8a007: Use `createTipTapRichTextBlock` instead of the deprecated `createRichTextBlock` in the `dextinity-block` skill

    The skill now creates rich text blocks with the same options in the API and the admin, renders them with `renderTipTapRichText` in the site, and writes TipTap content in fixtures and migrations.

### Patch Changes

- 142b5fe: Add `ActionLogMenuItem` and `ActionLogDialogProvider` to the `dextinity-action-log` skill
- b4680cf: Add a rule to the general coding guidelines to never refer to the current task, ticket, or pull request in a code comment
- c7f039f: Explain in the `dextinity-block` skill why a migration types a new field as `unknown` instead of as its default value
- 0735fb0: Remove the repeated naming table from `references/admin-patterns.md` of the `dextinity-block` skill
- 50d165a: Remove the repeated naming table from `references/site-patterns.md` of the `dextinity-block` skill
- c74f41a: Remove the internal `design-workspace` skill

## 11.0.0-beta.0

### Major Changes

- 8ccf07d: Remove the `dev-pm` skill

    The skill now ships with `dev-process-manager` itself, so it stays in sync with the tool it documents.

    **Breaking changes**

    Update `dev-process-manager` to at least `4.1.0` to keep the skill, then reinstall the agent features:

    ```sh
    npm install --save-dev dev-process-manager@^4.1.0
    npx @dextinity/cli install-agent-features
    ```

    `install-agent-features` discovers the skill in `node_modules/dev-process-manager/skills/` and symlinks it into `.agents/skills/` and `.claude/skills/` as before.

    If you don't update `dev-process-manager`, remove the stale copy so agents don't load an outdated version:

    ```sh
    rm -rf .agents/skills/dev-pm .claude/skills/dev-pm
    ```

- 7c4f8db: Require Node 24.15 or newer

    Update the Node version of your project to 24.15 or newer, for example in `.nvmrc`, Dockerfiles and the CI configuration.

### Patch Changes

- a39e293: Use camelCase enum values in the `dextinity-api-graphql` and `dextinity-admin-enum` skills

    The skills generated enums with PascalCase or UPPER_CASE values, which contradicts the TypeScript coding guideline.

- a42d5ae: Link the migration decision matrix in the `dextinity-block` skill
- 3915159: Link the registration patterns in Step 6 of the `dextinity-block` skill
- cf97b10: Remove the repeated naming table from `references/api-patterns.md` of the `dextinity-block` skill. Its rules stay in the naming conventions of the skill and in the TypeScript coding rule.
- 16573e1: Remove the change classification table from the editing workflow of the `dextinity-block` skill
- 2228faa: Suggest adding the `dextinity-mail-react` MCP server to the project's `.mcp.json` in the `dextinity-mail-react` skill
- 7059b1b: Remove the rule about relative imports from the TypeScript rule

    The ESLint rule `@dextinity/no-other-module-relative-import` checks import paths.
    The removed rule asked for `@src/…` imports that the ESLint rule doesn't require, so agents and review bots reported relative imports such as `../entities/product.entity` within a module.

- 9b0f18d: Point the `dextinity-major-migration` skill to the Demo instead of the Starter as the reference project

    The Starter moved to an internal repository, so agents can't reach it anymore.

- f13b562: Remove outdated and redundant content from the coding guideline rules

    Agents no longer name normal branches `feature/…`, because the `naming` rule now says the prefix is reserved for protected feature branches.
    The `postgresql` rule is merged into the `api-nestjs` rule. `install-agent-features` doesn't remove rules that no longer exist, so delete `coding-guidelines/postgresql.instructions.md` from `.agents/rules/`, `.claude/rules/`, `.cursor/rules/` and `.github/instructions/` after updating.
    The `git` rule no longer covers deployment, and the `security`, `libraries`, `react` and `styling` rules no longer contain general principles that agents follow anyway or rules ESLint already enforces.

## 10.17.0

### Patch Changes

- a39e293: Use camelCase enum values in the `dextinity-api-graphql` and `dextinity-admin-enum` skills

    The skills generated enums with PascalCase or UPPER_CASE values, which contradicts the TypeScript coding guideline.

- a42d5ae: Link the migration decision matrix in the `dextinity-block` skill
- 3915159: Link the registration patterns in Step 6 of the `dextinity-block` skill
- cf97b10: Remove the repeated naming table from `references/api-patterns.md` of the `dextinity-block` skill. Its rules stay in the naming conventions of the skill and in the TypeScript coding rule.
- 16573e1: Remove the change classification table from the editing workflow of the `dextinity-block` skill
- 2228faa: Suggest adding the `dextinity-mail-react` MCP server to the project's `.mcp.json` in the `dextinity-mail-react` skill
- 7059b1b: Remove the rule about relative imports from the TypeScript rule

    The ESLint rule `@dextinity/no-other-module-relative-import` checks import paths.
    The removed rule asked for `@src/…` imports that the ESLint rule doesn't require, so agents and review bots reported relative imports such as `../entities/product.entity` within a module.

- 9b0f18d: Point the `dextinity-major-migration` skill to the Demo instead of the Starter as the reference project

    The Starter moved to an internal repository, so agents can't reach it anymore.

- f13b562: Remove outdated and redundant content from the coding guideline rules

    Agents no longer name normal branches `feature/…`, because the `naming` rule now says the prefix is reserved for protected feature branches.
    The `postgresql` rule is merged into the `api-nestjs` rule. `install-agent-features` doesn't remove rules that no longer exist, so delete `coding-guidelines/postgresql.instructions.md` from `.agents/rules/`, `.claude/rules/`, `.cursor/rules/` and `.github/instructions/` after updating.
    The `git` rule no longer covers deployment, and the `security`, `libraries`, `react` and `styling` rules no longer contain general principles that agents follow anyway or rules ESLint already enforces.

## 10.16.0

### Minor Changes

- aa7c8fc: Add skills for generating CRUD features

    `dextinity-crud` generates the API and admin UI for an entity from a short description. It shows a plan first, then uses the other new skills, which also work on their own:

    - `dextinity-api-graphql`: GraphQL resolver, DTOs and permission for a MikroORM entity, in the style of `api-generator`
    - `dextinity-admin-enum`: translated labels, chips and form fields for GraphQL enums
    - `dextinity-admin-datagrid`: server-side DataGrid with filtering, sorting, search and pagination
    - `dextinity-admin-form`: Final Form edit form with create and edit modes and save conflict detection
    - `dextinity-admin-pages`: page navigation with `Stack`, `StackSwitch`, `RouterTabs` and `EditDialog`

### Patch Changes

- 9be7f9d: Point the `dextinity-mail-react` skill to the `@dextinity/mail-react` Storybook

    The usage guide for building emails moved into the Storybook of `@dextinity/mail-react`. The skill now tells the agent to read it through the Storybook's MCP server, and how to connect the server.

## 10.15.0

No changes in this release.

## 10.14.0

No changes in this release.

## 10.13.1

## 10.13.0

## 10.12.0

## 10.11.0

## 10.10.0

## 10.9.1

## 10.9.0

### Patch Changes

- a29e8fb: Teach the `dextinity-block` skill to write and maintain block descriptions

    The skill adds a `description` where a block's name and fields don't say what the block is for, switching `createBlock` to its options form for it, and updates the description when the block's purpose changes.

- 2a1aba3: Limit the TypeScript rule about `@src/…` imports to projects that define the alias

    Library packages compiled with plain `tsc` can't use path aliases, because `tsc` doesn't rewrite them in its output.
    Agents and review bots no longer flag their relative imports of ancestor files.

## 10.8.0

## 10.7.0

## 10.6.0

## 10.5.1

## 10.5.0

## 10.4.0

## 10.3.0

## 10.2.0

## 10.1.0

## 10.0.1

### Patch Changes

- 823d663: Fix the package being published without any skills and rules

    The `skills/` and `rules/` folders were symlinked to the folders at the repository root. Since pnpm v11 no longer follows symlinked directories when packing, every release since `@comet/agent-features` v9.4.0 contained nothing but the manifest, so `dextinity install-agent-features` found no skills or rules to install. The folders are copied into the package when it's built now.

## 10.0.0

### Major Changes

- f843a5e: Rename `@comet/agent-features` to `@dextinity/agent-features`

    Update the dependency in `package.json`.

    **Breaking changes**
    - Rename the skills to Dextinity: `comet-admin-ui` -> `dextinity-admin-ui`, `comet-block` -> `dextinity-block`, `comet-core-admin-component-authoring` -> `dextinity-core-admin-component-authoring`, `comet-mail-react` -> `dextinity-mail-react`, `comet-major-migration` -> `dextinity-major-migration` and `comet-minor-update` -> `dextinity-minor-update`. Rerun `dextinity install-agent-features` and remove the previously installed skills

## 10.0.0-beta.0

### Major Changes

- f843a5e: Rename `@comet/agent-features` to `@dextinity/agent-features`

    Update the dependency in `package.json`.

    **Breaking changes**
    - Rename the skills to Dextinity: `comet-admin-ui` -> `dextinity-admin-ui`, `comet-block` -> `dextinity-block`, `comet-core-admin-component-authoring` -> `dextinity-core-admin-component-authoring`, `comet-mail-react` -> `dextinity-mail-react`, `comet-major-migration` -> `dextinity-major-migration` and `comet-minor-update` -> `dextinity-minor-update`. Rerun `dextinity install-agent-features` and remove the previously installed skills

## 9.5.0

## 9.4.0

## 9.3.0

## 9.2.2

## 9.2.1

## 9.2.0

## 9.1.1

## 9.1.0

## 9.0.1

## 9.0.0

### Minor Changes

- ca5b0fa: Add `@comet/agent-features` package containing skills and rules for AI coding agents

## 9.0.0-beta.6

## 9.0.0-beta.5

### Minor Changes

- ca5b0fa: Add `@comet/agent-features` package containing skills and rules for AI coding agents

## 9.0.0-beta.3
