---
"@dextinity/cms-admin": minor
---

Add components to show the action log

- `ActionLogButton` opens the versions of a single entity and compares two of them. The versions can be filtered by version and date
- `ActionLogsGrid` lists every entry of one entity type, including the entries of deleted entities. The entries can be filtered by action
- `GlobalActionLogPage` lists the entries of all logged entities and can be filtered by action and entity type. A row action opens the versions of the entity of that row, across all scopes the user may read

**Example**

```tsx
<ActionLogButton entity="Product" entityId={id} name={product.title} />
<ActionLogsGrid entity="Product" />
```

`ActionLogsGrid` names each entry with the `displayName` of the API, which is the `name` of the entity's `@EntityInfo`. An entry without a `displayName` shows only the ID of its entity.

Below the name, the grid shows the entity's ID. Pass `renderEntitySecondaryText` to show something else, for instance the name of a related entity that the snapshot only holds the ID of.

To open the action log from a `CrudMoreActionsMenu`, add an `ActionLogMenuItem` to its `overallActions`. With `openIn="dialog"`, it opens the versions of the entity, like `ActionLogButton`. This needs an `ActionLogDialogProvider` above the menu, for instance in `App.tsx` inside the `ContentScopeProvider`. With `openIn="page"`, it activates the stack page named `action-log`:

```tsx
<CrudMoreActionsMenu
    overallActions={[<ActionLogMenuItem key="actionLog" openIn="dialog" entity="Product" entityId={id} name={product.title} />]}
/>

<CrudMoreActionsMenu overallActions={[<ActionLogMenuItem key="actionLog" openIn="page" />]} />
```

`ActionLogButton`, `ActionLogMenuItem` and `ActionLogsGrid` read the entries in the current content scope. Pass `scope` when the entity's scope differs from it, for instance when the entity has fewer scope dimensions.

The redirects page shows the action log of all redirects, and the redirect form shows the versions of the redirect.

Add `GlobalActionLogPage` to the master menu. It requires the `actionLog` permission:

```tsx
{
    type: "route",
    primary: <FormattedMessage id="menu.actionLog" defaultMessage="Action Log" />,
    route: {
        path: "/system/action-log",
        element: <GlobalActionLogPage />,
    },
    requiredPermission: "actionLog",
}
```
