---
title: AI Mode (experimental)
---

The AI Mode puts the chat of the Dextinity AI Hub next to the pages of the admin. The agent in the chat knows what the user is looking at, and it calls tools to read and change it: it fills in a form, edits the blocks of a page, or filters a grid. It changes only what the user sees, as unsaved changes the user saves, so the API checks the permissions as it does without the AI Mode.

`@dextinity/cms-admin` contains the chat and what a page needs to offer the agent its context and tools. The AI Hub proxy and the MCP server are `AiHubProxyModule` and `AiModeMcpModule` of `@dextinity/cms-api`; the Demo shows how to set them up, see [its README](https://github.com/vivid-planet/dextinity/blob/main/demo/admin/src/aiMode/README.md). Without the chat, a page's AI Mode toolset does nothing, so a project without the AI Mode needs no changes.

## The chat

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

The AI Mode is off unless the script of the web component and the widget ID are set and the user has the `aiMode` permission. While it's off, `AiModeHeaderItem` and `AiModeFlyout` render nothing. While it's on, the switch is disabled on a page without an AI Mode toolset.

The chat doesn't talk to the AI Hub API itself, but to `aiHubProxyUrl`, the route of `AiHubProxyModule` in the project's API, which forwards its requests with the widget's secret key. The key must not reach the browser: anyone who reads it could chat on the widget's account as any user.

`AiModeHeaderItem` takes a `label` and an `icon` to replace the default ones:

```tsx
<AiModeHeaderItem label={<FormattedMessage id="aiMode.label" defaultMessage="Assistant" />} icon={<Assistant />} />
```

The flyout covers the right edge of the content on desktop, `aiModeFlyoutWidth` pixels wide. To keep the content visible next to it, narrow the content wrapper of the `MasterLayout` while `useAiMode().isOpen` is true, as the Demo's `AppMasterLayout` does.

## AI Mode toolsets

A page offers its context and tools by registering an AI Mode toolset while it is mounted. A toolset has an ID, a description of what the user is looking at, a small context, and its tools:

```tsx
useAiModeToolset({
    id: "footer",
    description: "The editor of the footer of the current content scope.",
    context: { hasChanges },
    tools: [
        {
            name: "get_footer_state",
            description:
                "Get the content of the footer as the user edits it, including unsaved changes.",
            inputSchema: { type: "object", properties: {} },
            readOnlyHint: true,
            handler: () => summarizeBlockStateForAiMode(FooterContentBlock, state),
        },
    ],
});
```

- The context is sent to the agent whenever it changes, so keep it small. Return larger state from a tool, which the agent calls when it needs it.
- The tools are available to the agent only while the toolset is mounted. A tool's name must be unique among the mounted toolsets: the AI Mode leaves out a tool whose name an outer toolset already has.
- The chat asks the user to approve every call of a tool that isn't read-only (`readOnlyHint: true`). The tool description should tell the agent so, so that it calls the tool instead of asking for permission in the chat first. Mark a tool that only navigates or changes what a page shows as read-only too: it changes no data, and an approval for every step slows the agent down.
- The toolset is registered again on every render, so that the handlers are always those of the latest render. Only a change of the description, the context, or the tools' definitions reaches the agent, so the toolset needn't be memoized.

Use the `AiModeToolset` component instead of the hook for a toolset that other toolsets are rendered in, e.g. a page that opens its editor in a stack. The agent then gets the inner toolsets after it.

## Grids

`useAiModeDataGridToolset` gives a grid with server-side filtering, sorting, and pagination tools to read its rows, change its search, filters, sorting, and page, and open a row. Call it in the component that renders the grid, with the props of `useDataGridRemote` and the result of the grid's query:

```tsx
const dataGridProps = { ...useDataGridRemote(), ...usePersistentColumnState("NewsGrid") };
const { data, loading } = useQuery(newsQuery, { variables });
const stackSwitchApi = useStackSwitchApi();

useAiModeDataGridToolset({
    entityName: "news",
    entityLabel: "news articles",
    columns,
    dataGridProps,
    rows: data?.newsList.nodes ?? [],
    totalCount: data?.newsList.totalCount,
    isLoading: loading,
    openEditForm: (id) => stackSwitchApi.activatePage("edit", id),
    openAddForm: () => stackSwitchApi.activatePage("add", "add"),
});
```

The tools are named after the entity, e.g. `get_news_grid_rows`. Leave out `openEditForm` for a grid whose rows have no form, and `openAddForm` for a grid without a form for a new entity. The agent reads the values of the columns that are text, numbers, or booleans; a column that renders a block preview is left out.

Don't use it for a grid that loads its rows without the grid's filter, sorting, and page, e.g. one that loads all rows sorted by position: changing the view would change nothing the user sees.

## Forms

`AiModeFormToolset`, rendered inside a `FinalForm`, gives the form tools to read its fields and fill them in. It takes the fields the agent may read and change, with their labels:

```tsx
<FinalForm<FormValues>
    apiRef={formApiRef}
    onSubmit={handleSubmit}
    mode={mode}
    initialValues={initialValues}
>
    {() => (
        <>
            <AiModeFormToolset
                entityName="news"
                entityLabel="news article"
                id={id}
                fields={[
                    {
                        name: "title",
                        label: intl.formatMessage({ id: "news.title", defaultMessage: "Title" }),
                        type: "text",
                    },
                    {
                        name: "date",
                        label: intl.formatMessage({ id: "news.date", defaultMessage: "Date" }),
                        type: "date",
                    },
                    {
                        name: "content",
                        label: intl.formatMessage({
                            id: "news.content",
                            defaultMessage: "Content",
                        }),
                        type: "block",
                        block: NewsContentBlock,
                        schemaBlockName: "NewsContent",
                    },
                ]}
            />
            {/* The fields of the form */}
        </>
    )}
</FinalForm>
```

| Type          | Value                                                                                                            |
| ------------- | ---------------------------------------------------------------------------------------------------------------- |
| `text`        | A string                                                                                                         |
| `date`        | A date in the format `YYYY-MM-DD`                                                                                |
| `boolean`     | `true` or `false`                                                                                                |
| `select`      | One of the `options`                                                                                             |
| `multiSelect` | A list of the `options`                                                                                          |
| `reference`   | An option of `loadOptions`, e.g. of an `AsyncSelectField`, or a list of them with `multiple`                     |
| `block`       | A block, e.g. an image, a link, or a blocks block, which the agent changes like the blocks of a page (see below) |

- The agent sets a `reference` by the ID of an option, which it lists first. `loadOptions` gets the form values, for options that depend on another field.
- A `block` field needs the block's name in block-meta (`schemaBlockName`), where the agent looks up the block's fields; without it, the agent can only read the field. The name often differs from the name of the block in the admin, e.g. `NewsContent` for `NewsContentBlock`. The form's block fields are changed with `edit_<entity>_form_blocks`, whose routes start with the field's name.
- A field's `description` tells the agent what its type and label don't, e.g. that a price is a number although the form holds it as text.
- A field the form doesn't list is invisible to the agent. Leave out what the agent can't fill in usefully, such as file uploads.

The redirects of `@dextinity/cms-admin` offer their grid and form this way. The DAM, whose grid shows folders and files and has a search of its own, offers tools of its own to read what the grid shows, search and page it, and open folders and files; the form of a file uses `AiModeFormToolset`.

## Blocks

`createAiModeEditBlocksTool` creates a tool that changes any block below its root blocks outside a form, e.g. the content, the stage, and the SEO settings of a page. It inserts, removes, moves, hides, and shows the blocks of a list, and updates the fields of any block, however deeply it is nested. Add it to the tools of the toolset, next to a tool that reports the routes of the blocks, e.g. with `summarizeBlockStateForAiMode`:

```tsx
createAiModeEditBlocksTool({
    name: "edit_footer_blocks",
    description:
        "Change the footer of the current content scope: insert, update, remove, move, hide, and show its blocks.",
    contentName: "the footer",
    stateToolName: "get_footer_state",
    roots: [{ name: "content", block: FooterContentBlock, schemaBlockName: "FooterContent" }],
    isBlockInsertable: isBlockSupported ? (block) => isBlockSupported(block, scope) : undefined,
    blockContext,
    getStates: () => ({ content: latestStateRef.current.content }),
    updateStates: (changedStates) => setState((previous) => ({ ...previous, ...changedStates })),
});

// In the state tool, the routes of the blocks start with the root's name
summarizeBlockStateForAiMode(FooterContentBlock, state.content, { route: "content" });
```

- The agent addresses a block by its route: the root's name, followed by the segments that lead to the block, e.g. `content/<key>/items/<key>`. A block reports its children with `children`, which the blocks of the block factories implement. The blocks inside a block without it are changed by updating that block as a whole.
- A batch of operations applies as a whole or not at all. It is rejected when `getStates` returns other states for the roots it changes after the batch was planned, because the user changed them meanwhile, so read the latest states there rather than those of a render.
- `updateStates` applies the changed roots in one update, so that the content is marked as changed once.
- `isBlockInsertable` narrows the blocks an insertion may add, e.g. to those `isBlockSupported` allows in the content scope.
- `schemaNameExamples` names block types whose name in block-meta differs from their type, e.g. `'image' is the 'DamImage' block`.

## Admin navigation

`MasterMenuRoutes` registers the toolset of the admin's navigation, which is on every page. Its `open_admin_page` opens a page of the master menu, e.g. the assets or the redirects. The pages are those of the menu the user may open, and their labels are in the tool's description, so the agent needs no call to list them. A route with a parameter in its path is left out unless its menu entry links to it with `to`. The toolset's context is the page of the menu that is open, also when the user is below it, e.g. on an edit page.

## Page tree

`PagesPage` registers the toolset of the page tree, with its category as the context. The admin's navigation toolset offers `open_page_tree_node`, which opens the editor of a page tree node from any page, to users who may open the page tree. It needs the path of a category's page tree below the content scope, where the project mounts `PagesPage`, and adds the node's `/<id>/edit` itself. Set the path in the page tree config:

```tsx
<DextinityConfigProvider
    pageTree={{
        categories: pageTreeCategories,
        documentTypes: pageTreeDocumentTypes,
        getBasePath: (category) => `/pages/pagetree/${categoryToUrlParam(category)}`,
    }}
>
```
