---
name: dextinity-action-log
description: Adds the action log of @dextinity/cms-api and @dextinity/cms-admin to an entity in a Dextinity project, so every create, update and delete stores a snapshot with the user, and editors see and compare the versions in the admin. TRIGGER when the user asks to log the changes of an entity, add an action log, version history, change history or audit log to an entity, add an ActionLogButton or ActionLogsGrid, or set up the global action log page.
---

# Dextinity Action Log

Logs the changes of one or more entities in the action log and shows them in the admin. The documentation is in `docs/docs/3-features-modules/16-action-log/index.md` of the Dextinity repository, published as "Action Log" under "Features & Modules".

## Workflow

1. [Set up the action log once per project](#step-1--set-up-the-action-log-once-per-project)
2. [Log the entity in the API](#step-2--log-the-entity-in-the-api)
3. [Show the action log in the admin](#step-3--show-the-action-log-in-the-admin)
4. [Verify](#step-4--verify)

Do step 1 only if the project doesn't have it yet. Repeat steps 2 and 3 for each entity.

---

## Step 1 — Set up the action log once per project

Check each item and add what is missing:

- **API `app.module.ts`:** `ActionLogsModule.forRoot()` from `@dextinity/cms-api` in the `imports`. The `ActionLog` table comes with the migrations of `@dextinity/cms-api`, so no project migration is needed.
- **API `console.ts`:** the commands run inside `UserStorageService.runWith()`, with the name the project already uses for its system user (often a `SYSTEM_USER_NAME` constant). Without it, every change of a console job is logged with the user ID `unknown` and writes a warning, which means thousands of lines for fixtures:

```ts
await app.get(UserStorageService).runWith({ user: SYSTEM_USER_NAME }, async () => {
    await CommandFactory.runApplication(app);
});
```

- **Admin master menu:** a route to `GlobalActionLogPage` from `@dextinity/cms-admin` with `requiredPermission: "actionLog"`, usually below the system or settings entries:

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

Users need the `actionLog` permission to open this page. Mention this to the user; don't change how the project grants permissions.

## Step 2 — Log the entity in the API

Add `@ActionLogs()` from `@dextinity/cms-api` to the entity class. The API fails at startup unless the entity meets these requirements, so check each before adding the decorator:

| Requirement                                                                         | If missing                                                                                                                                                                                                                                                  |
| ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A single primary key                                                                | Stop and tell the user. The action log stores one ID per entity.                                                                                                                                                                                            |
| A class-level `@RequiredPermission` on the entity (not only on the resolver)        | Add the permission that the entity's resolver uses. If the resolver uses `DisablePermissionCheck`, stop and ask the user for a real permission: with `DisablePermissionCheck` on the entity, the API starts, but only system users may read its action log. |
| If the permission checks the scope: a `scope` property or `@ScopedEntity` on entity | Add `@ScopedEntity` if the scope comes from a related entity. For an entity without a scope, set `skipScopeCheck: true` instead.                                                                                                                            |

```ts
@Entity()
@ObjectType()
@RequiredPermission("products")
@ActionLogs()
export class Product extends BaseEntity {
    // ...
}
```

Then check these points:

- **Sensitive fields.** The snapshot stores all own fields of the entity, including fields without `@Field` and fields that a `@ResolveField` protects with a stricter permission. Every user who may read the entity's action log reads the snapshot. Look for tokens, passwords, internal notes and personal data that only some users may see. Propose `hidden: true` on the `@Property` for each of them and let the user decide. This includes relations whose ID only some users may see: `hidden: true` on a many-to-one, one-to-one or many-to-many relation leaves its IDs out of the snapshot.
- **Name of the entries.** The admin names each entry with the `name` of the entity's `@EntityInfo`. If the entity has no `@EntityInfo`, add the object form with a plain property of the entity, for instance `@EntityInfo<Product>({ name: "title", secondaryInformation: "slug" })`. A SQL `@EntityInfo` or a `name` path through a relation (`product.title`) gives no name, so the admin shows the ID.
- **Relations.** The snapshot holds the ID of a many-to-one or owning one-to-one relation and the sorted IDs selected in an owned many-to-many relation, not the related entities. Other collections, like one-to-many relations, aren't stored. Tell the user when the entity's important data lives in such a collection, because those changes won't show up in the log. Also tell the user when a mutation changes a many-to-many selection on the inverse side, for instance `tag.products.set(...)`: the change is only logged reliably if the `tags` of the added and removed products are loaded before it.

## Step 3 — Show the action log in the admin

`entity` is always the class name of the entity in the API, for instance `"Product"`.

**Versions of one entity.** Add `ActionLogButton` from `@dextinity/cms-admin` to the toolbar of the entity's edit page, before the save button, and only when an ID exists:

```tsx
<ToolbarActions>
    {id && <ActionLogButton entity="Product" entityId={id} name={product.title} />}
    <SaveBoundarySaveButton />
</ToolbarActions>
```

If the edit page uses an `EditDialog` instead of a page, put the button in the dialog's form or leave it out and ask the user.

If the toolbar already has a `CrudMoreActionsMenu`, add `<ActionLogMenuItem key="actionLog" openIn="dialog" entity="Product" entityId={id} name={product.title} />` to its `overallActions` instead of the button. The dialog is rendered by `ActionLogDialogProvider`: if `App.tsx` doesn't have it yet, add it inside the `ContentScopeProvider`, around the routes. Without it, clicking the menu item throws an error.

**All entries of the entity type.** Add a `StackPage` with `ActionLogsGrid` next to the entity's grid page, and a toolbar button on the grid that activates it:

```tsx
<StackPage name="action-log" title={intl.formatMessage({ id: "products.actionLog", defaultMessage: "Action Log" })}>
    <StackToolbar scopeIndicator={<ContentScopeIndicator global />}>
        <ToolbarBackButton />
        <ToolbarAutomaticTitleItem />
    </StackToolbar>
    <ActionLogsGrid entity="Product" />
</StackPage>
```

Follow the `dextinity-admin-pages` skill for the page and the button. Match the `scopeIndicator` to the entity's other pages. If the grid toolbar has a `CrudMoreActionsMenu`, add `<ActionLogMenuItem key="actionLog" openIn="page" />` to its `overallActions` instead of the button. It activates the stack page named `action-log`, so keep that name.

**Options for both components:**

- `scope`: both read the entries in the current content scope. Pass the entity's scope when it differs, for instance when the entity has fewer scope dimensions than the content scope.
- `renderEntitySecondaryText` (`ActionLogsGrid` only): the grid shows the entity's ID below the name. Pass a function of the snapshot and the ID to show something more useful, for instance the name of a related entity that the snapshot only holds the ID of.

## Step 4 — Verify

1. Start the API. It throws at startup if an entity with `@ActionLogs()` misses one of the requirements of step 2; fix the entity and start again.
2. Check that the GraphQL schema regenerated without errors.
3. Run the project's lint and type checks for API and admin.
4. If the admin is running, change the entity, open its action log and compare the two newest versions.

Report to the user which entities are logged, which fields you proposed to hide, and whether users still need the `actionLog` permission.
