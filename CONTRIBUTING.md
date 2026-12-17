# Contributing

Please note that this project is released with a [Contributor Code of Conduct](CODE-OF-CONDUCT.md).  
By participating in this project, you agree to abide by its terms.

## Development

To run Dextinity locally, see [Getting started](README.md#getting-started) in our README.

## Versioning & branches

This project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Pull requests with minor or patch changes should target the [`main`](https://github.com/vivid-planet/dextinity/tree/main) branch, while major/breaking
changes should target the [`next`](https://github.com/vivid-planet/dextinity/tree/next) branch.

## Pull requests

<!-- prettier-ignore -->
> [!WARNING]
> Please make sure to keep the pull request size at a minimum!
> Smaller pull requests are easier to review and tend to get merged faster.
> Unrelated changes, refactorings, fixes etc. should be made in follow-up pull requests.

### Description

The description should describe the change you're making. It will be used as the commit message for the squashed commit once the pull request gets
merged. Therefore, make sure to keep the description up-to-date as the pull request changes.

<!-- prettier-ignore -->
> [!WARNING]
> Please describe why you're making the change, not what you're changing.
> Reviewers see what you're changing when reviewing the code.
> However, they might not understand your motives as to why you're making the change.

Your description should include:

- The problem you're facing
- Your solution to the problem
- An example usage of your change

### Example

Make sure to provide an example of your change if your change includes a new API. This can be either:

- A unit test (preferred)
- The implementation in Demo
- A development story in Storybook

The description needs an "Example" section only when the example isn't reachable from the diff: link the Storybook story, or say how to get to the
implementation in Demo, and add a sentence on what it shows. When a unit test is the example, reviewers find it in the diff, so delete the section.
The example usage of your change belongs in the description itself either way.

### Screenshots/screencasts

For a visual change, provide screenshots, or a screencast when you add or change a flow, an interaction, or an animation. Show them inline in the
description.

### Changeset

Changes are documented using [changesets](https://github.com/changesets/changesets). Make sure to
[add a changeset](https://github.com/changesets/changesets/blob/main/docs/adding-a-changeset.md) when making a notable change.

#### When to add a changeset

A changeset should be added when:

- changing the package's public API (`src/index.ts`), for instance, adding a new component
- fixing a bug
- making a visual change, for instance, changing a component's design

A changeset should not be added when:

- making a package internal change
- changing the dev setup or workflows

In general, you should add a changeset when you want your change to result in a new package version.

If you don't add a changeset, explain why in the pull request description's "Changeset" section, but only when the reason isn't obvious from the diff.
Changes that clearly need no changeset, for instance repository-only changes such as updating the pull request template, don't need that section at
all.

#### Changeset writing guidelines

Follow this guidelines when writing a changeset:

- Use active voice: "Add new thing" vs. "A new thing is added"
- The first line should be the title (without a period at the end): "Add new alert component"
- If necessary, provide additional information in the description
- Use backticks to highlight code: Add new `Alert` component
- Use bold formatting for "headlines" in the description: **Example**

Example for a good changeset:

````md
---
"@dextinity/site-nextjs": minor
---

Add `ErrorHandlerProvider`

Each block in `BlocksBlock`, `OneOfBlock` and `ListBlock` is wrapped with an error boundary to prevent the whole page from crashing when a single block throws an error.
In production, the broken block is hidden. The application should take care of reporting the error to an error tracking service (e.g., Sentry). In local development, the error is re-thrown.

Add an `ErrorHandler` to the root layout:

```tsx
// In src/app/layout.tsx
<html>
    <body className={inter.className}>
        {/* Other Providers */}
        <ErrorHandler>{children}</ErrorHandler>
    </body>
</html>
```

The `ErrorHandler` receives the errors in the application and can report them to the error tracking service.

**Example ErrorHandler**

```tsx
"use client";

import { ErrorHandlerProvider } from "@dextinity/site-nextjs";
import { PropsWithChildren } from "react";

export function ErrorHandler({ children }: PropsWithChildren) {
    function onError(error: Error, errorInfo: ErrorInfo) {
        console.error("Error caught by error handler", error, errorInfo.componentStack);
        if (process.env.NODE_ENV === "development") {
            throw error;
        } else {
            // Report the error to the error tracking service
        }
    }

    return <ErrorHandlerProvider onError={onError}>{children}</ErrorHandlerProvider>;
}
```
````

### Migration guide

Every breaking change needs an entry in the migration guide in the same pull request, so projects can upgrade to the next major. Changes to something
that hasn't been released yet aren't breaking and need no entry, e.g. changing an API that was added on the same `feature/` branch the pull request
targets, or that was added on `main` or `next` after the latest release. The migration guides are executed by AI coding agents (see the
[migration guide overview](docs/docs/7-migration-guide/index.md)), so write each entry as instructions an agent can follow.

- The guide for the upcoming major is `docs/docs/7-migration-guide/migration-from-v<current>-to-v<next>.md`, where `<current>` is the major version of
  the packages on `main` (e.g. `migration-from-v10-to-v11.md`). It only exists on `next`.
- If the guide exists, extend it. If it doesn't, start it, copying the front matter (`sidebar_position: -<next>`) and the "AI-Assisted Migration" info
  box with its sample prompt from the latest existing guide. Add this caution below the info box until the major is released:

    ```md
    :::caution Work in progress

    v<next> hasn't been released yet.
    This guide grows with every breaking change that lands on [`next`](https://github.com/vivid-planet/dextinity/tree/next), so check it again once v<next> is released.

    :::
    ```

- Add the entry to the section of the affected part of a project (`Root`, `Linting`, `API`, `Admin`, `Site`, `Mails`, `Agent features`, …), before
  that section's verification steps. Create the section if it doesn't exist yet.
- Write the entry as an instruction, not as a changelog entry: an imperative heading (e.g. "Rename `createCometTheme`"), a command to find the
  affected code (e.g. `grep -rn "createCometTheme" src`), and the change as a `diff` code block. If the change can't be done mechanically, say what
  the project needs to check or decide.
- Describe the change from the project's perspective. The entry must contain everything needed to migrate, so don't make it depend on the Dextinity
  repository's internals, such as package source paths.
- You may additionally link to the Demo as a reference implementation, for instance to show how a changed file looks as a whole. Pin the link to the
  release tag of the guide's target major (e.g. `https://github.com/vivid-planet/dextinity/blob/v8.0.0/demo/...`), never to `main`: the Demo on `main`
  already reflects later majors.
- Keep the changeset for the breaking change as well. The changeset says what changed, the migration guide says how to update a project.

### Open TODOs/questions

Anything that needs to be done before merging the pull request, for instance, add a changeset.

### Further information

Holds the task line (`Task: …`) as its last line when the pull request has a task. Add more only for information the reviewer needs to decide and
can't get from the diff, for instance:

- Alternative solutions you have considered
- Related pull requests
- Links to relevant documentation, blog posts etc.

Don't use this section to report how you verified the change, or to list adjacent problems you noticed and deliberately left out of scope. Open a
follow-up task for those.

<!-- prettier-ignore -->
> [!WARNING]
> Make sure that everything required to understand your change is in the pull request description.
> Reviewers shouldn't need to review tasks, JIRA conversations etc. to understand what you're doing.
