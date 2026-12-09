---
title: AI Mode Setup
---

# Setup

The AI Mode needs a widget of the Dextinity AI Hub, which gives the project four settings:

| Setting                           | Where | Value                                                            |
| --------------------------------- | ----- | ---------------------------------------------------------------- |
| `AI_HUB_API_URL`                  | API   | The URL of the AI Hub API, e.g. `https://ai-hub-api.example.com` |
| `AI_HUB_API_KEY`                  | API   | The secret key of type Widget of the widget                      |
| `AI_HUB_WEB_COMPONENT_SCRIPT_SRC` | Admin | The URL of the script of the AI Hub's chat web component         |
| `AI_HUB_WIDGET_ID`                | Admin | The ID of the widget                                             |

Make each part of the AI Mode depend on its settings, so that a missing setting turns the AI Mode off rather than leaving an empty chat: without the key, the API registers neither the AI Hub proxy nor the MCP server, and without the script or the widget ID, the admin shows no switch.

The key must never reach the browser: anyone who reads it could chat on the widget's account as any user. Only the API has it.

## Permission

The user needs the `aiMode` permission (`CorePermission.aiMode`) for the switch in the admin as much as for the AI Hub proxy and the MCP server. Grant it in the project's `AccessControlService` like any other permission, see [User Permissions](../../2-core-concepts/5-user-permissions/index.md).

It is a permission of its own rather than that of the page tree, because the AI Mode is used for more than editing pages. On top of it, every tool of the MCP server checks the permission it reads or changes with, e.g. `pageTree` or `dam`, and the host tools change only what the user can change without the AI Mode.

## API

### AI Hub proxy

Register `AiHubProxyModule` with the URL of the AI Hub API and the key. It serves the proxy at `/ai-hub` below the API's global prefix, e.g. `/api/ai-hub`:

```ts title="app.module.ts"
...(config.aiHub
    ? [
          AiHubProxyModule.register(config.aiHub), // { apiUrl, apiKey }
          AiModeMcpModule.forRoot(createAiModeMcpModuleOptions({ adminUrl: config.adminUrl })),
      ]
    : []),
```

The chat sends the whole conversation with every message, including the results of the host tools, so a long chat outgrows the usual body size limit of the API. Accept JSON bodies of up to 10 MB below the proxy, which is what the AI Hub accepts, before the app's own parser, which skips a body that is already parsed:

```ts title="main.ts"
app.use("/api/ai-hub", json({ limit: "10mb" }));
app.use(json({ limit: "1mb" }));
```

Don't parse `multipart/form-data` bodies below the proxy: it pipes the file uploads of the chat through unread.

### MCP server

`AiModeMcpModule.forRoot()` serves the MCP server at `/mcp` below the API's global prefix. It brings the tools of the block schemas, and those of the DAM and the page tree if the project passes them:

```ts title="ai-mode-mcp.options.ts"
export function createAiModeMcpModuleOptions({
    adminUrl,
}: {
    adminUrl: string;
}): AiModeMcpModuleOptions {
    return {
        adminUrl,
        dam: {
            File: DamFile,
            scopeSchema: z
                .strictObject({ domain: z.string().describe('Domain, e.g. "main"') })
                .describe("Scope of the DAM"),
        },
        pageTree: {
            PageTreeNode,
            PageTreeNodeCreateInput,
            PageTreeNodeUpdateInput,
            scopeSchema: z
                .strictObject({
                    domain: z.string().describe('Domain, e.g. "main"'),
                    language: z.string().describe('Language, e.g. "en"'),
                })
                .describe("Content scope of the page tree"),
            categorySchema: z.enum(PageTreeNodeCategory),
            defaultCategory: PageTreeNodeCategory.mainNavigation,
            documentTypes: ["Page", "Link", "PredefinedPage"],
            additionalFields: {
                userGroup: z
                    .enum(UserGroup)
                    .default(UserGroup.all)
                    .describe("The users the node is shown to"),
            },
        },
        imports: [PagesModule],
        tools: [PageTools],
    };
}
```

- `adminUrl` is the URL of the admin. The server refuses requests from a browser with an `Origin` of another host.
- `dam` brings `list_dam_files` and `get_dam_file`. Leave out `scopeSchema` for a DAM without scope.
- `pageTree` brings the tools that read the page tree and those that change it: `check_slug_availability`, `create_page_tree_node`, `update_page_tree_node`, `update_page_tree_node_visibility`, and `delete_page_tree_node`. The tools validate their input with the inputs of the project's page tree mutations.
- `scopeSchema` and `categorySchema` describe the project's content scope and page tree categories to the agent, which passes them to the tools. Describe each field with an example, so the agent knows its values.
- `additionalFields` are the fields of the project's page tree node that the agent reads and sets as well. A created node gets a field's default, an updated one keeps the value of a field the agent leaves out.
- `tools` are the project's own tools, and `imports` the modules of the services they inject.

The schemas of the blocks (`list_available_blocks` and `get_block_schema`) come from the same metadata the API writes to `block-meta.json`, which the module computes from the root blocks of the app, so a deployed API needs no `block-meta.json`. The agent passes a block's fields in its saved shape, the `inputFields` of the metadata. Give a block a description where its fields alone don't say how to fill it in.

### Project tools

The tools of a project's own documents, e.g. its pages, are part of the project, because only the project knows its documents. Demo's [page tools](https://github.com/vivid-planet/dextinity/blob/main/demo/api/src/mcp/page.tools.ts) read and save its pages with `get_page`, `get_page_input`, and `save_page`.

A tool is a method of a provider with the `@Tool` decorator of `@nestjs/mcp`. The app's guards, interceptors, and exception filters run around every call, as around a resolver, so a tool declares the permission and the scope it reads like the corresponding resolver:

```ts
@Injectable()
@RequiredPermission("pageTree")
@UseGuards(McpSignedInUserGuard)
export class PageTools {
    @Tool({
        name: "get_page_input",
        description: `Get the content, stage and SEO of the page attached to a page tree node in the shape save_page takes, together with the "updatedAt" save_page needs.`,
        inputSchema: getPageInputParameters,
        annotations: { readOnlyHint: true },
    })
    @AffectedEntity(PageTreeNode, { idArg: "pageTreeNodeId" })
    @UseFilters(new McpNotFoundFilter("page tree node", "pageTreeNodeId"))
    async getPageInput({ pageTreeNodeId }: z.infer<typeof getPageInputParameters>) {
        // ...
    }
}
```

- `McpSignedInUserGuard` refuses a system user authenticated by basic auth: the tools serve the admin, which a person uses.
- `McpNotFoundFilter` reports an entity of a scope the user may not read as not existing, as it does for an unknown ID, so the agent learns nothing about content the user may not read.
- `McpRefusalReasonFilter` replaces the guards' message, "Forbidden resource", with the reason the agent can act on, e.g. "You may not read the page tree of this scope". A refusal is an expected outcome of a tool call: the agent reads it as the tool's error result.
- `validateMcpInput` validates the agent's input with a class of `class-validator`, e.g. the input of the corresponding mutation, and refuses it with the path of each invalid value in the error's message, the only part of an error the agent gets.
- Set `readOnlyHint: false` for a tool that changes data, so that the chat asks the user to approve every call, and `destructiveHint: true` for one that deletes. A tool that writes to the database changes data without the user saving anything.
- A tool that saves takes the `updatedAt` of the entity as the agent read it and refuses to save when the entity was saved since, so that the agent doesn't overwrite changes made after it read it.

`@nestjs/mcp` serves only tools of singleton providers. A tool that needs request-scoped services, e.g. the block transformers, which read the visibility of hidden blocks and unpublished pages from the headers of the request, resolves them per call with `ModuleRef`, see `get_page` of Demo's page tools.

## Admin

### The chat

`AiModeProvider` turns the AI Mode on for the admin within it. `AiModeHeaderItem` is the switch in the header that opens the chat, and `AiModeFlyout` is the chat, next to the content:

```tsx
<AiModeProvider
    webComponentScriptSrc={config.aiHubWebComponentScriptSrc}
    widgetId={config.aiHubWidgetId}
    aiHubProxyUrl={`${config.apiUrl}/ai-hub`}
    mcpServerUrl={`${config.apiUrl}/mcp`}
>
    <MasterLayout headerComponent={MasterHeader} menuComponent={MasterMenu}>
        <MasterMenuRoutes />
        <AiModeFlyout />
    </MasterLayout>
</AiModeProvider>
```

```tsx
<Header>
    {/* ... */}
    <AiModeHeaderItem />
</Header>
```

The AI Mode is off unless the script of the web component and the widget ID are set and the user has the `aiMode` permission. While it's off, `AiModeHeaderItem` and `AiModeFlyout` render nothing. While it's on, the switch is disabled on a page without an AI Mode toolset, and its tooltip says the AI Mode isn't available on this page. `MasterMenuRoutes` registers the toolset of the admin's navigation, so with it, the AI Mode is available on every page.

`AiModeHeaderItem` takes a `label` and an `icon` to replace the default ones:

```tsx
<AiModeHeaderItem
    label={<FormattedMessage id="aiMode.label" defaultMessage="Assistant" />}
    icon={<Assistant />}
/>
```

The flyout covers the right edge of the content on desktop, `aiModeFlyoutWidth` pixels wide. To keep the content visible next to it, narrow the content wrapper of the `MasterLayout` while `useAiMode().isOpen` is true, as Demo's [`AppMasterLayout`](https://github.com/vivid-planet/dextinity/blob/main/demo/admin/src/common/AppMasterLayout.tsx) does.

### Content Security Policy

The admin loads the web component from the AI Hub. Allow the origin of its script in the admin's Content Security Policy for `script-src`, `script-src-elem`, `font-src`, `img-src`, `media-src`, and `connect-src`, and only when the script and the widget ID are set. The chat's requests to the AI Hub go to the API, so they need nothing more. The Vite dev server sends no CSP, so a missing directive shows only in the built admin.

### Page tree

For `open_page_tree_node`, which opens the editor of a page tree node from any page, set the path of a category's page tree in the page tree config, see [Page tree](./2-toolsets.md#page-tree).

## Testing locally

Demo's AI Mode works with the staging AI Hub. See the [agent instructions of the AI Mode](https://github.com/vivid-planet/dextinity/blob/main/packages/admin/cms-admin/src/aiMode/AGENTS.md) for how to turn it on and how to test the host tools without the AI Hub.
