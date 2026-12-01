---
title: Building HTML Emails
---

`@dextinity/mail-react` lets you build responsive, themed HTML emails using React components. Under the hood it uses [MJML](https://documentation.mjml.io/) to generate cross-client-compatible HTML. On top of the raw MJML components the library provides a theme system, higher-level wrapper components, a style utility layer, and Storybook integration for live previewing emails during development.

The guide for `@dextinity/mail-react` — installation, theme, components, blocks, layout patterns, and the pitfalls of email clients — is in its [Storybook](https://cms-storybook.dextinity.com/?path=/docs/@dextinity/mail-react_docs-intro--docs), next to the live component previews.

AI agents can read the same guide through the MCP server of the Storybook. Add it to the `.mcp.json` in the root of your project, so that everyone who opens the project in Claude Code gets it, in cloud sessions too:

```json
{
    "mcpServers": {
        "dextinity-mail-react": {
            "type": "http",
            "url": "https://main--69df33e9280a36be495d6521.chromatic.com/mcp"
        }
    }
}
```

To let Claude Code connect it without asking each developer to approve it, add `"enabledMcpjsonServers": ["dextinity-mail-react"]` to `.claude/settings.json` and commit that file too.

To connect it only for yourself, add it through your agent instead, for example in Claude Code:

```bash
claude mcp add --transport http dextinity-mail-react https://main--69df33e9280a36be495d6521.chromatic.com/mcp
```

:::info
If you're looking for the server-side mail template system that handles template registration, dependency injection, and sending — see [Mail Templates Module](../12-mail-templates-module/index.md). `@dextinity/mail-react` focuses on building the email markup itself and integrates with the Mail Templates Module via `renderMailHtml`.
:::
