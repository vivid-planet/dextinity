---
title: AI Mode Toolsets
---

# Toolsets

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

- The context is sent to the agent whenever it changes, so keep it small. Return larger state from a tool, which the agent calls when it needs it (see [Context](#context)).
- The tools are available to the agent only while the toolset is mounted, so the agent sees only the tools of the page that is open. A call that arrives for a tool whose page is gone gets an answer that says so. So does a call of a tool that isn't read-only whose page closes while the call runs, e.g. while a block edit loads a DAM file: the changes it made to the page's state are lost with the page, although the handler succeeded. A read-only tool's result is returned as it is, because such a tool may close its page on purpose, e.g. to open a form.
- A tool's name must be unique among the mounted toolsets, and must not be the name of a tool of the MCP server either: the chat gives a tool whose name another tool already has a suffix (`_2`), which no description mentions. The AI Mode leaves out a tool whose name an outer toolset already has, and logs an error.
- The toolset is registered again on every render, so that the handlers are always those of the latest render. Only a change of the description, the context, or the tools' definitions reaches the agent, so the toolset needn't be memoized.
- A handler gets the arguments of the call and, as its second argument, helpers for what the chat owns rather than the page: `clearTextSelection` clears the [selected text](#selected-text), e.g. after a tool changed the content it was selected in, and `waitForOpenedPage` lets a tool that opens a page return once the agent can use that page's tools, see [Tools that open a page](#tools-that-open-a-page).

Use the `AiModeToolset` component instead of the hook for a toolset that other toolsets are rendered in, e.g. a page that opens its editor in a stack. The agent then gets the inner toolsets after it, so it reads the toolsets from the outside in. With the hook, the inner toolset would register first, because React runs the effects of children first.

### Which toolset a tool belongs to

A tool belongs to the toolset of the page it needs:

- A tool that works on what a page shows, e.g. one that reads the rows of a grid, belongs to that page's toolset. The agent opens the page with `open_admin_page` first.
- A tool that needs nothing of a page but an ID, because it only navigates, can belong to the toolset of the admin's navigation, so the agent reaches it in one step from anywhere, e.g. `open_page_tree_node`. Offer it only to the users who may open its target.
- A tool that opens something only a page lists stays in that page's toolset, e.g. `open_<entity>_form` of an entity's grid: the agent finds the IDs only on the grid, so it is there anyway when it opens one.

Every tool of the admin's navigation is in the chat on every page, so it only gets tools that open something.

### Tools that open a page

The chat sends its tools with every request, and the result of a tool call goes back with the next one. A page that opens registers its toolset only once it has rendered, and a form often only once its query has loaded. If a tool that opens a page returned right away, the next request would still have the tools of the page that was open before: the agent couldn't fill in the form it just opened, and would call the tools of a page that is gone.

So a tool that opens a page returns `waitForOpenedPage` of its helpers:

```ts
handler: (args, { waitForOpenedPage }) => {
    openEditForm(id);
    return waitForOpenedPage({
        result: `Opened the form of the row ${id}.`,
        isOpen: ({ toolsets }) => toolsets.some((toolset) => toolset.id === "news_form" && toolset.context?.id === id),
    });
},
```

`AiModeFormToolset` registers its toolset as `<entityName>_form`, with the ID of the entity in its context, or `null` in the form for a new one.

It resolves once `isOpen` returns true for the mounted toolsets and the pathname. A tool that knows what it opens waits for that toolset: `open_<entity>_form` and `open_dam_file` for the form of the entity with that ID, `open_dam_folder` for the DAM grid in that folder, and `open_page_tree_node` for the editor of that node. `open_admin_page` knows nothing of the page it opens, which may register its toolsets once its data has loaded, or none. It waits for the route to change, and then with `quietPeriodMs` until no toolset has changed for a second, so a page without tools needs no flag in the menu.

The result tells the agent which tools the page added and which tools of the page that was open before are gone, or that the tools stay the same. If the admin doesn't show the page within 10 seconds, the call still succeeds, with a note that the page may offer no tools of its own, still be loading, or that a dialog may be open, e.g. the one that asks the user whether to discard unsaved changes.

### Context

The agent needs to see what the user edits, including unsaved changes, which exist only in the state of the page. Pushing the content with every change would cost too many tokens: the block state of a page is tens of kilobytes of JSON and changes with every keystroke. Pulling it only on demand leaves the agent unaware of what is open and whether it changed. So split it:

- **Push** what keeps the agent oriented in the toolset's context: e.g. for a page editor, the IDs of the page and its page tree node, its path, the open root block, the selected block, and whether it has unsaved changes. The chat also pushes the content scope, the pathname, and the selected text. This costs a few hundred bytes per update, and the updates are debounced.
- **Pull** the content with a tool, e.g. `get_page_state`, which computes it when it is called, so it is never stale.

`summarizeBlockStateForAiMode` reduces the state of a block to what the agent can act on, because the full state of a page overflows its context:

- the nested blocks with their keys, types, and visibility, and the route of every block in a list, which is what the [tool that edits blocks](./3-editing-blocks.md) takes,
- the DAM files, links (page tree node, URL, email address, or phone number), and YouTube and Vimeo videos, attached to the block that references them, whose IDs the agent can pass to the tools of the MCP server,
- the fields of every block by name: its strings, numbers, and booleans, and lists of them, such as the alternative links of the SEO block. A request like "improve my meta description" or "make this heading an h3" needs to know which field holds what. The fields of a block in a list are next to it, those of the root block at the top. Unset fields are left out,
- the blocks inside a block that aren't in a list, e.g. of a composite block's block field or the active variant of a one-of block, under `childBlocks` by the segment of their route, with the route and their own fields, e.g. `{ title: { route: "content/<key>/title", fields: { text: "…" } } }`. They are kept apart from the block's own fields, because the agent sets a field in the props of an update of the block, but addresses a block by its route. A field such as the copyright notice of a footer is otherwise easily taken for a block, and the other way round,
- the texts of `extractTextContents` that aren't the value of a field, e.g. of rich text, attached to the block they belong to.

Hidden blocks are listed with their fields, texts, files, links, and videos, and marked as hidden, so that the agent can edit them. The inactive variants of a one-of block contribute nothing. Links inside rich text are included. Media and DAM metadata, rich text internals, and nested objects that aren't blocks are left out. The fields are found through the blocks' `children`; below a block without them, only the block's own fields are reported. This covers every block, the SEO block and a project's own blocks alike.

### Selected text

The chat pushes the text the user has selected in the admin as `selection` (`{ text, isTruncated }`, or `null`), so that a request like "improve this text" works. It is context rather than a tool, because with a tool, the agent would have to guess that "this text" means it should call one. Text longer than 2000 characters is cut off and marked as truncated, so that selecting the whole page doesn't fill the agent's context.

The selection is read from the DOM, from the document for the rich text editor and the rest of the page, and from the focused element for a text field. A selection change caused by the chat is ignored: clicking into the chat to ask about the selection moves the document's selection away from it, and the selection must stay until the agent has read it. Clicking elsewhere in the admin replaces it. The chat clears it on navigation, and a tool that changes the content the text was selected in clears it with `clearTextSelection`, because the selected text may no longer be there.

The agent gets the text only, not where it is in the block. To change it, it rewrites the text of the block that contains it.

### Tool descriptions

The descriptions are where the agent learns how to use the tools, so they say more than what a tool does:

- Name the kinds of requests a tool is for, and tell the agent to apply a change with it instead of writing it into the chat. Without that, the agent answers a request like "shorten the intro" with the new text in the chat.
- The description of a tool that reads should name the tool that changes what it reports.
- A tool description may be at most 4096 characters long. Put what concerns a single parameter into that parameter's description.

### Approval

The chat runs a tool without asking only if its `readOnlyHint` is `true`, and shows the call with an approve and a reject button otherwise. The description of a tool that isn't read-only should tell the agent about the approval, so that the agent calls the tool instead of asking for permission in the chat first, which would ask the user twice.

While the chat waits for the approval, the user can open another entity, whose page has a tool of the same name, e.g. `set_news_form_values`. Give a toolset whose tools change one entity its `targetId`, e.g. the ID of the entity. Every tool of the toolset that isn't read-only then takes the `targetId` as an argument, and the chat refuses a call whose `targetId` isn't that of the toolset when the call runs. `AiModeFormToolset` and `useAiModePageTreeDocumentToolset` set it to the ID of the entity and of the page tree node. A form for a new entity gets a random `targetId` when it opens, so that an edit made for it doesn't run in another form for a new entity.

Mark a tool that only navigates or changes what a page shows as read-only too, e.g. `open_admin_page` or the tools that change a grid's view and open a form. It changes no data, and an approval for every step slows the agent down without protecting anything. Unsaved changes aren't lost by it, because the admin asks the user before it leaves a page with unsaved changes.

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

The tools are named after the entity, so that the tools of different entities never have the same name, and each description can name the entity and its fields:

- `get_<entity>_grid_rows` returns the rows of the page the grid shows, with the values of its columns that are text, numbers, or booleans. A column with a `valueGetter` gives the value the getter returns, e.g. the name of a related entity. A column that renders a block preview is left out. While the grid's query is loading, e.g. right after the view changed, the tool says so rather than returning the rows of the previous view.
- `set_<entity>_grid_view` changes the search, the filters, the sorting, or the page. Its description lists the filterable columns with the operators of their type and the options of a select. It refuses any other operator, and a value that doesn't fit the column, rather than letting the API's error replace the grid with an error page. A new search or filter goes back to the first page, as it does in the grid.
- `open_<entity>_form` opens the form of a row, or the form for a new one. Leave out `openEditForm` for a grid whose rows have no form, and `openAddForm` for a grid without a form for a new entity.

The tools read and change what the user sees rather than calling the API themselves, which keeps the permissions where they are: the grid's query goes through the API's guards, as it does without the AI Mode.

Don't use it for a grid that loads its rows without the grid's filter, sorting, and page: changing the view would change nothing the user sees. A grid that shows all its rows on one page, e.g. one whose rows are reordered by dragging, passes `onPaginationModelChange: undefined` in `dataGridProps`. The tools then offer no page, and refuse one.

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

| Type          | Value                                                                                                                                              |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `text`        | A string                                                                                                                                           |
| `date`        | A date in the format `YYYY-MM-DD`                                                                                                                  |
| `boolean`     | `true` or `false`                                                                                                                                  |
| `select`      | One of the `options`                                                                                                                               |
| `multiSelect` | A list of the `options`                                                                                                                            |
| `reference`   | An option of `loadOptions`, e.g. of an `AsyncSelectField`, or a list of them with `multiple`                                                       |
| `block`       | A block, e.g. an image, a link, or a blocks block, which the agent changes like the blocks of a page (see [Editing blocks](./3-editing-blocks.md)) |

The form gets these tools:

- `get_<entity>_form_state` returns the values of the fields, which fields the user changed, and which are invalid. A block field is summarized like the content of a page. A `date` field is read as `YYYY-MM-DD` in the user's time zone, as the date picker shows it, also when the form holds a date-time, e.g. one loaded from the API. A selected option is read with its label.
- `set_<entity>_form_values` sets fields as unsaved changes, which the user saves. It refuses a value that doesn't fit its field before it changes any field.
- `get_<entity>_form_options` lists the options of a `select` and `multiSelect` field by value and label, and those of a `reference` field by ID and label. The agent sets the field by value or ID. The options are loaded for the form's current values, so an option that depends on another field is refused when that field is set in the same call: the agent sets the other field first.
- `edit_<entity>_form_blocks` changes the block fields, with routes that start with the field's name.

What to keep in mind for the fields:

- `loadOptions` of a `reference` field gets the form values, for options that depend on another field.
- A `block` field needs the block's name in block-meta (`schemaBlockName`), where the agent looks up the block's fields; without it, the agent can only read the field. The name often differs from the name of the block in the admin, e.g. `NewsContent` for `NewsContentBlock`.
- A field's `description` tells the agent what its type and label don't, e.g. that a price is a number although the form holds it as text, or that a field can only be set once another one is.
- A field the form doesn't list is invisible to the agent. Leave out what the agent can't fill in usefully, such as file uploads.

`AiModeFormToolset` is a component rather than a hook, so that it reads the form with `useForm`, and only it re-renders when the form's state changes, not the form.

The redirects of `@dextinity/cms-admin` offer their grid and form this way. The DAM, whose grid shows folders and files and has a search of its own, offers tools of its own to read what the grid shows, search and page it, and open folders and files; the form of a file uses `AiModeFormToolset`. Only the DAM page offers them, not the dialog that chooses a file.

## Admin navigation

`MasterMenuRoutes` registers the toolset of the admin's navigation, which is on every page. Its `open_admin_page` opens a page of the master menu, e.g. the assets or the redirects. The pages are those of the menu the user may open, and their labels are in the tool's description, so the agent needs no call to list them, and can't open a page the menu hides from the user. A route with a parameter in its path is left out unless its menu entry links to it with `to`. The toolset's context is the page of the menu that is open, also when the user is below it, e.g. on an edit page.

## Page tree documents

`useAiModePageTreeDocumentToolset` gives the editor of a page tree document tools named after its document type, e.g. `get_page_state` and `edit_page_blocks` for a page, or `get_link_state` and `edit_link_blocks` for a link. Call it in the editor with what `usePage` returns and the root blocks passed to `createUsePage`, each named by its key in the document. The query of `createUsePage` must select the `id` of the page tree node: the editor stays mounted when it opens another node and keeps the previous node's state until the new one has loaded, so the toolset registers only once the state belongs to `pageTreeNodeId`.

```tsx
const { pageState, setPageState, hasChanges } = usePage({ pageId: id });

useAiModePageTreeDocumentToolset({
    pageTreeNodeId: id,
    pageState,
    setPageState,
    hasChanges,
    rootBlocks: [
        { name: "content", block: PageContentBlock, schemaBlockName: "PageContent" },
        { name: "stage", block: StageBlock, schemaBlockName: "Stage" },
        { name: "seo", block: SeoBlock, schemaBlockName: "Seo" },
    ],
    tabs: [
        { key: "content", rootBlock: "content" },
        { key: "stage", rootBlock: "stage" },
        { key: "config", rootBlock: "seo" },
        { key: "dependents" },
        { key: "dependencies" },
    ],
});
```

- The state tool, e.g. `get_page_state`, summarizes every root block with `summarizeBlockStateForAiMode`.
- The block editing tool, e.g. `edit_page_blocks`, changes any block of the root blocks, as `createAiModeEditBlocksTool` does (see [Editing blocks](./3-editing-blocks.md)). The blocks an insertion may add are those `isBlockSupported` of the blocks config allows in the content scope.
- The description of the block editing tool gives examples of the requests it is for, by default those of a page, e.g. to rewrite a text or to add a section. Pass `useCaseExamples` for a document that isn't a page with sections, e.g. for a link: `"to switch the link to another type, e.g. from an internal to an external link, or to change what it links to"`.
- `tabs` lists the tabs of the editor's `BlockAdminTabs` in their order, with the root block each one shows. The agent gets the open root block and the path of the open block, so it knows what the user is looking at. List every tab, also those without a root block, such as the dependents: the URL of the first tab has no segment of its own, so a segment that isn't the key of a later tab is the key of a block in the first tab. Leave it out for an editor without tabs.
- The query of `usePage` should fetch the node's `path`, which the agent gets with the state.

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

When the page that is open has unsaved changes, the admin asks the user before it opens the node, as on any navigation. The tool returns once the editor shows the node. While the user decides, or if they stay on the page, it returns after the timeout with a note that a dialog may be open, see [Tools that open a page](#tools-that-open-a-page).
