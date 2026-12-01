---
title: Agent Skills
---

Agent Skills are reusable prompt-based instructions that teach AI coding assistants (like Claude Code) how to generate code following Dextinity conventions. Each skill encodes project-specific patterns, best practices, and code examples so the AI can produce consistent, high-quality output.

For installation instructions, see the [Installing agent skills](../4-guides/5-installing-agent-features.md) guide.

## Agent Skills vs. CRUD Generator

Agent Skills are the recommended way to scaffold CRUD features. The [CRUD Generator](../1-getting-started/4-crud-generator/index.md) will be deprecated in a future version — use Agent Skills instead where possible.

The skills are deliberately aligned with the output style of the CRUD Generator, so code produced by skills fits seamlessly next to previously generated code. Unlike generator output, skill-produced files are ordinary source files that you own and maintain like any hand-written code — there is no regeneration step and no `generated/` folder.

For existing entities still managed by the CRUD Generator, the generator workflow keeps working: files inside `generated/` folders must not be edited by hand — including by AI assistants — and are updated by rerunning the generator. When such an entity needs changes the generator cannot express, consider migrating it to skill-maintained source files instead of extending the generator setup.

### Available Skills

| Skill                                                                      | Description                                                                    |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| [dextinity-crud](2-dextinity-crud/index.md)                                | Full-stack CRUD orchestrator — chains all skills to scaffold a complete entity |
| [dextinity-api-graphql](2-dextinity-crud/1-dextinity-api-graphql.md)       | NestJS/GraphQL CRUD API for an entity: resolver, DTOs, services, migration     |
| [dextinity-admin-enum](2-dextinity-crud/2-dextinity-admin-enum.md)         | Translatable enum components, chips, and form fields                           |
| [dextinity-admin-datagrid](2-dextinity-crud/3-dextinity-admin-datagrid.md) | Server-side MUI DataGrid with filtering, sorting, and pagination               |
| [dextinity-admin-form](2-dextinity-crud/4-dextinity-admin-form.md)         | Final Form components with create/edit modes and save conflict detection       |
| [dextinity-admin-pages](2-dextinity-crud/5-dextinity-admin-pages.md)       | Page navigation, layouts, toolbars, and routing patterns                       |
| dextinity-admin-ui                                                         | Admin UI built with the components, theme, and helpers of `@dextinity/admin`   |
| dextinity-block                                                            | Creating and editing blocks (API, Admin, Site) and their fixtures              |
| dextinity-mail-react                                                       | HTML emails built with `@dextinity/mail-react` and MJML                        |
| dextinity-major-migration                                                  | Migrating a project to a new major version of Dextinity                        |
| dextinity-minor-update                                                     | Updating all `@dextinity/*` packages to the latest minor or patch version      |
