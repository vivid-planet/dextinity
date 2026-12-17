---
"@dextinity/cms-api": minor
---

Add an action log that records a snapshot of an entity on every change

Decorate an entity with `@ActionLogs()` and register `ActionLogsModule.forRoot()` once. Every create, update and delete then stores a snapshot of the entity together with the action and the user who made the change. The entity doesn't need to extend `BaseEntity`. The snapshot contains the entity's own fields, and the ID of each entity it references through a many-to-one or owning one-to-one relation. Fields and relations with `hidden: true` are left out.

```ts
@Entity()
@ObjectType()
@RequiredPermission("products", { skipScopeCheck: true })
@ActionLogs()
export class Product extends BaseEntity {
    // ...
}
```

The user is taken from the request. A change without a signed-in user, for instance from a console job, is logged with the user ID `unknown` and writes a warning to the log. To log the changes of console jobs with your system user, run the commands inside `UserStorageService.runWith()` in `console.ts`:

```ts
await app.get(UserStorageService).runWith({ user: SYSTEM_USER_NAME }, async () => {
    await CommandFactory.runApplication(app);
});
```

The `actionLogs(entity, scope)` query returns the entries of one entity type, and `myActionLogs` returns the entries of all logged entities. Both include the entries of deleted entities and accept a `filter`, for instance by user, date or action (`type`).

Each entry has a `displayName`: the `name` of the entity's `@EntityInfo`, read from the entry's snapshot, so it names the entity after its deletion as well. It is `null` when the `@EntityInfo` is defined by SQL, or when its `name` is a path through a relation, like `product.title`.

`actionLogs` checks the `@RequiredPermission` of the entity against the user in the requested scope. `myActionLogs` requires the new `actionLog` permission and returns only the entries the user could read in the action log of each entity. An entity with `@ActionLogs()` fails at startup when it doesn't have a single primary key, when it has no `@RequiredPermission`, or when that permission checks the scope but the entity has neither a `scope` property nor `@ScopedEntity`.

Redirects and user permissions are logged as soon as the project registers `ActionLogsModule`. The `Redirect` entity requires the `pageTree` permission, like the redirects resolver, and skips the scope check when the project has no redirect scope. The `UserPermission` entity requires the `userPermissions` permission.
