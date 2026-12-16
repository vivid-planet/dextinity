---
title: How the AI Mode Works
---

# How it works

This page explains the decisions the code of the AI Mode doesn't show. It is written for those who work on the AI Mode in `@dextinity/cms-api` and `@dextinity/cms-admin`.

## The AI Hub proxy

The chat sends its requests to `AiHubProxyModule` in the API (`packages/api/cms-api/src/ai-hub`), which forwards them to the AI Hub API with the widget's secret key and with the ID of the user the request was authenticated as. This is the server-to-server embedding of the AI Hub:

- The key never reaches the browser. A key of type Widget in the browser would let anyone who reads it chat on the widget's account, as any user.
- The conversations belong to the verified user. The chat sends a user ID too, but it is only a hint: the proxy replaces it with the authenticated user's ID wherever the AI Hub reads one.

The proxy forwards only the requests the chat makes. They are listed in a route table in `ai-hub-proxy.ts`, taken from the bundle of the production web component. For each request, the table lists the query parameters the chat sends and says where the AI Hub reads the user ID: in the query, in the body, or nowhere. No other query parameter is forwarded, so a variant such as `userId[0]` can't reach the AI Hub as a second user ID. The proxy sets the verified ID rather than replacing one the chat sent, because the AI Hub doesn't require a user ID everywhere it reads one: e.g. it checks the message feedback against the owner of the conversation only when it gets one.

Only the file upload and the speech transcription send a body that isn't JSON, and the proxy pipes it through unread. Neither carries a user ID, and an uploaded file isn't tied to a user: any user of the AI Mode who has a file's ID can download it through the proxy.

The proxy uses `node:http(s)` rather than `fetch`, because undici aborts the process when a streamed answer is read more slowly than it arrives and the server closes the connection. It limits the time without data rather than the time of the whole answer, so that a long streamed answer isn't cut off. When the user closes the chat, it stops the request to the AI Hub, so the AI Hub doesn't keep working on an answer nobody reads. When the chat goes away just as the AI Hub starts answering, the proxy drops the answer, because piping it into a response that may not have emitted `close` yet would crash the process.

### A new release of the web component

The admin loads the web component without a fixed version, so a new release can make a request the route table doesn't list. The proxy answers it with 404 and logs a warning with the method and the path (`The AI Hub chat requested … which no route forwards`). To add the request to the table, look up the request and its query parameters in the bundle of the web component, and where the AI Hub reads the user ID for it in the OpenAPI document of the AI Hub API.

## The MCP server

The MCP server is part of the API (`AiModeMcpModule`, on `@nestjs/mcp`, in `packages/api/cms-api/src/ai-mode-mcp`) rather than a service of its own, so it reads with the API's services and checks the API's permissions. Its route is a regular route of the app, so the global `DextinityAuthGuard` authenticates every request, and the chat's requests carry the admin's session like any other. The route requires the `aiMode` permission without a scope, as the AI Hub proxy does, because a JSON-RPC request carries none. It applies to every request, including `tools/list`; the tools check their own permissions on top.

The server is stateless, so any replica of the API can answer a call.

### Write tools

The tools that change the page tree, and a project's tools that save documents, write to the database directly, without the user saving anything, unlike the host tools, whose changes the user saves. Each is therefore annotated `readOnlyHint: false`, so that the chat asks the user to approve every call, and `delete_page_tree_node` is also `destructiveHint: true`. They declare the `pageTree` permission and the scope they change as the page tree resolver does, and refuse to change archived nodes, as the resolver does.

The chat shows the user only the name of a tool and its arguments to approve a call. An ID doesn't tell the user which node gets deleted, so `delete_page_tree_node` also takes the node's name and path, and refuses the call if they don't match the node.

Demo's `save_page` saves with `PagesService`, as the `savePage` mutation does. It finds the page through its page tree node, so the scope check of the node also covers the page. `get_page` returns the blocks as the site reads them, with link targets and DAM files resolved, which the input validation of `save_page` rejects, so `get_page_input` returns them as they are saved, in the shape `save_page` takes. Saved data isn't validated when it is read, so data that no longer matches a block's definition, e.g. a field the block no longer has, comes back as it is, and `save_page` refuses it with its path.

### Request-scoped services

`get_page` returns the page as its editor sees it: with hidden blocks, unpublished and archived link targets, and DAM URLs that work before the page is published. The block transformers read that visibility from the headers of the GraphQL request, which an MCP call doesn't have, and `@nestjs/mcp` serves only tools of singleton providers. So `get_page` resolves the transformers per call, with the headers of the admin's requests. The registered request also has to carry its context ID (`REQUEST_CONTEXT_ID`), as the GraphQL module's does: `BlocksTransformerService` resolves the transformers' services under the context ID it finds on the request, and without it they would get a context without these headers.

## Loading the chat

`ScriptLoader` renders the chat only once the script of the web component has loaded, not as soon as the script is in the document. Under `StrictMode`, the effect runs twice, and the second run finds the script the first one added while it is still loading. A custom element rendered before its script defined it gets its `bridge` only after React ran its ref callback, which then registers nothing.

When the script fails to load, e.g. because the AI Hub is down or the CSP blocks its host, the side panel shows an error instead of staying empty. Turning the AI Mode off and on again tries again: the failed script is removed, and the retry loads it with a `retry` query parameter, because the browser remembers a module that failed to load for the rest of the page's life.

The ref callback of the chat (`registerBridge`) registers the MCP server and the host tools. It must not change on navigation, because React detaches and reattaches a ref whose callback changes, which would register the MCP server again. It therefore reads what changes on navigation through a ref.

The side panel is unmounted once it is closed. Whether the side panel is open is stored separately from whether the AI Mode is available, so the side panel closes on a page without a toolset and opens again on returning to a page with one.

The chat starts with a new conversation whenever it mounts, unless it gets the ID of a stored conversation as `initial-conversation-id`. The side panel keeps the ID of the open conversation, which the chat announces with the `chat_conversation_changed` event, in the session storage, together with the ID of the user, and passes it back when the chat mounts again. So the conversation stays open when the user reloads the admin or returns from a page without a toolset, but not for another user who logs in in the same tab. A tab opened from the admin, e.g. with `window.open`, starts with a copy of the session storage, so the side panel forgets the conversation when the page was loaded in any other way than a reload or with the browser's history. Closing the chat with the switch forgets the conversation, so the chat starts over with the next opening. The chat stays mounted until the side panel has finished closing, so after the switch the side panel ignores a conversation the chat reports in the meantime. When a page without a toolset closes the side panel, it still stores it. The chat opens a conversation only for its owner and only if it shows a history, and starts a new one with a notice when the conversation is gone.

The chat knows only languages without a region (`de`, `en`, `hu` and `ro`), so the side panel passes the language of the admin's locale without its region, e.g. `de` for `de-AT`. The texts of the agent, such as the placeholder of the input and the disclaimer below it, are part of the agent's configuration in the AI Hub and are shown in the language they were written in there.

On desktop, the side panel is part of the layout rather than an overlay: it opens by animating its own width, and `MasterLayout` narrows the content by the width it measures, so the content resizes along with the animation instead of each project syncing a second animation. It is sticky below the header, so the chat stays in place while the page scrolls. On mobile, it covers the content, as there is no room for both.

## Registering the host tools

Each `registerHostTools` call of the bridge replaces the tools the chat had, so the side panel passes the tools of all mounted toolsets whenever a toolset mounts, unmounts, or changes a tool's definition. It registers them right away rather than debounced, so that the agent doesn't call a tool of a page that is gone. The chat itself refuses a tool it no longer has with `Unknown client tool`, e.g. when the user leaves the page while the chat waits for the approval of an edit. When the user opens another entity on a page with the same tools instead, the chat still has the tool, so the side panel refuses a call whose `targetId` isn't that of the toolset (see [Approval](./2-toolsets.md#approval)).

The toolsets are kept in a store the side panel subscribes to, not in React context state, so that block edits don't re-render the side panel. A page registers its toolset again on every render, so that the store always has the handlers of the latest render, but only a change the agent sees notifies the side panel: the handlers are looked up when a tool is called.

## Testing

### Running it in Demo

Set the widget ID and its secret key in `.env.local`. The team has those of Demo's widget, and `.env` points the AI Mode to the staging AI Hub:

```env
AI_HUB_API_KEY=…
AI_HUB_WIDGET_ID=…
```

The API then serves the AI Hub proxy at `/api/ai-hub` and the MCP server at `/api/mcp`, and the admin shows the switch in the header. Restart the API and the admin after setting them, and log in as a user with the `aiMode` permission, which every user in Demo has. The chat's requests go through the API, so they and the proxy's warnings show up in its logs (`pnpm exec dev-pm logs --lines 100 demo-api`).

Demo's own tools are the page tools of the MCP server (`demo/api/src/mcp/page.tools.ts`). Demo's page and link editors get their tools with `useAiModePageTreeDocumentToolset`.

The footer and the welcome email (`demo/admin/src/footer/EditFooterPage.tsx` and `demo/admin/src/welcomeEmail/EditWelcomeEmailPage.tsx`) are editors that hold a block state of their own and save it with their own mutation. Their toolsets show how such an editor offers its blocks to the agent with `createAiModeEditBlocksTool`.

### Testing without the AI Hub

The host tools can be tested without the AI Hub, e.g. in Playwright, by serving a stub of the web component: set `AI_HUB_WIDGET_ID` to any value, so that the switch shows, and route the script of the web component to a module that defines `ai-hub-chat` with a `bridge` that keeps what it is given:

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

### Unit tests

- `pnpm --filter @dextinity/cms-admin run test:unit` for the chat and the toolsets
- `pnpm --filter @dextinity/cms-api run test` for the AI Hub proxy and the MCP server
- `pnpm --filter dextinity-demo-admin run test:unit` and `pnpm --filter dextinity-demo-api run test` for Demo's page tools and the toolsets of the footer and the welcome email
