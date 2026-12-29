---
title: Action Log
---

The action log stores a snapshot of an entity each time it's created, updated or deleted, together with the action and the user who made the change. In the admin, editors open the versions of an entity, compare two of them, and see the changes of all logged entities on one page.

:::tip
The `dextinity-action-log` [agent skill](../../11-agent-skills/index.md) adds the action log to an entity, in the API and in the admin.
:::

## API

### Register the module

Register `ActionLogsModule` once in your `AppModule`:

```ts
import { ActionLogsModule } from "@dextinity/cms-api";

@Module({
    imports: [
        // ...
        ActionLogsModule.forRoot(),
    ],
})
export class AppModule {}
```

The `ActionLog` table comes with the migrations of `@dextinity/cms-api`. Redirects and user permissions are logged as soon as the module is registered. In a project with the Brevo module, so are the Brevo config, email campaigns and target groups.

### Log an entity

Decorate the entity with `@ActionLogs()`:

```ts
import { ActionLogs, RequiredPermission } from "@dextinity/cms-api";

@Entity()
@ObjectType()
@RequiredPermission("products")
@ActionLogs()
export class Product extends BaseEntity {
    @Property({ type: "json" })
    @Field(() => ProductContentScope)
    scope: ProductContentScope;

    // ...
}
```

The entity doesn't need to extend `BaseEntity`, but the API fails at startup unless it meets these requirements:

- It has a single primary key. The action log stores one ID per entity.
- It has a class-level `@RequiredPermission`. The `actionLogs` query returns the entries of an entity type only to users with this permission in the requested scope. With `DisablePermissionCheck`, the API starts, but only system users may read the entity's action log, so use a real permission.
- When that permission checks the scope, the entity has a `scope` property or [`@ScopedEntity`](../../2-core-concepts/5-user-permissions/2-access-control.md#scope-check). Otherwise, set `skipScopeCheck` in `@RequiredPermission`.

### What a snapshot contains

The snapshot holds the entity's own fields, the ID of each entity it references through a many-to-one or owning one-to-one relation, and the sorted IDs of the entities selected in each owned many-to-many relation, for instance the tags of a product. Changing only such a selection logs an update of the entity as well. Other collections, like one-to-many relations, aren't stored.

A change on the inverse side of a many-to-many relation, for instance of the products of a tag, is only logged reliably if the tags of the added and removed products are loaded before the change. A selected entity that is created in the same flush is missing in the snapshot if the database generates its ID.

:::caution
Every user who may read the action log of an entity reads its complete snapshot, including fields the GraphQL API doesn't return, or only returns with a stricter permission. Mark such fields with `hidden: true` to leave them out of the snapshot:

```ts
@Property({ hidden: true })
apiToken: string;
```

This also leaves out the IDs of a hidden relation, including a many-to-many selection.

:::

Entries aren't deleted, also not when the entity is deleted. Keep this in mind for entities that hold personal data.

### Name the entries

Each entry has a `displayName`, which the admin shows as its name. It is the `name` of the entity's [`@EntityInfo`](../../2-core-concepts/7-dependencies/index.md#1-api-add-entityinfo-to-entity), read from the entry's snapshot, so it still names the entity after it was deleted:

```ts
@EntityInfo<Product>({ name: "title", secondaryInformation: "slug" })
```

`displayName` is `null` when the `@EntityInfo` is a SQL query, or when its `name` is a path through a relation, like `product.title`. The admin then shows the entity's ID.

### Log changes of console jobs

The user of an entry comes from the request. A change without a signed-in user, for instance from a console job, is logged with the user ID `unknown` and writes a warning to the log. To log the changes of console jobs with your system user, run the commands inside `UserStorageService.runWith()` in `console.ts`:

```ts
import { UserStorageService } from "@dextinity/cms-api";

await app.get(UserStorageService).runWith({ user: SYSTEM_USER_NAME }, async () => {
    await CommandFactory.runApplication(app);
});
```

## Admin

### Show the versions of an entity

`ActionLogButton` opens a dialog with the versions of one entity, where two versions can be compared. Add it to the toolbar of the entity's edit page:

```tsx
import { ActionLogButton } from "@dextinity/cms-admin";

<ToolbarActions>
    {id && <ActionLogButton entity="Product" entityId={id} name={product.title} />}
    <SaveBoundarySaveButton />
</ToolbarActions>;
```

`entity` is the class name of the entity in the API. `name` is shown in the dialog's title.

### Show all entries of an entity type

`ActionLogsGrid` lists every entry of one entity type, including the entries of deleted entities. Show it on its own page, for instance opened from the toolbar of the entity's grid:

```tsx
import { ActionLogsGrid } from "@dextinity/cms-admin";

<StackPage
    name="action-log"
    title={intl.formatMessage({ id: "products.actionLog", defaultMessage: "Action Log" })}
>
    <StackToolbar>
        <ToolbarBackButton />
        <ToolbarAutomaticTitleItem />
    </StackToolbar>
    <ActionLogsGrid entity="Product" />
</StackPage>;
```

Below the name of an entry, the grid shows the entity's ID. Pass `renderEntitySecondaryText` to show something else from the snapshot, for instance the name of a related entity that the snapshot only holds the ID of.

`ActionLogButton` and `ActionLogsGrid` read the entries in the current content scope. Pass `scope` when the entity's scope differs from it, for instance when the entity has fewer scope dimensions.

### Open the action log from a more actions menu

When a toolbar already has a `CrudMoreActionsMenu`, add `ActionLogMenuItem` to its `overallActions` instead of a separate button. With `openIn="page"`, it activates the stack page named `action-log` of the surrounding `StackSwitch`, like the page with the `ActionLogsGrid` above. With `openIn="dialog"`, it opens the versions of one entity, like `ActionLogButton`, and takes the same `entity`, `entityId`, `name` and `scope`:

```tsx
import { ActionLogMenuItem } from "@dextinity/cms-admin";

<CrudMoreActionsMenu overallActions={[<ActionLogMenuItem key="actionLog" openIn="page" />]} />;

<CrudMoreActionsMenu
    overallActions={[
        <ActionLogMenuItem
            key="actionLog"
            openIn="dialog"
            entity="Product"
            entityId={id}
            name={product.title}
        />,
    ]}
/>;
```

The menu removes its items when it closes, so the dialog is rendered by `ActionLogDialogProvider`. Add it once in `App.tsx`, inside the `ContentScopeProvider`:

```tsx
import { ActionLogDialogProvider } from "@dextinity/cms-admin";

<ContentScopeProvider>
    {() => <ActionLogDialogProvider>{/* ... */}</ActionLogDialogProvider>}
</ContentScopeProvider>;
```

### Show the changes of all entities

`GlobalActionLogPage` lists the entries of all logged entities that the user may read. Add it to the master menu. It requires the `actionLog` permission:

```tsx
import { GlobalActionLogPage } from "@dextinity/cms-admin";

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
