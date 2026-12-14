---
title: AI Mode (experimental)
---

The AI Mode puts the chat of the Dextinity AI Hub next to the pages of the admin. The agent in the chat knows what the user is looking at, and it calls tools to read and change it: it fills in a form, edits the blocks of a page, or filters a grid. It changes only what the user sees, as unsaved changes the user saves, so the API checks the permissions as it does without the AI Mode.

The agent gets two kinds of tools:

- The tools of the **MCP server** in the API (`AiModeMcpModule` of `@dextinity/cms-api`) read from the API: the page tree, the DAM files, the block schemas, and what the project adds, e.g. its pages as they were last saved. Some of them also change the page tree and pages directly, which the user approves call by call.
- The **host tools** in the admin act on what is open there, which only the admin knows: which page is open, and its unsaved state. The pages that are open offer them through AI Mode toolsets, e.g. the admin's navigation offers `open_admin_page`, an entity's grid `get_news_grid_rows`, and a page editor `edit_page_blocks`.

The chat doesn't talk to the AI Hub API itself, but to the AI Hub proxy in the API (`AiHubProxyModule` of `@dextinity/cms-api`), which forwards its requests with the widget's secret key and the ID of the authenticated user.

`@dextinity/cms-admin` contains the chat and what a page needs to offer the agent its context and tools, so every project gets the same chat, and the pages of the package, such as the redirects and the DAM, offer their tools too. Without the chat, a page's AI Mode toolset does nothing, so a project without the AI Mode needs no changes.

- [Setup](./1-setup.md) explains how a project sets up the AI Hub proxy, the MCP server, and the chat.
- [Toolsets](./2-toolsets.md) explains how a page offers its context and tools, and the toolsets of grids, forms, the admin's navigation, page tree documents, and the page tree.
- [Editing blocks](./3-editing-blocks.md) explains the tool that changes the blocks of a page or another document.
- [How it works](./4-how-it-works.md) explains the decisions behind the AI Hub proxy, the MCP server, and the chat, and how to run and test the AI Mode in Demo, for those who work on the AI Mode itself.
