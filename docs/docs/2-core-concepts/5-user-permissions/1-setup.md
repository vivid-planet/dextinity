---
title: Setup
---

## API

The `UserPermissionsModule` uses async instantiation to allow injecting necessary services.

```ts
UserPermissionsModule.forRootAsync({
    useFactory: (userService: UserService, accessControlService: AccessControlService) => ({
        availableContentScopes: [ ... ],
        userService,
        accessControlService,
    }),
    inject: [UserService, AccessControlService],
    imports: [AuthModule],
}),
```

**Available Content Scopes**

The module needs all scopes available in the system. If this information can only be gathered in runtime, a callback can be used (please make sure to cache the return value as it will be requested at least once per request): `availableContentScopes?: AvailableContentScope[] | (() => Promise<AvailableContentScope[]> | AvailableContentScope[]);`. An `AvailableContentScope` is either a `ContentScope` or `{ scope, label }` to show a label in the admin.

:::note
If a scope dimension has too many values to list (e.g. thousands of products), leave it out of `availableContentScopes`. Use the wildcard `"*"` in `getContentScopesForUser` to grant all its values (see below), and declare the dimension in `availableContentScopeDimensions` to show it in the admin panel.
:::

**Available Content Scope Dimensions**

`availableContentScopeDimensions` lists the content scope dimensions with an optional label for the admin panel. Without it, the dimensions are taken from the keys of `availableContentScopes`. A callback can be used as well.

```ts
availableContentScopeDimensions: [
    { name: "domain", label: "Domain (Website)" },
    { name: "language", label: "Language" },
    { name: "product", label: "Product Category" },
],
```

**System Users**

`systemUsers` lists the names of system users that skip all permission and scope checks, e.g. the user that `createBasicAuthService` authenticates for the site: `systemUsers: [SYSTEM_USER_NAME]`.

**App Permissions**

Pass the enum with the permissions of the application as `AppPermission` next to `useFactory` and `inject`. This adds them to the `Permission` enum in the GraphQL schema (see [Important types](/docs/core-concepts/user-permissions#important-types)).

**User Service**

The User Permissions system does not provide users by itself, so you need to provide a UserService which implements the `UserPermissionsUserServiceInterface`:

```ts
class UserService implements UserPermissionsUserServiceInterface {
    findUser?: (id: string) => Promise<User | null> | User | null;
    findUserOrThrow?: (id: string) => Promise<User> | User;
    findUserForLogin?: (id: string) => Promise<User | null> | User | null;
    findUserForLoginOrThrow?: (id: string) => Promise<User> | User;
    findUsers: (args: FindUsersArgs) => Promise<Users> | Users;
    findUsersByIds?: (ids: string[]) => Promise<Array<User | null>> | Array<User | null>;
    getAccountUrl?: (user: User) => Promise<string> | string;
}
```

When an auth service authenticates a request by the user ID only, the user is loaded with `findUserForLoginOrThrow`, falling back to `findUserOrThrow`. Implement the login-specific methods only if loading the user for the login needs a different code path.

`findUsersByIds` is optional. Implement it to look up several users with one call, for instance one request to the identity provider. Dextinity uses it where it resolves many users in one request, such as the users of the action log entries. Without it, Dextinity calls `findUser` once per user ID.

The JWT auth service created with `createJwtAuthService` builds the user from the JWT itself (`sub`, `name` and `email`) by default. If the JWT has no `name` or `email` string, it loads the user from the User Service instead. Use its `convertJwtToUser` option to convert the JWT yourself, or `shouldInvokeUserService` to load the user from the User Service instead.

:::info
There may exist ready-to-use UserService-libraries that support the identity provider of your choice.
:::

**Access Control Service**

The Access Control Service should extend `AbstractAccessControlService` to use the default implementation of `isAllowed`.

```ts
export interface AccessControlServiceInterface {
    isAllowed(
        user: CurrentUser | SystemUser,
        permission: Permission,
        contentScope?: ContentScope,
    ): boolean;
    getPermissionsForUser?: (
        user: User,
        availablePermissions: Permission[],
    ) => Promise<PermissionsForUser> | PermissionsForUser;
    getContentScopesForUser?: (user: User) => Promise<ContentScopesForUser> | ContentScopesForUser;
}
```

Furthermore, the Access Control Service may provide two methods that allow to programmatically assign permissions and scopes to certain users. These assignments are handled throughout the system in the same way as manually assigned permissions and/or scopes. Moreover, they are also reflected in the admin panel.

It's also possible to add additional properties and meta information to permissions (`validFrom`, `validTo`, `reason`, `requestedBy`, `approvedBy`). Additionally, for admin users, Dextinity also provides the constants `UserPermissions.allPermissions` and `UserPermissions.allContentScopes`.

:::note
`getContentScopesForUser` returns the general scopes for the user but can be overridden for each permission in `getPermissionsForUser`. Please refer to the types that the IDE offers.
:::

`getContentScopesForUser` may use the wildcard value `"*"` for a single content scope dimension to allow any value for it. The wildcard is matched during the content scope check and does not need to be part of `availableContentScopes`.

```ts
getContentScopesForUser(user: User): ContentScopesForUser {
    // Grant access to every language within the "main" domain
    return [{ domain: "main", language: "*" }];
}
```

## Admin

Add the `UserPermissionsPage` component. It takes no props. To customize the page, build your own from the components it is made of, which `@dextinity/cms-admin` exports as well: `UserPermissionsUserGrid`, `UserPermissionsUserPageToolbar`, `UserPermissionsUserPageBasicDataPanel` and `UserPermissionsUserPagePermissionsPanel`.
