---
"@dextinity/cms-admin": minor
---

Add `useAiModePageTreeDocumentToolset`, which gives the editor of a page tree document the AI Mode tools to read the document and edit its blocks

The editor calls it with what `usePage` returns and the root blocks passed to `createUsePage`. The agent gets tools named after the document type, e.g. `get_page_state`, which summarizes every root block, including unsaved changes, and `edit_page_blocks`, which changes any block of them.

**Example**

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
