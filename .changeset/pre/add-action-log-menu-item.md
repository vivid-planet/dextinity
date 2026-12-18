---
"@dextinity/cms-admin": minor
---

Add `ActionLogMenuItem` to open the action log from a `CrudMoreActionsMenu`

Add it to the `overallActions` of the menu. With `openIn="dialog"`, it opens the versions of the entity, like `ActionLogButton`. This needs an `ActionLogDialogProvider` above the menu, for instance in `App.tsx` inside the `ContentScopeProvider`. With `openIn="page"`, it activates the stack page named `action-log`. Like `ActionLogButton`, it reads the entries in the current content scope, and `scope` overrides it.

**Example**

```tsx
<CrudMoreActionsMenu
    overallActions={[<ActionLogMenuItem key="actionLog" openIn="dialog" entity="Product" entityId={id} name={product.title} />]}
/>

<CrudMoreActionsMenu overallActions={[<ActionLogMenuItem key="actionLog" openIn="page" />]} />
```
