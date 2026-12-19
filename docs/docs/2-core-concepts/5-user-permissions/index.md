---
title: User Permissions
sidebar_position: 5
---

Dextinity handles authorization with a User Permissions system. For authentication, see
[Authentication](/docs/core-concepts/authentication).

## Key concepts

The user permissions system

- streamlines authorization throughout the application
- not only checks operations but also the handled data
- relies on external user handling
- allows assigning permissions by code as well as in the admin panel
- offers an admin panel that works out of the box

Dextinity checks authentication in two dimensions:

**Permissions** are used for access control to specific resolvers or controllers.

**Content Scopes** (also referred to as scopes) are used to control which data is allowed to be
handled (see [documentation about content scopes](/docs/core-concepts/content-scope)).

Users in Dextinity possess permissions and scopes. Every operation is assigned to one or more
permissions and handles data that is bound to a scope. The system then tries to match if the
requested permissions and scopes are covered by the user's permissions and scopes.

There are no roles as they can easily be represented as a combination of permissions. Furthermore,
the ability to check scopes is more powerful than just being assigned a single role.

## Important types

- `User` is provided by Dextinity as an interface so that it's possible to enhance the type by
  TypeScript module augmentation. By default, a ` User` object contains the fields `id`, `name` and
  `email`.
- `CurrentUser` is used as a GraphQL-type and is returned by `@GetCurrentUser`. It's not
  customizable and enhances the default `User` type with the current permissions and scopes.
- `ContentScope` is provided as an interface and should be augmented in the application.
- `Permission` is a string union type of the core permissions (`CorePermission`) and the permissions
  the application adds. To add permissions, define them in an enum and add the enum to
  `PermissionOverrides` by module augmentation. Then pass the enum as `AppPermission` to the
  `UserPermissionsModule` (see [Setup](./1-setup.md)):

```ts title="api/src/auth/app-permission.enum.ts"
export enum AppPermission {
    news = "news",
    products = "products",
}

registerEnumType(AppPermission, { name: "AppPermission" });
```

```ts title="api/src/auth/permission.interface.ts"
import type { AppPermission } from "@src/auth/app-permission.enum";

declare module "@dextinity/cms-api" {
    export interface PermissionOverrides {
        app: AppPermission;
    }
}
```

In the admin, augment `PermissionOverrides` of `@dextinity/cms-admin` with the generated
`GQLPermission` type.
