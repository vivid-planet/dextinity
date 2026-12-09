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

`ActionLogsGrid` names each entry by the first non-empty of the snapshot fields `name`, `title`, `label`, `slug` and `description`. Pass `getDisplayName` when the entity is named differently:

```tsx
<ActionLogsGrid entity="Customer" getDisplayName={(snapshot) => `${snapshot.firstName} ${snapshot.lastName}`} />
```

Below the name, the grid shows the entity's ID. Pass `renderEntitySecondaryText` to show something else, for instance the name of a related entity that the snapshot only holds the ID of.

`ActionLogButton` and `ActionLogsGrid` read the entries in the current content scope. Pass `scope` when the entity's scope differs from it, for instance when the entity has fewer scope dimensions.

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
