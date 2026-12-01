---
"@dextinity/cms-admin": major
---

Register entities with the new `entityMeta` option of `DextinityConfigProvider`

The `dependencies.entityDependencyMap` option has been removed. Pass the same entries to `entityMeta` instead:

```diff
<DextinityConfigProvider
-   dependencies={{
-       entityDependencyMap: {
-           Page,
-           News: NewsDependency,
-           DamFile: createDamFileDependency(),
-       },
-   }}
+   entityMeta={{
+       Page,
+       News: NewsEntityMeta,
+       DamFile: createDamFileEntityMeta(),
+   }}
>
```

Besides the dependencies, the entries are used by the warnings, the DAM, the image block and the full text search. Each entry implements the new `EntityMeta`, which adds an optional `icon` to `displayName` and `resolvePath`.

These exports are renamed:

- `DependencyInterface` → `EntityMeta`
- `createDependencyMethods` → `createEntityMetaMethods`
- `createDocumentDependencyMethods` → `createDocumentEntityMetaMethods`
- `createDamFileDependency` → `createDamFileEntityMeta`

Use `useEntityMeta(entityName)` or `useEntityMetaConfig()` to read the registered entities in your own components.

See the [migration guide](https://cms-docs.dextinity.com/docs/migration-guide/migration-from-v10-to-v11) for the required changes.
