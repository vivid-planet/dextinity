---
"@dextinity/cms-admin": minor
---

Export the building blocks of the SEO block and the page tree select

This allows projects to build their own variants of `createSeoBlock` and `PageTreeSelect`, for instance an SEO block whose alternative links use a link block, or a page tree select whose dialog allows selecting a page from another content scope.

The following are now exported:

- **SEO block**: `Collapsible`, `CollapsibleSwitchButtonHeader`, `useSeoTagGeneration`, `SeoTag`, `useSitemapChangeFrequencyFormOptions`, `useSitemapPagePriorityFormOptions`
- **Page tree**: `createPagesQuery`, `GQLPagesQuery`, `GQLPagesQueryVariables`, `usePageTree`, `PageTreePage`, `GQLPageTreePageFragment`, `PageTreeContext`, `PageTreeTableRow`, `PageTreeRowDivider`, `PageInfo`, `PageLabel`, `PageVisibilityIcon`, `usePageTreeConfig`, `PageTreeConfig`, `usePageTreeNodeDocumentAnchors`
- **Page search**: `PageSearch`, `usePageSearch`, `PageSearchApi`, `PageSearchMatch`
