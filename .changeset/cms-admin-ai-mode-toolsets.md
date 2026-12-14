---
"@dextinity/cms-admin": minor
---

Add AI Mode toolsets, so that a page can offer its context and tools to the chat of the Dextinity AI Hub

The AI Mode is experimental: its exports are marked `@experimental` and may change in a minor release.

A page registers an AI Mode toolset with `useAiModeToolset`, or with the `AiModeToolset` component for a toolset that other toolsets are rendered in. A toolset has a description of what the user is looking at, a small context, and the tools the agent can call while the page is open. The chat of the AI Mode reads them. A tool that changes the page and is still running when the page closes tells the agent that its changes were lost with the page. A tool that opens a page returns `waitForOpenedPage` of its helpers, so that the agent gets its result only once the admin shows what the tool opened, together with the tools available now and those of the previous page that are gone. Without an `AiModeProvider`, a toolset does nothing.

An entity's grid and form get their tools without writing any:

- `useAiModeDataGridToolset` lets the agent read the rows of a grid with server-side filtering, sorting, and pagination, change its search, filters, sorting, and page, and open a row.
- `AiModeFormToolset`, rendered inside a `FinalForm`, lets the agent read the form's fields and fill them in as unsaved changes, which the user saves, including any block of a block field, however deeply it is nested.

The grid and the form of the redirects offer their tools this way.

**Example**

```tsx
// In the component that renders the grid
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

// Inside the FinalForm of the form
<AiModeFormToolset
    entityName="news"
    entityLabel="news article"
    id={id}
    fields={[
        { name: "title", label: intl.formatMessage({ id: "news.title", defaultMessage: "Title" }), type: "text" },
        { name: "date", label: intl.formatMessage({ id: "news.date", defaultMessage: "Date" }), type: "date" },
    ]}
/>;
```

A page that edits blocks outside a form, such as the content, the stage, and the SEO settings of a page, offers the same block editing with `createAiModeEditBlocksTool`, and reports the blocks with their routes and fields with `summarizeBlockStateForAiMode`.

The page tree registers its own toolset. `MasterMenuRoutes` registers the toolset of the admin's navigation, which lets the agent open the pages of the master menu the user may open from any page, and the editor of a page tree node if the page tree config has the path of the page tree:

```tsx
<DextinityConfigProvider
    pageTree={{
        // ...
        getBasePath: (category) => `/pages/pagetree/${categoryToUrlParam(category)}`,
    }}
>
```

On the DAM page, the agent reads what the grid shows, searches and pages it, opens folders, and opens the form of a file, whose title, alternative text, and license it fills in as unsaved changes. The dialog that chooses a file offers none of this, so that the agent doesn't navigate in it.
