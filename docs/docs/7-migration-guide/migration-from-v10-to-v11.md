---
title: Migrating from v10 to v11
sidebar_position: -11
---

# Migrating from v10 to v11

:::info AI-Assisted Migration

This migration guide is designed to be executed by an AI coding agent (e.g., Claude Code). Each section contains structured, step-by-step instructions that an agent can follow to perform the migration automatically.

**Sample prompt to get started:**

```
Migrate this project from Dextinity v10 to v11. Follow the migration guide at https://cms-docs.dextinity.com/docs/migration-guide/migration-from-v10-to-v11 step by step. Work through each section sequentially, making the required changes and running any verification commands. Commit after each major section.
```

:::

:::caution Work in progress

v11 hasn't been released yet.
This guide grows with every breaking change that lands on [`next`](https://github.com/vivid-planet/dextinity/tree/next), so check it again once v11 is released.

:::

## Root

### Update Node to v24

v11 requires Node 24.15 or newer. Update the Node version wherever your project sets it, for example in `.nvmrc`, the `engines` field of the `package.json` files, Dockerfiles and the CI configuration:

```diff title=".nvmrc"
- 22
+ 24
```

```diff title="package.json"
{
    "engines": {
-       "node": "22"
+       "node": ">=24.15.0"
    }
}
```

```diff title="api/Dockerfile"
- FROM node:22
+ FROM node:24
```

Check that your local Node version is 24.15 or newer before installing the dependencies:

```sh
node --version
```

### Update the dependencies

Update all `@dextinity/*` dependencies in the root `package.json` to version `11.0.0`:

```diff title="package.json"
{
    "devDependencies": {
-       "@dextinity/cli": "10.6.0",
+       "@dextinity/cli": "11.0.0",
    }
}
```

:::note

`11.0.0` is illustrative. Prefer the newest stable release within the new major (e.g. `11.1.2`) and pin every `@dextinity/*` package to that same exact version:

```sh
npm view @dextinity/cms-api versions --json
```

:::

Do the same in `api/package.json`, `admin/package.json` and your site packages.

The API Generator and the Admin Generator have been removed and have no v11 release. Remove them from `api/package.json` and `admin/package.json`:

```diff title="api/package.json"
{
    "devDependencies": {
-       "@dextinity/api-generator": "10.6.0",
    }
}
```

```diff title="admin/package.json"
{
    "devDependencies": {
-       "@dextinity/admin-generator": "10.6.0",
    }
}
```

To add CRUD for a new entity, use the [`dextinity-crud`](../11-agent-skills/2-dextinity-crud/index.md) agent skill. See [Build CRUD for an entity](../1-getting-started/5-build-crud.md).

The `@dextinity/*` packages now require the other `@dextinity/*` packages they build on as peer dependencies instead of installing them as their own dependencies. Add the required packages to the `dependencies` of each `package.json` that uses the package, in the same version as the other `@dextinity/*` packages:

| If the `package.json` contains | Add                                                                  |
| ------------------------------ | -------------------------------------------------------------------- |
| `@dextinity/admin`             | `@dextinity/admin-icons`                                             |
| `@dextinity/admin-date-time`   | `@dextinity/admin`, `@dextinity/admin-icons`                         |
| `@dextinity/admin-rte`         | `@dextinity/admin`, `@dextinity/admin-icons`                         |
| `@dextinity/cms-admin`         | `@dextinity/admin`, `@dextinity/admin-icons`, `@dextinity/admin-rte` |
| `@dextinity/brevo-admin`       | `@dextinity/admin`, `@dextinity/admin-icons`, `@dextinity/cms-admin` |
| `@dextinity/brevo-api`         | `@dextinity/cms-api`                                                 |
| `@dextinity/site-nextjs`       | `@dextinity/site-react`                                              |

For instance, an admin that uses `@dextinity/cms-admin` but doesn't list `@dextinity/admin-rte` yet:

```diff title="admin/package.json"
{
    "dependencies": {
        "@dextinity/admin": "11.0.0",
        "@dextinity/admin-icons": "11.0.0",
+       "@dextinity/admin-rte": "11.0.0",
        "@dextinity/cms-admin": "11.0.0",
    }
}
```

Then install the updated dependencies:

```sh
npm install
```

:::note

The existing lockfiles still pin the v10 dependency tree (MikroORM 6, NestJS 11, React Router 5, …), which the v11 packages reject as peers. In `api`, `admin` and the site, `npm install` then fails with `ERESOLVE could not resolve`, for instance `Conflicting peer dependency: @mikro-orm/core@7.x` or `Conflicting peer dependency: react-router@8.x`. Once you've updated the dependencies of a package as described in the following sections, delete its lockfile and install again to regenerate it:

```sh
rm package-lock.json
npm install
```

:::

### Load `@dextinity/cli` as an ES module

`@dextinity/cli` is ESM-only now and only exports its types through the package root. The `dextinity` command works as before. Find code that loads the package:

```sh
git grep -nE "require\(.@dextinity/cli|@dextinity/cli/lib"
```

Import it from the package root instead. Type-only imports, for instance in the site configs, keep working if the `moduleResolution` of the importing package is `node16`, `nodenext` or `bundler`:

```diff
- import type { BaseSiteConfig } from "@dextinity/cli/lib/site-configs.types";
+ import type { BaseSiteConfig } from "@dextinity/cli";
```

`inject-site-configs` loads the site configs with jiti instead of `ts-node` now. It no longer fails on type errors in the site configs, so make sure your project type-checks the site configs file, for instance by including it in the `tsconfig.json` of a package that runs `tsc` in its lint script.

Remove `ts-node` from the root `package.json`. Only `inject-site-configs` needed it:

```sh
npm uninstall ts-node
```

## Linting

### Remove the `@calm/react-intl/missing-formatted-message` ESLint rule

`@dextinity/eslint-config` no longer bundles the deprecated [`@calm/eslint-plugin-react-intl`](https://www.npmjs.com/package/@calm/eslint-plugin-react-intl) plugin. Enforcing that user-facing strings are masked with `<FormattedMessage />` is now covered by [`react/jsx-no-literals`](https://github.com/jsx-eslint/eslint-plugin-react/blob/master/docs/rules/jsx-no-literals.md), which the config already enables.

Because the rule no longer exists, any project that still references it fails linting: a rule override throws `Definition for rule '@calm/react-intl/missing-formatted-message' was not found`, and a disable comment becomes an unused-directive report (an error under `--max-warnings 0`).

Remove the rule from your own ESLint config(s). Find the overrides:

```sh
git grep -n "@calm/react-intl/missing-formatted-message" -- "*eslint.config*" ".eslintrc*"
```

```diff title="eslint.config.mjs"
  {
      files: ["**/*.stories.tsx", "**/*.test.tsx"],
      rules: {
-         "@calm/react-intl/missing-formatted-message": "off",
          "react/jsx-no-literals": "off",
      },
  },
```

Then update the inline disable comments. Find them:

```sh
git grep -n "@calm/react-intl/missing-formatted-message"
```

Drop the rule from each `eslint-disable*` comment. If it was combined with `react/jsx-no-literals`, keep that one; if it was the only rule listed, remove the whole comment:

```diff
- {/* eslint-disable-next-line @calm/react-intl/missing-formatted-message,react/jsx-no-literals */}
+ {/* eslint-disable-next-line react/jsx-no-literals */}
```

Finally, if your project's `package.json` depends on `@calm/eslint-plugin-react-intl` directly (it was previously pulled in transitively through `@dextinity/eslint-config`), remove it:

```sh
npm uninstall @calm/eslint-plugin-react-intl
```

:::note

`react/jsx-no-literals` covers untranslated JSX text, but the removed rule's `enforceLabels` option additionally flagged some string attributes (such as `label`, `title` and `placeholder`). Those are no longer enforced automatically — review any remaining untranslated attribute strings manually.

:::

### Import `@dextinity/eslint-plugin` as an ES module

`@dextinity/eslint-plugin` is ESM-only now. Skip this step if your project uses the plugin only through `@dextinity/eslint-config` or `@dextinity/oxlint-config`. Find direct usages:

```sh
git grep -n "@dextinity/eslint-plugin" -- "*eslint.config*" ".eslintrc*"
```

Load the plugin with `import` from an ESM config file, for instance `eslint.config.mjs`, and import it from the package root:

```diff title="eslint.config.mjs"
- const dextinityPlugin = require("@dextinity/eslint-plugin/lib/index.js");
+ import dextinityPlugin from "@dextinity/eslint-plugin";
```

### Verify lint passes

```sh
npm run lint
```

## API

### Move the files generated by the API Generator into your code

The API Generator has been removed. The resolvers, services and DTOs it generated are regular code now, which you maintain yourself.

Move every file out of its `generated/` folder into the parent folder, keeping the `dto/` subfolders, and remove the comment at the top of each file:

```diff
- // This file has been generated by Dextinity API Generator.
- // You may choose to use this file as scaffold by moving this file out of generated folder and removing this comment.
```

Update the relative imports in the moved files and the imports of the moved files, for instance in the modules:

```diff title="api/src/products/products.module.ts"
- import { ProductResolver } from "./generated/product.resolver";
+ import { ProductResolver } from "./product.resolver";
```

Remove the `@CrudGenerator` and `@CrudSingleGenerator` decorators from your entities, and `implements CrudGeneratorHooksService` from the services you passed as `hooksService`:

```diff title="api/src/products/entities/product.entity.ts"
  @ObjectType()
  @Entity()
- @CrudGenerator({ requiredPermission: ["products"], hooksService: ProductService })
  export class Product extends BaseEntity {
```

If your code reads the decorator metadata itself, remove that code as well. `CRUD_GENERATOR_METADATA_KEY`, `CRUD_SINGLE_GENERATOR_METADATA_KEY`, `CrudGeneratorOptions` and `CrudSingleGeneratorOptions` are removed:

```sh
grep -rnE "CRUD_(SINGLE_)?GENERATOR_METADATA_KEY|Crud(Single)?GeneratorOptions" src
```

Then remove the `api-generator` scripts and their calls from the other scripts:

```diff title="api/package.json"
{
    "scripts": {
-       "api-generator": "rimraf --glob 'src/**/generated' && dextinity-api-generator generate",
-       "build": "npm run clean && npm run api-generator && nest build",
+       "build": "npm run clean && nest build",
    }
}
```

Remove the `generated/` exclusions of the API from your lint configuration (for example `ignorePatterns` of oxlint, the `.prettierignore`, `.eslintignore` or the ignores of `eslint.config.mjs`) and fix the reported lint errors in the moved files:

```sh
npm run lint:fix
npm run lint
```

### Replace `@CrudField` with `@Searchable`

`@CrudField` is replaced with `@Searchable`. Only its `search` option was still read, by `searchToMikroOrmQuery` and `gqlArgsToMikroOrmQuery`. All other options were only read by the API Generator. Find the usages:

```sh
grep -rnE "CrudField|getCrudSearchFieldsFromMetadata|hasCrudFieldFeature" src
```

Replace `@CrudField` where it sets `search` and remove it everywhere else:

```diff
- import { CrudField } from "@dextinity/cms-api";
+ import { Searchable } from "@dextinity/cms-api";

- @CrudField({ search: false })
+ @Searchable(false)
  internalNote: string;
```

`CrudFieldOptions` is removed. If your code calls the helpers directly, rename `getCrudSearchFieldsFromMetadata` to `getSearchFieldsFromMetadata` and replace `hasCrudFieldFeature(entityClass, propName, "search")` with `isSearchable(entityClass, propName)`. Calls of `hasCrudFieldFeature` with other options can be removed.

### Update the MikroORM dependencies

v11 upgrades MikroORM from v6 to v7. v7 is a native ESM package that requires Node 22.17 or newer and TypeScript 5.8 or newer, and it removes a long list of APIs. The sections below cover what a Dextinity project has to change — the [MikroORM v6 to v7 upgrade guide](https://mikro-orm.io/docs/upgrading-v6-to-v7) lists every upstream change.

Update the MikroORM packages in `api/package.json` to v7. `@mikro-orm/decorators` is new and has to be added — v7 no longer ships the decorators from the driver package:

```diff title="api/package.json"
{
    "dependencies": {
-       "@mikro-orm/cli": "^6.6.14",
-       "@mikro-orm/core": "^6.6.14",
-       "@mikro-orm/migrations": "^6.6.14",
-       "@mikro-orm/nestjs": "^6.1.2",
-       "@mikro-orm/postgresql": "^6.6.14",
+       "@mikro-orm/cli": "^7.2.0",
+       "@mikro-orm/core": "^7.2.0",
+       "@mikro-orm/decorators": "^7.2.0",
+       "@mikro-orm/migrations": "^7.2.0",
+       "@mikro-orm/nestjs": "^7.1.0",
+       "@mikro-orm/postgresql": "^7.2.0",
    }
}
```

```sh
npm install
```

### Switch to `nodenext` module resolution

MikroORM v7 uses `package.json` `exports` maps extensively. The legacy `moduleResolution: "node"` does not support them, which leads to confusing type errors — driver classes appearing incompatible with their own interfaces, for instance:

```diff title="api/tsconfig.json"
{
    "compilerOptions": {
-       "module": "commonjs",
-       "moduleResolution": "node",
+       "module": "nodenext",
+       "moduleResolution": "nodenext",
    }
}
```

`nodenext` resolves dynamic `import()` the way Node does, so relative specifiers in a dynamic import need a file extension. TypeScript maps `./foo.js` to `./foo.ts`, so append `.js`:

```diff
- const { MyStorage } = await import("./my-storage");
+ const { MyStorage } = await import("./my-storage.js");
```

The same applies to deep imports into packages, which now have to point at the emitted file:

```diff
- import type { ClassDecoratorFactory } from "@nestjs/graphql/dist/interfaces/class-decorator-factory.interface";
+ import type { ClassDecoratorFactory } from "@nestjs/graphql/dist/interfaces/class-decorator-factory.interface.js";
```

### Import the decorators from `@mikro-orm/decorators/legacy`

The decorators moved out of the driver package. Import them from `@mikro-orm/decorators/legacy` and keep everything else where it is:

```diff
- import { BaseEntity, Entity, ManyToOne, PrimaryKey, Property, Ref } from "@mikro-orm/postgresql";
+ import { Entity, ManyToOne, PrimaryKey, Property } from "@mikro-orm/decorators/legacy";
+ import { BaseEntity, Ref } from "@mikro-orm/postgresql";
```

These symbols moved and have to be imported from `@mikro-orm/decorators/legacy`:

`AfterCreate`, `AfterDelete`, `AfterUpdate`, `AfterUpsert`, `BeforeCreate`, `BeforeDelete`, `BeforeUpdate`, `BeforeUpsert`, `Check`, `CreateRequestContext`, `Embeddable`, `Embedded`, `EnsureRequestContext`, `Entity`, `Enum`, `Filter`, `Formula`, `Index`, `ManyToMany`, `ManyToOne`, `OnInit`, `OnLoad`, `OneToMany`, `OneToOne`, `PrimaryKey`, `Property`, `ReflectMetadataProvider`, `SerializedPrimaryKey`, `Transactional`, `Trigger`, `Unique`

Find the files that need changing:

```sh
git grep -l -E "@mikro-orm/(core|postgresql|migrations)" -- api/src
```

`ReflectMetadataProvider` is no longer MikroORM's default. Projects that build their ORM config with `createOrmConfig()` get it set for them and need no change. A project that builds the config by hand has to set it explicitly, otherwise the entity metadata from `emitDecoratorMetadata` is ignored:

```diff title="api/src/db/ormconfig.ts"
+ import { ReflectMetadataProvider } from "@mikro-orm/decorators/legacy";
  import { defineConfig } from "@mikro-orm/postgresql";

  export default defineConfig({
+     metadataProvider: ReflectMetadataProvider,
      // ...
  });
```

### Replace name-based entity references

v7 removed entity names as references. Everywhere a name was accepted — relations, `em.find()`, `em.getRepository()`, `@InjectRepository()`, `MikroOrmModule.forFeature()` — the entity class is now required:

```diff
- await em.find("News", { id });
+ await em.find(News, { id });
```

```diff
- @ManyToOne("News")
+ @ManyToOne(() => News)
```

Where importing the class isn't possible — because it would close an import cycle, or because the entity is created at runtime by a factory such as `createFileEntity()` — use `resolveEntityClass()`. It looks the class up in MikroORM's metadata, which is populated by the time the lookup runs:

```diff
- import { News } from "./entities/news.entity";
+ import { resolveEntityClass } from "@dextinity/cms-api";
+ import type { News } from "./entities/news.entity";

- const news = await this.entityManager.findOneOrFail<News>("News", id);
+ const news = await this.entityManager.findOneOrFail(resolveEntityClass<News>("News"), id);
```

Prefer importing the class. Reach for `resolveEntityClass()` only where you can't.

### Resolve repositories through the `EntityManager`

`@InjectRepository()` resolves its injection token while the class is being defined. For an entity that is created at runtime — the DAM file and folder entities, the redirect entity — the class doesn't exist yet at that point, so the repository has to be derived from the `EntityManager` instead:

```diff
- import { InjectRepository } from "@mikro-orm/nestjs";
- import { EntityRepository } from "@mikro-orm/postgresql";
+ import { resolveEntityClass } from "@dextinity/cms-api";
+ import { EntityManager, EntityRepository } from "@mikro-orm/postgresql";

  @Injectable()
  export class MyService {
-     constructor(@InjectRepository("DamFile") private readonly filesRepository: EntityRepository<FileInterface>) {}
+     constructor(private readonly entityManager: EntityManager) {}
+
+     private get filesRepository(): EntityRepository<FileInterface> {
+         return this.entityManager.getRepository(resolveEntityClass<FileInterface>("DamFile"));
+     }
  }
```

A resolver or service created by a factory that already receives the entity class can pass it to `@InjectRepository()` directly.

Drop the matching `MikroOrmModule.forFeature([...])` entries for entities that are no longer injected as repositories.

### Replace `PAGE_TREE_REPOSITORY` with the `EntityManager`

The page tree uses the `EntityManager` instead of repositories now. The `PAGE_TREE_REPOSITORY` injection token is removed, and so are the `pageTreeRepository` and `attachedDocumentsRepository` fields of `PageTreeService`, `PageTreeReadApiService` and `AttachedDocumentLoaderService`. Find the usages:

```sh
grep -rnE "PAGE_TREE_REPOSITORY|pageTreeRepository|attachedDocumentsRepository" src
```

Inject the `EntityManager` and pass your page tree node entity, or `AttachedDocument` from `@dextinity/cms-api`, to its methods:

```diff
- import { PAGE_TREE_REPOSITORY, type PageTreeNodeInterface } from "@dextinity/cms-api";
- import { EntityRepository } from "@mikro-orm/postgresql";
+ import { EntityManager } from "@mikro-orm/postgresql";
+ import { PageTreeNode } from "@src/page-tree/entities/page-tree-node.entity";

  @Injectable()
  export class MyService {
-     constructor(@Inject(PAGE_TREE_REPOSITORY) private readonly pageTreeRepository: EntityRepository<PageTreeNodeInterface>) {}
+     constructor(private readonly entityManager: EntityManager) {}

      async findNode(id: string) {
-         return this.pageTreeRepository.findOne({ id });
+         return this.entityManager.findOne(PageTreeNode, { id });
      }
  }
```

```diff
- const documents = await this.pageTreeService.attachedDocumentsRepository.find({ pageTreeNodeId: node.id });
+ const documents = await this.entityManager.find(AttachedDocument, { pageTreeNodeId: node.id });
```

### Replace the removed EntityManager and MikroORM methods

```diff
- await em.persistAndFlush(entity);
+ await em.persist(entity).flush();

- await em.removeAndFlush(entity);
+ await em.remove(entity).flush();
```

The `MikroORM` extension getters were replaced by properties:

| v10                        | v11                   |
| -------------------------- | --------------------- |
| `orm.getMigrator()`        | `orm.migrator`        |
| `orm.getSchemaGenerator()` | `orm.schema`          |
| `orm.getSeeder()`          | `orm.seeder`          |
| `orm.getEntityGenerator()` | `orm.entityGenerator` |

### Replace knex with the MikroORM query APIs

v7 replaced the knex query runner with kysely, so `em.getKnex()` and `repository.getKnex()` are gone. Raw SQL goes through `Connection.execute()`, which returns the rows directly instead of a result object:

```diff
- const result = await em.getKnex().raw(`SELECT id FROM "News" WHERE "slug" = ?`, [slug]);
- return result.rows;
+ return em.execute<Array<{ id: string }>>(`SELECT id FROM "News" WHERE "slug" = ?`, [slug]);
```

Transactions that only run raw SQL use `Connection.transactional()`, which keeps them out of the ORM's unit of work the way the knex transaction did:

```diff
- await em.getKnex().transaction(async (trx) => {
-     await trx.raw(`...`);
- });
+ const connection = em.getConnection("write");
+ await connection.transactional(async (transaction) => {
+     await connection.execute(`...`, [], "run", transaction);
+ });
```

For a query builder rather than raw SQL, use `em.getKysely()`.

If your project hooked into knex's query events — for metrics, for instance — register a custom MikroORM logger instead and report from its `logQuery()`.

### Cast aggregates to their target type

v7 removed the `validate` and `strict` options and no longer coerces mismatched result types. PostgreSQL returns `COUNT()` as `bigint`, which arrives as a string and can no longer be mapped to a `number` property. This fails at runtime, not at compile time, so check every aggregate select and view entity:

```diff
- COUNT(*) AS used
+ COUNT(*)::int AS used
```

```sh
git grep -n -E "COUNT\(|SUM\(|AVG\(" -- api/src
```

### Update the ORM configuration

The `connect` option is removed — MikroORM always connects lazily now. Remove it, along with any environment variable that only existed to toggle it:

```diff title="api/src/db/ormconfig.ts"
  export const ormConfig = createOrmConfig(
      defineConfig({
-         connect: process.env.MIKRO_ORM_NO_CONNECT !== "true",
          // ...
      }),
  );
```

`driverOptions` are passed to the database client directly now, so the `connection` nesting is gone:

```diff title="api/src/db/ormconfig.ts"
  driverOptions: {
-     connection: { ssl: process.env.POSTGRESQL_USE_SSL === "true" },
+     ssl: process.env.POSTGRESQL_USE_SSL === "true",
  },
```

Environment variables no longer override options you pass explicitly. The new precedence is explicit options, then environment variables, then the config file. Set `preferEnvVars: true` to restore the old behavior.

### Update the MikroORM CLI setup

The CLI no longer supports `ts-node`. Install one of the loaders it accepts (`oxc`, `swc`, `tsx`, `jiti`, `tsimp` or `nub`) — `@swc-node/register` is the usual choice — and rename the `useTsNode` option:

```diff title="api/package.json"
{
    "devDependencies": {
+       "@swc-node/register": "^1.12.1",
    },
    "mikro-orm": {
        "configPaths": ["./src/db/ormconfig.cli.ts", "./dist/db/ormconfig.cli.js"],
-       "useTsNode": true
+       "preferTs": true
    }
}
```

`ts-node` can stay for anything else in your project that uses it.

### Update the NestJS dependencies

v11 upgrades NestJS from v11 to v12. The [NestJS migration guide](https://docs.nestjs.com/migration-guide) lists every upstream change.

```diff title="api/package.json"
{
    "dependencies": {
-       "@nestjs/apollo": "^13.4.0",
-       "@nestjs/common": "^11.1.21",
-       "@nestjs/core": "^11.1.21",
-       "@nestjs/graphql": "^13.4.0",
-       "@nestjs/jwt": "^11.0.2",
-       "@nestjs/platform-express": "^11.1.21",
+       "@nestjs/apollo": "^14.0.1",
+       "@nestjs/common": "^12.0.4",
+       "@nestjs/core": "^12.0.4",
+       "@nestjs/graphql": "^14.0.1",
+       "@nestjs/jwt": "^12.0.2",
+       "@nestjs/platform-express": "^12.0.4",
    },
    "devDependencies": {
-       "@nestjs/cli": "^11.0.21",
-       "@nestjs/testing": "^11.1.21",
+       "@nestjs/cli": "^12.0.3",
+       "@nestjs/testing": "^12.0.4",
    }
}
```

If your project uses them, `@nestjs/mapped-types` and `@nestjs/cache-manager` are versioned along with the core packages from v12 on, so they jump to `^12.0.0` as well.

```sh
npm install
```

`@nestjs/schematics` is left out above because v12 of it requires `typescript >= 6.0.0`. Keeping it on `^11.1.0` is fine: it only backs `nest generate`, which `nest build` and `nest start` don't need, and the CLI brings its own copy.

#### Optional: upgrade to TypeScript 6

Upgrade TypeScript along with it to move `@nestjs/schematics` to v12 as well:

```diff title="api/package.json"
{
    "devDependencies": {
-       "@nestjs/schematics": "^11.1.0",
-       "typescript": "^5.9.3",
+       "@nestjs/schematics": "^12.0.6",
+       "typescript": "^6.0.3",
    }
}
```

TypeScript 6 turns the deprecated `baseUrl` option into an error and requires an explicit `rootDir` next to `outDir`:

```diff title="api/tsconfig.json"
{
    "compilerOptions": {
-       "baseUrl": "./",
        "paths": {
-           "@src/*": ["src/*"]
+           "@src/*": ["./src/*"]
        },
+       "rootDir": "./src",
    }
}
```

`rootDir` has to stay at `./src`: with `.`, `src/main.ts` compiles to `dist/src/main.js`, and `start:prod` no longer finds the entry point.

With `rootDir` set to `./src`, TypeScript writes the incremental build info (`tsconfig.tsbuildinfo`, `tsconfig.build.tsbuildinfo`) to the API folder instead of `dist`. The development scripts delete `dist` before they start, but the build info survives, so TypeScript considers the output up to date and emits nothing: the API fails with `Cannot find module '…/dist/main.js'` (or `…/dist/tracing.js`). Keep the build info in `dist`:

```diff title="api/tsconfig.json"
{
    "compilerOptions": {
+       "tsBuildInfoFile": "./dist/tsconfig.tsbuildinfo",
    }
}
```

```diff title="api/tsconfig.build.json"
{
    "compilerOptions": {
+       "tsBuildInfoFile": "./dist/tsconfig.build.tsbuildinfo",
    }
}
```

Delete the build info files that were already written to the API folder.

Widen `rootDir` again in the configs that type-check files outside `src`:

```diff title="api/tsconfig.lint.json"
{
    "compilerOptions": {
+       "rootDir": "./"
    }
}
```

Without `baseUrl`, `paths` entries resolve relative to the `tsconfig.json`, so they need a leading `./`, and `tsconfig-paths` has to be v4 — v3 doesn't resolve them.

### Override the `@golevelup/nestjs-discovery` version

`nest-commander` pins `@golevelup/nestjs-discovery` at `7.0.3`, which still asks for NestJS v11 as a peer. It works against v12, but npm fails to install with `ERESOLVE could not resolve` (`Conflicting peer dependency: @nestjs/core@11.x`), and so does pnpm with `strictPeerDependencies`. Pin it to a release that accepts v12.

On npm:

```json title="api/package.json"
{
    "overrides": {
        "nest-commander": {
            "@golevelup/nestjs-discovery": "^7.1.0"
        }
    }
}
```

On pnpm:

```yaml title="pnpm-workspace.yaml"
overrides:
    "nest-commander>@golevelup/nestjs-discovery": "^7.1.0"
```

Remove the entry once `nest-commander` ships a release that depends on `7.1.0` or newer.

### Import `repl` from `@nestjs/core`

The core packages are ESM-only from v12 on and expose their subpaths through an `exports` map that maps `@nestjs/core/<name>` to `<name>.js`. `@nestjs/core/repl` is a directory, not a file, so that specifier no longer resolves. `repl` is re-exported from the package root instead:

```diff title="api/src/repl.ts"
- import { NestFactory } from "@nestjs/core";
- import { repl } from "@nestjs/core/repl";
+ import { NestFactory, repl } from "@nestjs/core";
```

### Convert the API to ESM

`@dextinity/cms-api` and `@dextinity/brevo-api` are ESM-only from v11 on. A CommonJS API could still load them through `require(esm)`, but every dependency that ships separate CommonJS and ESM builds would then be loaded twice — once for your code and once for Dextinity. For `graphql-scalars` this breaks the schema with `Schema must contain uniquely named types but contains multiple types named "LocalDate"`. Convert the API to ESM:

```diff title="api/package.json"
{
-   "type": "commonjs",
+   "type": "module",
}
```

Add `.js` to every relative and `@src/` import. TypeScript reports the ones that are missing (TS2835 for relative imports, TS2307 for `@src/` imports), and maps `./foo.js` to `./foo.ts`. A directory import becomes `./foo/index.js`:

```diff
- import { AppModule } from "@src/app.module";
- import { createConfig } from "./config/config";
+ import { AppModule } from "@src/app.module.js";
+ import { createConfig } from "./config/config.js";
```

Enable `verbatimModuleSyntax`. The development scripts run the source through `@swc-node/register`, which compiles every file on its own and can't tell whether an import is a type. ES modules fail to link when a named import doesn't exist at runtime, so type-only imports have to say so:

```diff title="api/tsconfig.json"
{
    "compilerOptions": {
+       "verbatimModuleSyntax": true,
    }
}
```

Run `npx tsc --noEmit` and mark every import and re-export TypeScript reports (TS1484, TS1205) as `type`. Don't mark class imports as `type`: the emitted decorator metadata needs them for dependency injection.

Replace the CommonJS-only constructs:

```diff
- path.resolve(__dirname, "migrations")
+ path.resolve(import.meta.dirname, "migrations")
```

```diff title="api/src/db/ormconfig.cli.ts"
- export = config;
+ export default config;
```

JSON imports need an import attribute. `@swc-node/register` doesn't resolve path aliases for imports with attributes, so use a relative path. Put it in the group of the relative imports, where `simple-import-sort` expects it:

```diff title="api/src/config/config.ts"
- import dextinityConfig from "@src/dextinity-config.json";
  import { plainToClass } from "class-transformer";
  import { validateSync } from "class-validator";

+ // eslint-disable-next-line @dextinity/no-other-module-relative-import -- @swc-node/register doesn't resolve path aliases for imports with attributes
+ import dextinityConfig from "../dextinity-config.json" with { type: "json" };
  import { EnvironmentVariables } from "./environment-variables.js";
```

Anywhere else, `lint:fix` moves the import away from its disable comment, and the autofix of `@dextinity/no-other-module-relative-import` turns it back into `@src/dextinity-config.json`. Lint passes then, but the API fails to start with `Cannot find package '@src/dextinity-config.json'`.

Run the TypeScript scripts with `@swc-node/register` instead of `ts-node`. Nest CLI rewrites the `@src/` aliases in the build output, so `tsconfig-paths` isn't needed anymore:

```diff title="api/package.json"
{
    "scripts": {
-       "console": "... ts-node --transpile-only -r tsconfig-paths/register src/console.ts",
+       "console": "... node --import @swc-node/register/esm-register src/console.ts",
    },
    "devDependencies": {
-       "ts-node": "^10.9.2",
-       "tsconfig-paths": "^4.2.0",
    }
}
```

If `src/repl.ts` imports `tsconfig-paths/register`, remove that import.

Static imports are evaluated before the module body runs, so `require("./tracing")` at the top of `main.ts` no longer runs before the application is loaded. Move it to `src/tracing.ts` and preload it with `--import` instead:

```ts title="api/src/tracing.ts"
if (process.env.TRACING == "production") {
    await import("./tracing.production.js");
} else if (process.env.TRACING == "dev") {
    await import("./tracing.dev.js");
}
```

```diff title="api/package.json"
{
    "scripts": {
-       "dev:nest": "... nest start --debug --watch --preserveWatchOutput",
+       "dev:nest": "... nest start --debug --watch --preserveWatchOutput --exec \"node --import ./dist/tracing.js\"",
-       "start:prod": "node dist/main",
+       "start:prod": "node --import ./dist/tracing.js dist/main.js",
    }
}
```

Update every other place that starts the API with `node dist/main`, for instance the command of your Docker image or deployment. Without `--import`, the API starts without tracing.

If `console.ts` also loads the tracing (for instance to shut the SDK down before the process exits), export the SDK from the tracing files and from `tracing.ts`:

```ts title="api/src/tracing.ts"
export const sdk =
    process.env.TRACING == "production"
        ? (await import("./tracing.production.js")).sdk
        : process.env.TRACING == "dev"
          ? (await import("./tracing.dev.js")).sdk
          : undefined;
```

```diff title="api/src/tracing.dev.ts"
  sdk.start();

  await waitForAllMessagesAcknowledged();
+
+ export { sdk };
```

Import it in `console.ts` instead of loading the tracing there. The preloaded module and the import resolve to the same module, so the SDK is only started once:

```diff title="api/src/console.ts"
- let tracing: any;
- if (process.env.TRACING == "dev") {
-     tracing = import("./tracing.dev");
- }
+ import { sdk } from "./tracing.js";

  // ...
- await (await tracing)?.sdk?.shutdown();
+ await sdk?.shutdown();
```

Then preload the tracing in the console scripts as well:

```diff title="api/package.json"
{
    "scripts": {
-       "console": "... node --import @swc-node/register/esm-register src/console.ts",
+       "console": "... node --import @swc-node/register/esm-register --import ./src/tracing.ts src/console.ts",
-       "console:prod": "node dist/console.js",
+       "console:prod": "node --import ./dist/tracing.js dist/console.js",
    }
}
```

OpenTelemetry instrumentations only patch ES modules through a loader hook. If you use them, add `import-in-the-middle` to the dependencies and register its hook in the tracing file. Limit the hook to the modules the instrumentations patch: wrapping every module breaks packages with circular imports, such as `@getbrevo/brevo`, with `ReferenceError: Cannot access 'BrevoError' before initialization`.

```ts title="api/src/tracing.dev.ts"
import { register } from "node:module";
import { createAddHookMessageChannel } from "import-in-the-middle";

const { registerOptions, waitForAllMessagesAcknowledged } = createAddHookMessageChannel();
register("import-in-the-middle/hook.mjs", import.meta.url, registerOptions);

// Create the NodeSDK with the instrumentations
sdk.start();

await waitForAllMessagesAcknowledged();
```

Circular imports that worked in CommonJS can now fail on startup with `ReferenceError: Cannot access 'X' before initialization`. TypeScript references the class in the emitted decorator metadata, which ESM evaluates before the class is defined. Wrap the type so that the metadata falls back to `Object`:

- For entity relations, use MikroORM's `Rel<T>`:

    ```diff
    + import { type Rel } from "@mikro-orm/postgresql";

      @ManyToOne(() => News)
    - news!: News;
    + news!: Rel<News>;
    ```

- For injected services, inject them with `forwardRef()` and wrap the type in a type alias:

    ```ts
    type WrapperType<T> = T;

    constructor(@Inject(forwardRef(() => FilesService)) private readonly filesService: WrapperType<FilesService>) {}
    ```

### Update `graphql-scalars` to v2

`@dextinity/cms-api` and `@dextinity/brevo-api` now have `graphql-scalars` v2 as a peer dependency, so they use the same copy as your API. Update it to v2, or add it if `api/package.json` doesn't list it yet:

```diff title="api/package.json"
{
    "dependencies": {
-       "graphql-scalars": "^1.26.0",
+       "graphql-scalars": "^2.0.1",
    }
}
```

```sh
npm install
```

v2 drops support for `graphql` below v16 and for Node 20, which v11 doesn't support either. The scalars themselves are unchanged.

### Add `@opentelemetry/api`

`@dextinity/cms-api` now has `@opentelemetry/api` as a peer dependency, so its spans go to the tracer your OpenTelemetry SDK registers. Projects that set up OpenTelemetry usually depend on it already. Add it if `api/package.json` doesn't list it yet:

```diff title="api/package.json"
{
    "dependencies": {
+       "@opentelemetry/api": "^1.10.0",
    }
}
```

```sh
npm install
```

Without an OpenTelemetry SDK, the API does nothing, so projects that don't use tracing aren't affected otherwise.

### Add `@nestjs/mcp`, `@modelcontextprotocol/server` and `zod`

`@dextinity/cms-api` now contains the MCP server of the admin's AI Mode (`AiModeMcpModule`), so it has `@nestjs/mcp`, `@modelcontextprotocol/server` and `zod` as peer dependencies. Add those that `api/package.json` doesn't list yet:

```diff title="api/package.json"
{
    "dependencies": {
+       "@modelcontextprotocol/server": "^2.4.0",
+       "@nestjs/mcp": "^1.0.0",
+       "zod": "^4.6.7",
    }
}
```

```sh
npm install
```

The API must use the same copy of `@nestjs/mcp` as `@dextinity/cms-api`, so check that `npm ls @nestjs/mcp` lists a single version. Projects that don't import `AiModeMcpModule` aren't affected otherwise.

### Replace deep imports into the API packages

`@dextinity/cms-api` and `@dextinity/brevo-api` only expose their package root through an `exports` map, so imports of their internals no longer resolve. Import from the package root instead:

```diff
- import { CombinedPermission } from "@dextinity/cms-api/lib/user-permissions/user-permissions.types";
+ import { CombinedPermission } from "@dextinity/cms-api";
```

If something you need isn't exported from the package root, open an issue.

### Regenerate `block-meta.json`

Rich text blocks now name the link block they use in the block meta, so consumers of `block-meta.json` can tell which block the link data inside the rich text content belongs to.

Blocks created with `createRichTextBlock` use the new `RichTextBlock` field kind for their `draftContent` field instead of `Json`:

```diff title="block-meta.json"
{
    "name": "draftContent",
-   "kind": "Json",
-   "nullable": false
+   "kind": "RichTextBlock",
+   "nullable": false,
+   "linkBlock": "Link"
}
```

Blocks created with `createTipTapRichTextBlock` keep their `TipTapRichTextBlock` field kind and gain the link block next to the child blocks. It is omitted when links are disabled:

```diff title="block-meta.json"
{
    "name": "tipTapContent",
    "kind": "TipTapRichTextBlock",
    "nullable": false,
-   "childBlocks": {}
+   "childBlocks": {},
+   "linkBlock": "Link"
}
```

No source change is needed — the block factories fill in the link block on their own. Start the API once (or run any `npm run console` command) to rewrite `block-meta.json`, and commit the file if your project commits generated files:

```sh
cd api
npm run console -- --help
git diff block-meta.json
```

The generated block types don't change: rich text fields are still typed as `unknown`, so `blocks.generated.ts` stays as it is in `admin` and your site packages.

### Annotate every entity that holds block data

`block-meta.json` no longer contains every block that was created somewhere in the application. It now contains the blocks the application actually uses: the root blocks found on your entities and, recursively, every block they reference. Blocks a library creates on import are gone from it, and so are the types that were generated for them.

Root blocks are discovered from the entities, so every entity holding block data needs `@RootBlockEntity()` on the class and `@RootBlock(ExampleBlock)` on each column containing block data. Previously this was only needed for the [block index](../2-core-concepts/7-dependencies/index.md) — an entity without it still made it into `block-meta.json`.

```diff title="api/src/news/entities/news.entity.ts"
+ @RootBlockEntity()
  @Entity()
  export class News extends BaseEntity {
+     @RootBlock(NewsContentBlock)
      @Property({ type: new RootBlockType(NewsContentBlock) })
      @Field(() => RootBlockDataScalar(NewsContentBlock))
      content: BlockDataInterface;
  }
```

Then regenerate the file and review which blocks disappeared:

```sh
cd api
npm run console -- --help
git diff block-meta.json
```

A block that disappears is one the application doesn't reach from an entity. Add the missing annotations for the blocks you do use. For the ones you don't, `blocks.generated.ts` in `admin` and your site packages loses their types — delete the code that referenced them.

### Replace `getRegisteredBlocks()` and `registerBlock()`

Blocks are no longer registered as a side effect of `createBlock`, and both functions are removed. Only projects that called them are affected, for instance a script that generates a block meta of its own.

Name the blocks to generate the meta for instead. `getBlocksMeta()` requires them and returns their meta together with the meta of every block they reference, so the root blocks are enough:

```diff title="api/generate-block-meta.ts"
- const metaJson = getBlocksMeta();
+ const metaJson = getBlocksMeta([PageContentBlock, SeoBlock]);
```

### Give every block a unique name

The API fails to generate `block-meta.json`, and therefore to start locally, when two different blocks it uses have the same name:

```
Error: Two different blocks are named "RichText". Block names must be unique, otherwise the generated block types and the block clipboard mix them up. Pass a different name to one of the blocks.
```

This usually happens when a block factory is called twice without a name, so both blocks get the factory's default name, for instance a second rich text block for mails:

```diff title="api/src/mail/blocks/mail-rich-text.block.ts"
- export const MailRichTextBlock = createRichTextBlock({ link: MailLinkBlock });
+ export const MailRichTextBlock = createRichTextBlock({ link: MailLinkBlock }, "MailRichText");
```

Give the block the same name in the admin, so the block clipboard keeps the blocks apart:

```diff title="admin/src/mail/blocks/MailRichTextBlock.tsx"
  export const MailRichTextBlock = {
      ...baseMailRichTextBlock,
+     name: "MailRichText",
  };
```

The renamed block gets types of its own in `blocks.generated.ts`. Use them in your site packages:

```diff title="site/src/mail/blocks/MailRichTextBlock.tsx"
- import type { RichTextBlockData } from "@src/blocks.generated";
+ import type { MailRichTextBlockData } from "@src/blocks.generated";
```

### Update custom `block-meta.json` consumers

Only projects that read `block-meta.json` themselves are affected — for instance a [custom client](../4-guides/1-how-to-build-a-custom-client/index.md) or a script that walks the block tree.

**Switch to `@dextinity/cli` if you can.** Its `generate-block-types` command turns `block-meta.json` into TypeScript types for you and already knows the new field kind, so every future block meta change arrives with the package update instead of becoming a migration step of its own:

```json title="package.json"
{
    "scripts": {
        "generate-block-types": "dextinity generate-block-types"
    }
}
```

See [How to build a custom client](../4-guides/1-how-to-build-a-custom-client/index.md#block-metadata) for the full setup. `recursivelyLoadBlockData` from `@dextinity/site-react` handles the new field kind as well.

If your project has to keep its own consumer, handle the new kind wherever you switch on a field's `kind` — rich text fields of Draft.js-based rich text blocks previously appeared as `kind: "Json"` and now appear as `kind: "RichTextBlock"`:

```diff
- if (field.kind === "Json") {
+ if (field.kind === "Json" || field.kind === "RichTextBlock") {
      // …
  }
```

### Use `null` for optional block fields

An optional block field, i.e., a field with `@BlockField({ nullable: true })`, is now always present and `null` when it has no value, never `undefined`.
Type the properties of your block data and input classes as `T | null` and validate the input with `@IsNullable()` instead of `@IsOptional()` or `@IsUndefinable()`:

```diff
  class HeadlineBlockData extends BlockData {
-     @BlockField({ nullable: true })
-     eyebrow?: string;
+     @BlockField({ type: "string", nullable: true })
+     eyebrow: string | null;
  }

  class HeadlineBlockInput extends BlockInput {
-     @IsUndefinable()
+     @IsNullable()
      @IsString()
-     @BlockField({ nullable: true })
-     eyebrow?: string;
+     @BlockField({ type: "string", nullable: true })
+     eyebrow: string | null;
  }
```

A block input without the field fails validation, so API clients must send `null` for an empty optional field.

Pass the `type` (`"string"`, `"number"` or `"boolean"`) to `@BlockField` explicitly. TypeScript emits `Object` as the design type of a union with `null`, so `@BlockField` can't infer it anymore, and the API fails to start with "Can't infer the type of …".

Find the fields with:

```sh
grep -rn -A4 "nullable: true" api/src --include=*.block.ts
```

Then replace strict comparisons with `undefined` on these fields, which miss `null`, for instance in `indexData()`:

```diff
- if (this.productId === undefined) {
+ if (!this.productId) {
      return {};
  }
```

Block transformer services must return `null` for the optional fields of their output as well, e.g., `damFile: null` instead of leaving `damFile` out.

Existing block data is migrated automatically by a one-time core block migration, counted in `$$coreVersion` next to the block's own `$$version`: when block data that hasn't been migrated yet is loaded, optional fields that are missing are set to `null`, including the fields of nested objects. Run the `migrateBlocks` command after deploying, as after every deployment, to persist the migrated data:

```sh
npm run console -- migrateBlocks
```

Block data migrated this way isn't migrated again. When you add an optional field to an existing block from now on, add a block migration that sets the field to `null` in the existing data.

`BlockDataMigrationVersion` takes an options object instead of positional version numbers, now that it also receives the core version. Skip this if your project doesn't call it directly:

```sh
grep -rn "BlockDataMigrationVersion(" src
```

```diff
- @BlockDataMigrationVersion(migrate.version, migrateVendor.version)
+ @BlockDataMigrationVersion({ version: migrate.version, vendorVersion: migrateVendor.version })
```

### Pass the custom redirect targets to `RedirectsLinkBlock`

`RedirectsLinkBlock` only contains the `internal` and `external` targets by default, so TypeScript reports missing fields in the block data of these targets.
If you register `customTargets` in the `RedirectsModule`, pass them to the type where you use it, e.g., in your `RedirectTargetUrlService`:

```diff
- async resolveTargetUrl(target: ExtractBlockData<RedirectsLinkBlock>["attachedBlocks"][number]) {
+ async resolveTargetUrl(target: ExtractBlockData<RedirectsLinkBlock<{ news: typeof NewsLinkBlock }>>["attachedBlocks"][number]) {
```

Otherwise, TypeScript narrows a custom target to `never`. Find the usages with:

```sh
grep -rn "RedirectsLinkBlock" api/src
```

### Replace the `SpaceBlock` with `createSpaceBlock`

The deprecated `SpaceBlock` is removed from `@dextinity/cms-api` and `@dextinity/cms-admin`. Check whether your API or Admin imports it:

```sh
grep -rn "SpaceBlock" src
```

Skip this step if no match is an import of `SpaceBlock` from `@dextinity/cms-api` or `@dextinity/cms-admin`.

Otherwise, create the block with `createSpaceBlock` in the API and the Admin instead, with a set of spacing options that fits your design system, and keep the name `Space`:

```diff title="api/src/common/blocks/space.block.ts"
- import { SpaceBlock } from "@dextinity/cms-api";
+ import { createSpaceBlock } from "@dextinity/cms-api";
+
+ export enum Spacing {
+     d100 = "d100",
+     d200 = "d200",
+ }
+
+ export const SpaceBlock = createSpaceBlock({ spacing: Spacing }, "Space");
```

```diff title="admin/src/common/blocks/SpaceBlock.tsx"
- import { SpaceBlock } from "@dextinity/cms-admin";
+ import { createSpaceBlock } from "@dextinity/cms-admin";
+
+ export const SpaceBlock = createSpaceBlock<SpaceBlockData["spacing"]>({
+     defaultValue: "d100",
+     options: [
+         { value: "d100", label: <FormattedMessage id="spaceBlock.d100" defaultMessage="Dynamic 100" /> },
+         { value: "d200", label: <FormattedMessage id="spaceBlock.d200" defaultMessage="Dynamic 200" /> },
+     ],
+ });
```

Existing content stores a `height` in pixels instead of a `spacing`. Add a [block migration](/docs/core-concepts/blocks/migrations) to the API block that maps each height to a spacing option, and ask the project which option each height should become. Then regenerate `block-meta.json` and the block types in the Admin and the Site, and render `spacing` instead of `height` in the Site.

### Handle `null` in the Brevo campaign statistics

Skip this step if your project doesn't use `@dextinity/brevo-api`.

Every field of `BrevoApiCampaignStatistics`, which the `brevoEmailCampaignStatistics` query returns, is nullable now. Brevo doesn't report every statistic for every campaign. Find code that reads the statistics, in the API and the Admin:

```sh
grep -rnE "BrevoApiCampaignStatistics|brevoEmailCampaignStatistics" src
```

Handle `null` for each statistic you read:

```diff
- const failedDeliveries = statistics.sent - statistics.delivered;
+ const failedDeliveries = statistics.sent !== null && statistics.delivered !== null ? statistics.sent - statistics.delivered : null;
```

### Read `validationErrors` as a list of paths and messages

The `ExceptionFilter` returns `validationErrors` of a `DextinityValidationException` as the list of `formatValidationErrors()` instead of the tree of class-validator errors. Only clients that read `validationErrors` are affected, for instance a custom client that shows the errors of a failed mutation.

```diff
- "validationErrors": [{ "property": "name", "value": 1, "constraints": { "isString": "name must be a string" }, "children": [] }]
+ "validationErrors": [{ "path": "name", "message": "name must be a string" }]
```

Read `path` and `message` instead of walking `property`, `constraints` and `children`. The path contains the whole way to the invalid value, for instance `content.blocks[3].props.height`.

### Remove the `BuildsModule`

The `BuildsModule` and everything else for static site generation are removed, including the `check-changes` console command, the `@SkipBuild()` decorator and the `builds` permission.

Find the usages:

```sh
grep -rnE "BuildsModule|BuildsService|BuildsResolver|AutoBuildStatus|ChangesSinceLastBuild|SkipBuild|SKIP_BUILD_METADATA_KEY|BUILDS_CONFIG|BUILDS_MODULE_OPTIONS|\"builds\"" src
```

Remove the module from the `AppModule`, and remove the `@SkipBuild()` decorators:

```diff title="api/src/app.module.ts"
  KubernetesModule.register({
      helmRelease: config.helmRelease,
  }),
- BuildsModule,
```

```diff
  @Mutation(() => Boolean)
- @SkipBuild()
  async updateProduct(/* … */) {
```

Remove `builds` wherever the project assigns or checks permissions, for instance in its `AccessControlService` or user permission fixtures.

The cron jobs and jobs check the content scope of a Kubernetes CronJob against the `cronJobs` permission instead of the `builds` permission now. Users who see the CronJobs of a content scope need the `cronJobs` permission for that scope.

Remove the `check-changes` CronJob and the builder CronJobs (labeled `dextinity.com/builder: "true"`) from the deployment, for instance from the Helm chart. The cron jobs page lists the builder CronJobs otherwise.

The `ChangesSinceLastBuild` table is dropped by a migration of `@dextinity/cms-api`.

### Check code that reads the EXIF data of images

The API reads the EXIF data of uploaded images with `exifreader` instead of `exifr`. For new uploads, `image.exif` contains the human-readable description of each tag, and some tag names differ:

| Tag                | Before                       | Now                       |
| ------------------ | ---------------------------- | ------------------------- |
| `DateTimeOriginal` | `"2026-05-01T08:20:30.000Z"` | `"2026:05:01 10:20:30"`   |
| `ExposureTime`     | `0.004`                      | `"1/250"`                 |
| `FocalLength`      | `50`                         | `"50 mm"`                 |
| `GPSLatitude`      | `[47, 15, 36]`               | `47.26`                   |
| `ISO`              | `400`                        | `ISOSpeedRatings: "400"`  |
| `ImageWidth` (PNG) | `1024`                       | `"Image Width": "1024px"` |

Images uploaded before keep their EXIF data in the previous format.

Find the code that reads the EXIF data:

```sh
grep -rn "exif" src
```

If the project reads values from `exif`, handle both formats, or upload the affected images again.

### Handle files of unknown type in `createFileUploadInputFromUrl`

`createFileUploadInputFromUrl` takes the file type from the extension in the URL when it can't detect it from the file content, e.g. for SVG files. If neither works, it throws an error. Before, it returned a file named `<name>.undefined` without a MIME type.

Find the calls:

```sh
grep -rn "createFileUploadInputFromUrl" src
```

Make sure every file passed to it has a known extension or a detectable file type. If the project can call it with other files, catch the error where it's called.

### Verify the API still starts

Type checks don't catch a broken NestJS module graph or entity metadata that fails discovery. Verify the AppModule still resolves and the generated artifacts are up to date:

```sh
cd api
npm run console -- --help
```

Then run the migrations against a database to verify the ORM connects and the entities map:

```sh
cd api
npm run db:migrate
```

<!-- "Verify lint passes" must always be the last step for this service. -->

### Verify lint passes

```sh
cd api
npm run lint
```

Repeat this step, fixing all lint errors, until the lint passes.

## Admin

### Move the files generated by the Admin Generator into your code

The Admin Generator has been removed. The files it generated are regular code now, which you maintain yourself.

Move every file out of its `generated/` folder into the parent folder and remove the comment at the top of each file:

```diff
- // This file has been generated by Dextinity Admin Generator.
- // You may choose to use this file as scaffold by moving this file out of generated folder and removing this comment.
```

Update the imports of the moved files:

```diff
- import { ProductsGrid } from "./generated/ProductsGrid";
+ import { ProductsGrid } from "./ProductsGrid";
```

Then delete the `*.dextinityGen.ts` and `*.dextinityGen.tsx` configuration files and remove the `admin-generator` script and its calls from the other scripts:

```diff title="admin/package.json"
{
    "scripts": {
-       "admin-generator": "rimraf --glob 'src/**/generated' && dextinity-admin-generator generate",
-       "build": "run-s admin-generator intl:compile && run-p gql:types generate-block-types && vite build",
+       "build": "npm run intl:compile && run-p gql:types generate-block-types && vite build",
    }
}
```

Remove the `generated/` exclusions of the admin from your lint configuration (for example `ignorePatterns` of oxlint, the `.prettierignore`, `.eslintignore` or the ignores of `eslint.config.mjs`) and fix the reported lint errors in the moved files:

```sh
npm run lint:fix
npm run lint
```

### Update `react-intl` to v12

The admin packages now require `react-intl` v12. Older versions declare a peer dependency on TypeScript 5, which blocks the update to TypeScript 6.

Update `react-intl` in `admin/package.json`:

```sh
cd admin
npm install react-intl@^12.1.2
```

`@dextinity/site-nextjs` and `@dextinity/site-react` require `react-intl` v12 as well, so update it in your site packages, too. Otherwise, `npm install` fails with `ERESOLVE could not resolve`. If your API uses `react-intl`, update it to the same version so the whole project shares one `react-intl` version. If you use `@formatjs/cli` to extract messages, update it to the latest 6.x version as well.

`react-intl` v12 requires React 18 or later, so the admin packages no longer support React 16 and 17. If your admin still uses one of them, update `react` and `react-dom` to v18 or v19 first.

`react-intl` v12 is ESM-only. Bundlers (Vite, Next.js) handle this on their own. A CommonJS API (e.g., NestJS) loads it via `require()`, which the required Node.js version supports.

#### Replace deep imports

`react-intl` no longer allows imports from its internal files. Import from the package root instead:

```diff
- import { FormattedMessage } from "react-intl/lib";
+ import { FormattedMessage } from "react-intl";
```

#### Declare the values of predefined messages

Messages created with `defineMessage` or `defineMessages` are typed now. Without a type parameter, a message accepts no values, so passing values to it fails to compile:

```
Type 'number' is not assignable to type 'never'.
```

Messages written inline in `<FormattedMessage>` or `intl.formatMessage()` aren't affected.

Find the predefined messages that take values — the ones whose `defaultMessage` contains a placeholder (`{name}`) or a rich text tag (`<strong>`):

```sh
grep -rn -A3 "defineMessages\?(" src
```

Declare their values as a type parameter. Rich text tags use `MessageTag`:

```diff
- import { defineMessage } from "react-intl";
+ import { defineMessage, type MessageTag } from "react-intl";

- const headingMessage = defineMessage({ id: "heading", defaultMessage: "Heading {level}" });
+ const headingMessage = defineMessage<{ level: number }>({ id: "heading", defaultMessage: "Heading {level}" });

- const errorMessage = defineMessage({ id: "error", defaultMessage: "<strong>Error:</strong> {message}" });
+ const errorMessage = defineMessage<{ strong: MessageTag; message: string }>({
+     id: "error",
+     defaultMessage: "<strong>Error:</strong> {message}",
+ });
```

The type parameter of `defineMessages` must list every message of the call. If only some of them take values, move those into a `defineMessages` call of their own:

```diff
- const messages = defineMessages({
-     save: { id: "save", defaultMessage: "Save" },
-     greeting: { id: "greeting", defaultMessage: "Hello {name}" },
- });
+ const messages = {
+     ...defineMessages({
+         save: { id: "save", defaultMessage: "Save" },
+     }),
+     ...defineMessages<{ greeting: { name: string } }>({
+         greeting: { id: "greeting", defaultMessage: "Hello {name}" },
+     }),
+ };
```

Moving messages between calls doesn't change their IDs, so the extracted messages and the translations stay the same.

:::note

When typed messages are exported from code that emits declaration files (e.g., a shared library), TypeScript reports `TS2742: The inferred type of '…' cannot be named`. Annotate them with `TypedMessageDescriptor`:

```ts
const greetingMessages: { greeting: TypedMessageDescriptor<{ name: string }> } = defineMessages<{
    greeting: { name: string };
}>({
    greeting: { id: "greeting", defaultMessage: "Hello {name}" },
});
```

:::

Then verify that the messages still extract:

```sh
cd admin
npm run intl:extract
```

### Update the breadcrumbs customizations

`StackBreadcrumbs` and `ToolbarBreadcrumbs` are now built on top of the generic `Breadcrumbs` component, so they look and behave like it.
Most of their own slots, class keys and props are removed in favor of the ones of `Breadcrumbs`.

Skip this section if your project uses `StackBreadcrumbs`, `ToolbarBreadcrumbs` and `Toolbar` without customizing their breadcrumbs.
Find the customizations:

```sh
cd admin
grep -rn -E "StackBreadcrumbs|ToolbarBreadcrumbs|breadcrumbs:" src
```

#### Replace the `separator` and `overflowLinkText` props of `StackBreadcrumbs`

The `separator` prop is replaced by `iconMapping.separator`:

```diff
- <StackBreadcrumbs separator={<MySeparatorIcon />} />
+ <StackBreadcrumbs iconMapping={{ separator: <MySeparatorIcon /> }} />
```

The `overflowLinkText` prop is removed without replacement.
The overflow button's label is rendered by the `ellipsis` slot of `Breadcrumbs`.

The icon of the back button can now be replaced through `iconMapping.backButton`.

#### Rename the `iconMapping` keys of `ToolbarBreadcrumbs`

The `iconMapping` keys of `ToolbarBreadcrumbs` match the ones of `Breadcrumbs` now:

| v10               | v11         |
| ----------------- | ----------- |
| `itemSeparator`   | `separator` |
| `openMobileMenu`  | `openMenu`  |
| `closeMobileMenu` | `closeMenu` |

This also applies when the icons are set through the `breadcrumbs` slot of `Toolbar`:

```diff
  <Toolbar
      slotProps={{
          breadcrumbs: {
-             iconMapping: { itemSeparator: <MySeparatorIcon /> },
+             iconMapping: { separator: <MySeparatorIcon /> },
          },
      }}
  />
```

#### Move the slot customizations to the `Breadcrumbs` slots

The removed slots of `StackBreadcrumbs` and `ToolbarBreadcrumbs` are replaced by the slots of `Breadcrumbs`:

| `StackBreadcrumbs` (v10) | `Breadcrumbs` (v11), desktop | `Breadcrumbs` (v11), mobile                                   |
| ------------------------ | ---------------------------- | ------------------------------------------------------------- |
| `breadcrumbs`            | `toolbarContainer`           | `toolbarContainer`                                            |
| `listItem`               | `menuContainer`              | `expandedMenuSubitemWrapper`, `expandedMenuActiveItemWrapper` |
| `link`                   | `item`                       | `expandedMenuItem`                                            |
| `disabledLink`           | `activeItem`                 | `activeItem`, `expandedMenuActiveItem`                        |
| `overflowLink`           | `overflowButton`             | — (no overflow button on mobile)                              |
| `separator`              | `separator`                  | `separator`                                                   |

`StackBreadcrumbs` used to render the same trail on all screen sizes.
`Breadcrumbs` shows the current item with a menu of the whole trail on mobile, which is rendered by other slots.
Apply a customization to the slots of both columns to keep it on all screen sizes.

| `ToolbarBreadcrumbs` (v10)              | `Breadcrumbs` (v11)                                           |
| --------------------------------------- | ------------------------------------------------------------- |
| `breadcrumbsList`                       | `toolbarContainer`                                            |
| `breadcrumbsItem`                       | `item`                                                        |
| `currentBreadcrumbsItem`                | `activeItem`                                                  |
| `breadcrumbsItemSeparator`              | `separator`                                                   |
| `breadcrumbsEllipsisItem`               | `ellipsis`                                                    |
| `mobileBreadcrumbsButton`               | `mobileRootButton`                                            |
| `mobileStandaloneCurrentBreadcrumbItem` | `mobileRootButton`                                            |
| `mobileMenuIcon`                        | `mobileMenuIcon`                                              |
| `mobileMenu`                            | `expandedMenu`                                                |
| `mobileMenuItem`                        | `expandedMenuSubitemWrapper`, `expandedMenuActiveItemWrapper` |
| `mobileMenuItemText`                    | `expandedMenuItem`, `expandedMenuActiveItem`                  |
| `mobileMenuItemNestingIndicator`        | `pageTreeVerticalLine`                                        |

`StackBreadcrumbs` keeps its `root`, `backButton` and `backButtonSeparator` slots, `ToolbarBreadcrumbs` keeps its `root` slot.
Their `root` slot renders `Breadcrumbs`, so pass the props of the `Breadcrumbs` slots through `slotProps.root.slotProps`:

```diff
  <StackBreadcrumbs
      slotProps={{
-         link: { sx: { fontWeight: 600 } },
+         root: { slotProps: { item: { sx: { fontWeight: 600 } } } },
      }}
  />
```

```diff
  <Toolbar
      slotProps={{
          breadcrumbs: {
-             slotProps: { breadcrumbsItem: { sx: { fontWeight: 600 } } },
+             slotProps: { root: { slotProps: { item: { sx: { fontWeight: 600 } } } } },
          },
      }}
  />
```

Move the `styleOverrides` of the removed class keys from `DextinityAdminStackBreadcrumbs` and `DextinityAdminToolbarBreadcrumbs` to `DextinityAdminBreadcrumbs`.
`DextinityAdminBreadcrumbs` applies to all breadcrumbs, so the overrides now affect `StackBreadcrumbs`, `ToolbarBreadcrumbs` and `Breadcrumbs` alike:

```diff title="admin/src/theme.ts"
  export const theme = createDextinityTheme({
      components: {
-         DextinityAdminStackBreadcrumbs: {
-             styleOverrides: { link: { fontWeight: 600 } },
-         },
-         DextinityAdminToolbarBreadcrumbs: {
-             styleOverrides: { breadcrumbsItem: { fontWeight: 600 } },
-         },
+         DextinityAdminBreadcrumbs: {
+             styleOverrides: { item: { fontWeight: 600 } },
+         },
      },
  });
```

To keep an override limited to one of them, target the `Breadcrumbs` class name from its `root` instead:

```ts title="admin/src/theme.ts"
DextinityAdminStackBreadcrumbs: {
    styleOverrides: {
        root: {
            "& .DextinityAdminBreadcrumbs-item": { fontWeight: 600 },
        },
    },
},
```

Update CSS selectors that use the class names of the removed slots in the same way, for example `.DextinityAdminStackBreadcrumbs-link` → `.DextinityAdminBreadcrumbs-item`.
Find them:

```sh
grep -rn -E "DextinityAdmin(Stack|Toolbar)Breadcrumbs-(breadcrumbs|listItem|link|disabledLink|overflowLink|separator|currentBreadcrumbsItem|mobile)" src
```

#### Check the scope indicator of `Toolbar`

`Toolbar` passes its `scopeIndicator` to the breadcrumbs as `startAdornment`.
The `scopeIndicator` slot is rendered inside the breadcrumbs now, instead of next to them in the top bar.
Check styles that rely on the previous position, for example a selector like `.DextinityAdminToolbar-topBar > .DextinityAdminToolbar-scopeIndicator`.

### Stop reading `__typename` from the file upload fragments

`GQLFinalFormFileUploadFragment` and `GQLFinalFormFileUploadDownloadableFragment` no longer have a `__typename` field.

Find the usages:

```sh
grep -rn "GQLFinalFormFileUpload\(Downloadable\)\?Fragment" src
```

Where your code reads `__typename` from a value of one of these types, select `__typename` in your own query and use that query's type instead.

### Replace `supports` of `createDamVideoBlock`

The `supports` option of `createDamVideoBlock` in the Admin is removed.
It only hid options from the editor and still sent them to the API, as the `DamVideoBlock` exported by the API requires them.
Its replacements `controls` and `previewImage` also leave the disabled options out of the data, so the API block has to leave them out as well.

Find the usages:

```sh
grep -rl "createDamVideoBlock" src | xargs grep -n "supports:"
```

Replace `supports` with the options, which state only what is disabled:

```diff
-export const TeaserVideoBlock = createDamVideoBlock({ name: "TeaserVideo", supports: ["controls"] });
+export const TeaserVideoBlock = createDamVideoBlock({ name: "TeaserVideo", previewImage: false });
```

In the API, use a block created with `createDamVideoBlock` with the same name and options in place of `DamVideoBlock`:

```ts
import { createDamVideoBlock } from "@dextinity/cms-api";

export const TeaserVideoBlock = createDamVideoBlock({ previewImage: false }, "TeaserVideo");
```

Then regenerate `block-meta.json` and the block types in the Admin and the Site.
The factory carries the migrations of `DamVideoBlock`, so existing content keeps loading.

### Remove `disableTypography` from `FormSection`

The deprecated `disableTypography` prop of `FormSection` is removed. The title is always rendered with `SectionHeadline` now.

Find the usages:

```sh
grep -rn "disableTypography" src
```

`AppHeaderButton` has a `disableTypography` prop as well, which is unchanged. Only update the matches on a `FormSection`.

Remove the prop and customize the title with `slotProps.title` instead, for example to set a custom `variant` on the underlying `Typography` or to hide the divider:

```diff
- <FormSection title="General" disableTypography>
+ <FormSection title="General" slotProps={{ title: { divider: false, slotProps: { headline: { variant: "h5" } } } }}>
```

### Use `null` for optional block fields

The generated block types (`dextinity generate-block-types`) type optional block fields as `T | null` instead of `?: T`, matching the API. The API rejects block inputs without the field, so use `null` instead of `undefined` for empty optional fields. Regenerate the block types and fix the type errors:

```diff title="src/blocks.generated.ts"
  export interface HeadlineBlockData {
-     eyebrow?: string;
+     eyebrow: string | null;
  }
```

Most errors are default values and `state2Output` functions that use `undefined`:

```diff
  eyebrow: {
      block: createCompositeBlockField<HeadlineBlockData["eyebrow"]>({
-         defaultValue: undefined,
+         defaultValue: null,
```

`BlocksFinalForm` submits a cleared field as `null`, as long as the field is part of the form's `initialValues`.

Type checks don't catch these runtime pitfalls, so search for them as well:

- Strict comparisons with `undefined` (`eyebrow === undefined`) miss `null`. Use `!eyebrow` or `eyebrow === null` instead.
- Default values (`{ eyebrow = "" }` or `function f(eyebrow = "")`) don't apply to `null`. Use `eyebrow ?? ""` instead.
- Values of optional fields can't be passed to props that only accept `undefined`. Convert them where needed, e.g., `eyebrow ?? undefined`.

### Update React Router to v8

The admin packages now require React Router v8 instead of v5. Your app uses the native React Router v8 APIs (`<Routes>`, `<Route element>`, `<Navigate>`, `useNavigate`, relative routes), and the Dextinity router components work inside them. There's no compatibility layer for the v5 APIs, so every routing call of your admin has to be migrated.

Work through the following steps in order. Type-check after each step:

```sh
cd admin
npx tsc --noEmit
```

TypeScript doesn't catch every change: a route path that no longer matches renders nothing. Check the pages of your admin in the browser after migrating.

#### Update the React Router dependencies

React Router v8 is a single package. `react-router-dom`, `history` and the `@types/*` packages aren't needed anymore. React Router v8 requires React 19.2.7, so the admin packages require `react` and `react-dom` `^19.2.7` now.

```sh
cd admin
npm uninstall react-router-dom history @types/react-router @types/react-router-dom @types/history
npm install react-router@^8.5.1 react@^19.2.7 react-dom@^19.2.7
```

```diff title="admin/package.json"
{
    "dependencies": {
-       "react": "^19.0.0",
-       "react-dom": "^19.0.0",
-       "react-router": "^5.3.4",
-       "react-router-dom": "^5.3.4",
+       "react": "^19.2.7",
+       "react-dom": "^19.2.7",
+       "react-router": "^8.5.1",
    },
    "devDependencies": {
-       "@types/history": "^4.7.11",
-       "@types/react-router": "^5.1.20",
-       "@types/react-router-dom": "^5.3.3",
    }
}
```

Remove `history` and the `@types/react-router*` packages from any other package of your project that only used them for the admin.

#### Import everything from `react-router`

Replace all imports from `react-router-dom` and `history` with imports from `react-router`:

```sh
grep -rnE "from \"(react-router-dom|history)\"" src
```

```diff
- import { Link, useHistory } from "react-router-dom";
- import type { Location, Action } from "history";
+ import { Link, useNavigate } from "react-router";
+ import type { Location, NavigationType } from "react-router";
```

The `Action` type of `history` is `NavigationType` in React Router v8. It's a string enum (`"POP"`, `"PUSH"`, `"REPLACE"`), so comparisons with string literals still compile.

#### Migrate the routing of your app

Replace the v5 APIs with their v8 counterparts:

| React Router v5                                                       | React Router v8                                                                                                         |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `<Switch>`                                                            | `<Routes>`                                                                                                              |
| `<Route path="/products" component={Products} />`                     | `<Route path="products/*" element={<Products />} />`                                                                    |
| `<Route path="/products" render={(props) => <Products {...props} />}` | `<Route path="products/*" element={<Products />} />`, read the route data with hooks                                    |
| `<Route exact path="/products">`                                      | `<Route path="products">` (routes match exactly by default)                                                             |
| `<Route path="/products">{({ match }) => …}</Route>`                  | `useMatch({ path: "/products", end: false })`                                                                           |
| `<Redirect to="/products" />`                                         | `<Navigate to="/products" replace />`                                                                                   |
| `<Redirect exact from="/" to="/products" />` inside `<Switch>`        | `<Route index element={<Navigate to="/products" replace />} />`                                                         |
| `history.push(url)` (from `useHistory()`)                             | `navigate(url)` (from `useNavigate()`)                                                                                  |
| `history.replace(url)`                                                | `navigate(url, { replace: true })`                                                                                      |
| `history.goBack()`                                                    | `navigate(-1)`                                                                                                          |
| `history.listen(callback)`                                            | `useLocation()` and `useNavigationType()` in an effect                                                                  |
| `useRouteMatch()` (without arguments)                                 | `useCurrentRouteMatch()` from `@dextinity/admin`, see [below](#replace-the-route-match-in-pages-blocks-and-dialogs)     |
| `useRouteMatch("/products/:id")`                                      | `useMatch({ path: "/products/:id", end: false })`                                                                       |
| `matchPath(pathname, { path, exact })`                                | `matchPath({ path, end: exact }, pathname)` (the arguments are swapped, and `end` defaults to `true`)                   |
| `withRouter`, `RouteComponentProps`                                   | `useLocation()`, `useNavigate()` and `useParams()`                                                                      |
| `<Prompt>`, `history.block()`                                         | `RouterPrompt` from `@dextinity/admin`. Never use `useBlocker` or `unstable_usePrompt`, see [below](#update-the-router) |
| `<Link to={(location) => …}>`, `<Link innerRef>`, `<Link component>`  | `<Link to="…">` with a string or object, `<Link ref>`                                                                   |
| `<NavLink exact activeClassName="active">`                            | `<NavLink end className={({ isActive }) => …}>`                                                                         |

Find the usages:

```sh
grep -rnE "\b(Switch|Redirect|useHistory|useRouteMatch|withRouter|RouteComponentProps|Prompt|NavLink|matchPath|history)\b|<Route\b" src --include="*.tsx" --include="*.ts"
```

Follow these rules when migrating the routes:

1. **Nested route paths are relative.** A `<Routes>` inside another route matches the URL below that route. Absolute paths only match where the enclosing route is at the root URL `/`, e.g., at the top level of the router. Below a route, and inside a `StackPage`, `RouterTab`, `EditDialog` or the children of `ContentScopeProvider`, an absolute path or a path built from `match.url` or `match.path` silently matches nothing. Use relative paths instead.
2. **A route that renders further routing needs a trailing `/*`.** This applies to every route whose element contains `<Routes>`, `Stack`, `StackSwitch`, `RouterTabs`, `EditDialog` or `MasterMenuRoutes`. Without it, only the exact URL of the route matches and the sub pages stay blank.
3. **`<Routes>` ranks its routes by specificity.** v5's `<Switch>` rendered the first match, so the order of the routes no longer matters. A catch-all `*` route only renders when nothing else matches.

```diff
- import { Redirect, Route, Switch, useRouteMatch } from "react-router";
+ import { Navigate, Route, Routes } from "react-router";

  function ProductsRoutes() {
-     const match = useRouteMatch();
      return (
-         <Switch>
-             <Route path={`${match.path}/variants`} component={VariantsPage} />
-             <Route path={`${match.path}/list`} render={() => <ProductsPage />} />
-             <Redirect to={`${match.url}/list`} />
-         </Switch>
+         <Routes>
+             <Route path="variants/*" element={<VariantsPage />} />
+             <Route path="list/*" element={<ProductsPage />} />
+             <Route index element={<Navigate to="list" replace />} />
+         </Routes>
      );
  }
```

Relative links and navigations also work inside the Dextinity router components now: in a `StackPage`, a `RouterTab`, the content of an `EditDialog` and the initial page of a `StackSwitch`, `<Link to="details">` resolves below the URL of the page, `".."` goes to the parent URL, and `useParams()` returns the params of the parent routes plus the `id` of the page or selection.

#### Update the router

`RouterBrowserRouter` and `RouterMemoryRouter` are React Router data routers now and include the `RouterPromptHandler`. Their props changed:

| Component             | Before                                                                                        | After                                                                   |
| --------------------- | --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `RouterBrowserRouter` | v5 `BrowserRouterProps` (`basename`, `getUserConfirmation`, `forceRefresh`, `keyLength`)      | `RouterBrowserRouterProps`: `basename`                                  |
| `RouterMemoryRouter`  | v5 `MemoryRouterProps` (`initialEntries`, `initialIndex`, `getUserConfirmation`, `keyLength`) | `RouterMemoryRouterProps`: `initialEntries`, `initialIndex`, `basename` |

```diff
- <RouterBrowserRouter basename="/admin" getUserConfirmation={getUserConfirmation}>
+ <RouterBrowserRouter basename="/admin">
```

The confirmation dialog for `RouterPrompt` is always built in. The props are only read when the router is created.

- Don't render a React Router router (`<Router history>`, `<BrowserRouter>`, `<MemoryRouter>`, `<HashRouter>`, `unstable_HistoryRouter`) inside or around the Dextinity routers. React Router v8 throws when routers are nested.
- For a router inside another router, for instance in a dialog with its own navigation, use `<RouterMemoryRouter>`. It can be nested and isolates its location, routes, `SubRoute`s and prompts from the outer router: its `RouterPrompt`s only block its own navigations. Inside it, `useContentScope()` returns an empty scope, so read the scope outside and pass it in.
- `RouterPromptHandler` no longer takes an `apiRef` and renders the confirmation dialog itself. It only works inside a data router, which `RouterBrowserRouter` and `RouterMemoryRouter` already include. If you combined a React Router router with your own `RouterPromptHandler`, replace both with `RouterBrowserRouter` or `RouterMemoryRouter`.
- Don't call `useBlocker` or `unstable_usePrompt` in your app. A data router supports only one blocker, and the `RouterPromptHandler` owns it. Use `RouterPrompt` instead.
- The data APIs of React Router (loaders, actions, `useLoaderData`, route handles) aren't available, because the routes of your app are descendant `<Routes>`.

```sh
grep -rnE "\b(BrowserRouter|MemoryRouter|HashRouter|HistoryRouter|getUserConfirmation|useBlocker|unstable_usePrompt|RouterPromptHandler)\b" src
```

#### Update the `RouterPrompt` messages

The `message` of `RouterPrompt` receives the `Location` and `NavigationType` of React Router instead of the types of `history`:

```diff
- import type { Action, Location } from "history";
+ import type { Location, NavigationType } from "react-router";

  <RouterPrompt
-     message={(location: Location, action: Action) => {
+     message={(location: Location, action: NavigationType) => {
          if (location.pathname.startsWith(routeUrl)) {
              return true;
          }
          return intl.formatMessage({ id: "editPage.discardChanges", defaultMessage: "Discard unsaved changes?" });
      }}
  />
```

`location.state` is typed `any`, and `location.key` is always set. Returning `false` still blocks the navigation without showing a dialog.

If you register prompts directly with the exported `RouterContext`, its `register()` options use the same types, and `path` is optional now.

#### Update `ForcePromptRoute`, `SubRouteIndexRoute` and `RouteWithErrorBoundary`

React Router v8's `<Routes>` only accepts `<Route>` children, so these components are no longer routes.

`ForcePromptRoute` takes an absolute `path` that matches non-exactly and renders its children while it matches. `exact`, `component`, `render` and children functions are removed:

```diff
- <ForcePromptRoute path={`${urlPrefix}/:id/edit`} exact render={() => <EditForm />} />
+ <ForcePromptRoute path={`${urlPrefix}/:id/edit`}>
+     <EditForm />
+ </ForcePromptRoute>
```

The children function of `SubRouteIndexRoute` receives `{ match }`, a React Router `PathMatch` or `null`, instead of the v5 route props. Use `match.pathnameBase` instead of `match.url`:

```diff
  <SubRouteIndexRoute>
-     {({ match }) => <ProductsGrid url={match?.url} />}
+     {({ match }) => <ProductsGrid url={match?.pathnameBase} />}
  </SubRouteIndexRoute>
```

`RouteWithErrorBoundary` wraps the element of a route now and takes the props of `ErrorBoundary`. The error resets when navigating to another route:

```diff
- <Switch>
-     <RouteWithErrorBoundary path="/products" component={Products} />
- </Switch>
+ <Routes>
+     <Route
+         path="products/*"
+         element={
+             <RouteWithErrorBoundary>
+                 <Products />
+             </RouteWithErrorBoundary>
+         }
+     />
+ </Routes>
```

```sh
grep -rnE "\b(ForcePromptRoute|SubRouteIndexRoute|RouteWithErrorBoundary)\b" src
```

#### Update the links

`StackLink` and `MainNavigationItemRouterLink` are based on React Router v8's `Link`:

- `innerRef` and `component` are removed. Use `ref`.
- The function form of `to` is removed from `MainNavigationItemRouterLink`. A relative `to` resolves against the current route, both for the link and its selected state.
- The selected state of `MainNavigationItemRouterLink` and the auto-opening of `MainNavigationCollapsibleItem` still match the URL as a prefix. A search or hash in `to` no longer breaks the matching, and the trailing slash no longer matters.
- The `link`, `overflowLink` and `backButton` slots of `StackBreadcrumbs`, the `link` slot of `ToolbarBreadcrumbs` and `slotProps.iconButton` of `ToolbarBackButton` take the props of React Router v8's `Link`. The `link` slot of `StackBreadcrumbs` renders the `Link` directly. It no longer nests a `BreadcrumbLink` and no longer writes a `variant` attribute to the `<a>`, so adjust styles that target them.

```diff
- <StackLink pageName="edit" payload={id} innerRef={linkRef}>
+ <StackLink pageName="edit" payload={id} ref={linkRef}>
```

```sh
grep -rnE "innerRef|MainNavigationItemRouterLink|StackBreadcrumbs|ToolbarBreadcrumbs|ToolbarBackButton" src
```

#### Replace the route match in pages, blocks and dialogs

Code that read the v5 route match inside a `StackPage`, `RouterTab`, `EditDialog`, the initial page of a `StackSwitch` or a master menu route uses `useCurrentRouteMatch()` from `@dextinity/admin` now. It returns `{ url, pattern }` or `null`: `url` corresponds to v5's `match.url`, and `pattern` to v5's `match.path`. Like v5's `useRouteMatch()`, it ignores `SubRoute`s. Use `useSubRoutePrefix()` where you need the `SubRoute`s included.

This affects, for instance, the `parentUrl` of the `BlockContext` in edit pages of documents and custom blocks:

```diff
- import { useRouteMatch } from "react-router";
+ import { useCurrentRouteMatch } from "@dextinity/admin";
+ import { matchPath, useLocation } from "react-router";

- const match = useRouteMatch();
- const tabRouteMatch = useRouteMatch<{ tab: string }>(`${match.path}/:tab`);
+ const routeUrl = useCurrentRouteMatch()?.url ?? "";
+ const { pathname } = useLocation();
+ const tab = matchPath({ path: `${routeUrl}/:tab`, end: false }, pathname)?.params.tab;

- if (tabRouteMatch?.params.tab === "stage") {
+ if (tab === "stage") {
      previewState = StageBlock.createPreviewState(document.stage, {
          ...blockContext,
-         parentUrl: `${match.url}/stage`,
+         parentUrl: `${routeUrl}/stage`,
      });
  } else {
      previewState = PageContentBlock.createPreviewState(document.content, {
          ...blockContext,
-         parentUrl: match.url,
+         parentUrl: routeUrl,
      });
  }

  <RouterPrompt
-     message={(location) => (location.pathname.startsWith(match.url) ? true : discardChangesMessage)}
+     message={(location) => (location.pathname.startsWith(routeUrl) ? true : discardChangesMessage)}
  />
```

```sh
grep -rn "useRouteMatch" src
```

The `url` of `useCurrentRouteMatch()` and the prefix returned by `useSubRoutePrefix()` are encoded like React Router's route URLs, and so are the URLs built from them, such as the `parentUrl` above. In browser history, they're percent-encoded (e.g., `/%C3%BCber/de/pages`), where v5 returned them decoded (`/über/de/pages`). In memory history, they're decoded.

:::note

`location.pathname` keeps the encoding of the URL that was opened, while route URLs follow React Router's encoding. Both agree for canonical browser URLs, which is the common case. If your admin has to handle URLs with special characters in another encoding (e.g., lowercase hex as in `/%c3%bcber`), compare decoded segments. Don't use `useMatch({ path: routeUrl })` for this: it matches against the decoded pathname and fails for every non-ASCII route URL in browser history.

:::

The `cms-admin` components that use the route match internally (`BlockAdminTabs`, `BlockPreviewWithTabs`, `HiddenInSubroute`, `createOptionalBlock`, the composite, list, blocks and columns blocks, `HoverPreviewComponent`) need no changes, but they must be rendered inside a route, such as a `StackPage` or a master menu route.

#### Update the `ContentScopeProvider`

The children of `ContentScopeProvider` are rendered as the element of a route at the URL of the content scope. Routes inside them must be relative, and `SitePreview` is rendered as an element without route props:

```diff title="src/App.tsx"
- import { Route, Switch } from "react-router";
+ import { Route, Routes } from "react-router";

  <ContentScopeProvider>
-     {({ match }) => (
-         <Switch>
-             <Route
-                 path={`${match.path}/preview`}
-                 render={(props) => <SitePreview resolvePath={(path: string, scope) => `/${scope.language}${path}`} {...props} />}
-             />
-             <Route
-                 render={() => (
-                     <MasterLayout headerComponent={MasterHeader} menuComponent={AppMasterMenu}>
-                         <AppMasterMenuRoutes />
-                     </MasterLayout>
-                 )}
-             />
-         </Switch>
-     )}
+     {() => (
+         <Routes>
+             <Route path="preview/*" element={<SitePreview resolvePath={(path: string, scope) => `/${scope.language}${path}`} />} />
+             <Route
+                 path="*"
+                 element={
+                     <MasterLayout headerComponent={MasterHeader} menuComponent={AppMasterMenu}>
+                         <AppMasterMenuRoutes />
+                     </MasterLayout>
+                 }
+             />
+         </Routes>
+     )}
  </ContentScopeProvider>
```

Keep the `ContentScopeProvider` directly inside the router, because the scope URLs are absolute. It redirects to the default scope with `<Navigate replace>`, which happens after the first render.

The `match` passed to the children and returned by `useContentScope()` is a `ContentScopeMatch` (`{ params, url, isExact }`) instead of v5's `match`:

- `match.path` is removed. Use relative routes inside the children, or build absolute URLs from `match.url`.
- `match.url` is the URL of the scope route without a trailing slash (`""` for scopes without dimensions). Every `useCurrentRouteMatch().url` below the scope starts with it.
- In browser history, `match.url` is percent-encoded like React Router's route URLs (`/%C3%BCber/de`), where v5 returned it decoded (`/über/de`).

If you pass a custom `location` to `ContentScopeProvider`, `createPath` returns structured paths now instead of v5 path patterns with regular expressions. Each entry of a path is one URL segment, with the dimension and its allowed values. Return an array of paths to support several URL formats; the first matching path wins:

```diff
+ import { type ContentScopeLocation } from "@dextinity/cms-admin";

- const location = {
-     createPath: () => "/:language(de|en)",
+ const location: ContentScopeLocation = {
+     createPath: () => [{ dimension: "language", values: ["de", "en"] }],
      createUrl: (scope) => `/${scope.language}`,
  };
```

```diff
- createPath: () => ["/:domain(main|secondary)/:language(de|en)", "/:country(at)"],
+ createPath: () => [
+     [
+         { dimension: "domain", values: ["main", "secondary"] },
+         { dimension: "language", values: ["de", "en"] },
+     ],
+     [{ dimension: "country", values: ["at"] }],
+ ],
```

The values are compared literally and case-insensitively with exactly one URL segment. Regular expressions aren't supported anymore. Dimension names must be valid route param names (letters, digits, `_` and `-`). Scopes with `null` values now work with the default location (written as `-` in the URL).

```sh
grep -rnE "createPath|ContentScopeProvider|useContentScope\(\)|match\.path|SitePreview" src
```

#### Update the master menu

The `route` of a `MasterMenuData` item is a `MasterMenuRoute` (`{ path, element }`) now instead of v5 `RouteProps`. Replace `component` and `render` with `element`. `children`, `exact`, `strict` and `sensitive` are removed. Keep the paths as they are: they start with a slash, are relative to the content scope and match the URLs below them too. Paths must use the v8 syntax, so regular expressions in params and arrays of paths aren't supported.

```diff title="src/common/MasterMenu.tsx"
  {
      type: "route",
      primary: <FormattedMessage id="menu.dashboard" defaultMessage="Dashboard" />,
      icon: <Dashboard />,
-     route: { path: "/dashboard", component: DashboardPage },
+     route: { path: "/dashboard", element: <DashboardPage /> },
  },
  {
      type: "route",
      primary: <FormattedMessage id="menu.dam" defaultMessage="Assets" />,
      icon: <Assets />,
-     route: { path: "/assets", render: () => <DamPage additionalToolbarItems={<ImportFromPicsum />} /> },
+     route: { path: "/assets", element: <DamPage additionalToolbarItems={<ImportFromPicsum />} /> },
  },
  {
      type: "route",
      primary: <FormattedMessage id="menu.newsletter.emailCampaigns" defaultMessage="Email campaigns" />,
-     route: { path: "/newsletter/email-campaigns", component: CampaignsPage },
+     route: { path: "/newsletter/email-campaigns", element: <CampaignsPage /> },
  },
```

Routes that read the route props move into a component that uses hooks:

```diff
- route: {
-     path: "/pages/pagetree/:category",
-     render: ({ match }: RouteComponentProps<{ category: string }>) => {
-         const category = urlParamToCategory(match.params.category);
-         if (category === undefined) {
-             return <Redirect to={`${match.url}/dashboard`} />;
-         }
-         return <PagesPage path={`/pages/pagetree/${match.params.category}`} category={category} /* ... */ />;
-     },
- },
+ route: { path: "/pages/pagetree/:category", element: <PageTreePage /> },

+ function PageTreePage() {
+     const { category: categoryParam = "" } = useParams<{ category: string }>();
+     const { match: contentScopeMatch } = useContentScope();
+     const category = urlParamToCategory(categoryParam);
+     if (category === undefined) {
+         return <Navigate to={`${contentScopeMatch.url}/dashboard`} replace />;
+     }
+     return <PagesPage path={`/pages/pagetree/${categoryParam}`} category={category} /* ... */ />;
+ }
```

The example redirects an invalid category to the dashboard of the content scope (e.g., `/main/en/dashboard`). The v5 redirect to `${match.url}/dashboard` led below the invalid category (e.g., `/main/en/pages/pagetree/foo/dashboard`), which is still invalid and rendered an empty page.

`MasterMenuRoutes` renders a `<Routes>` with a `path/*` route for each menu route, wrapped in a `RouteWithErrorBoundary`, and redirects the URL of the content scope to the first route. Render it inside the scope route, as shown above. The routes are ranked by specificity instead of being matched in the order of the menu. This only makes a difference if a less specific menu route came before a more specific one, which therefore never rendered. `useRoutePropsFromMasterMenuData()` returns `MasterMenuRoute[]`.

The pages of `@dextinity/brevo-admin` are components without props and work as `element` directly (`<CampaignsPage />`, `<BrevoContactsPage />`, …).

```sh
grep -rnE "route: \{|component:|render:|RouteComponentProps" src
```

#### Update the tests

Navigations are asynchronous now, because the routers are data routers. They are applied after the click or the `navigate()` call has returned.

- Render tests inside `<RouterMemoryRouter initialEntries={["/products"]}>` instead of passing a `history` object to `<Router>`. Use `initialEntries` and `initialIndex` to set the starting location.
- Read the location with a small component that calls `useLocation()`, instead of reading `history.location`.
- Wait for navigations and redirects with `findBy*`, `waitFor` or `await act(async () => …)`.
- MUI dialogs stay in the DOM during their exit transition, so assert their disappearance in `waitFor`.

```diff
- const history = createMemoryHistory({ initialEntries: ["/products"] });
- render(
-     <Router history={history}>
-         <ProductsPage />
-     </Router>,
- );
- fireEvent.click(getByText("Edit"));
- expect(history.location.pathname).toBe("/products/1/edit");
+ let pathname: string | undefined;
+ function LocationSpy() {
+     pathname = useLocation().pathname;
+     return null;
+ }
+ render(
+     <RouterMemoryRouter initialEntries={["/products"]}>
+         <ProductsPage />
+         <LocationSpy />
+     </RouterMemoryRouter>,
+ );
+ fireEvent.click(getByText("Edit"));
+ await waitFor(() => expect(pathname).toBe("/products/1/edit"));
```

In Storybook, replace a React Router `MemoryRouter` inside a story with `RouterMemoryRouter`.

#### Review the behaviour changes

The following changes don't require code changes, but check whether your admin relies on the old behaviour:

- Closing a dirty `EditDialog` on the initial page of a `StackSwitch` (Cancel or deselect) asks "Do you want to save your changes?", like `EditDialog`s everywhere else. v5 closed it without asking.
- Inside an `EditDialog` on the initial page of a `StackSwitch`, the route context is the selection (e.g., `/products/index/7`). `useParams().id` is the selected id, and `RouterTabs` and the default `subRoutePath` of `FinalForm` and `SaveBoundary` build their URLs below the selection.
- Navigating to an empty prefix (the initial page, deselecting a `SelectionRoute` or the default tab of `RouterTabs` at the root of the router) goes to `/`. v5 stayed on the current URL.
- `MainNavigation` closes its temporary drawer on every location change, as before.
- Data Grids that persist their column state with `usePersistentColumnState` keep their keys in pages rendered by Dextinity components. In the following cases, the key changes and the stored column state is lost once:
    - Grids inside an `EditDialog` or `SelectionRoute` on the initial page of a `StackSwitch` (e.g., `/products/index/:id` instead of `/products/:id`).
    - Grids rendered directly in a master menu route (e.g., the `WarningsGrid`), whose key now starts with `/:domain/:language` instead of the regular expression of the content scope.
    - Grids inside the tabs of `BlockAdminTabs` (e.g., `DependentsList` and `DependenciesList`), which share their column state between pages now instead of storing it per page.
    - Grids in your own routes whose v5 path contained regular expressions, path arrays or concrete URLs from `match.url`.

#### Verify that no React Router v5 APIs remain

```sh
cd admin
grep -rnE "react-router-dom|from \"history\"|\b(useHistory|useRouteMatch|withRouter|RouteComponentProps|Switch|Redirect)\b|<Route\b.*\b(component|render|exact)\b" src --include="*.tsx" --include="*.ts"
```

The command must not find anything except components of other libraries with the same name, such as MUI's `Switch`. Also check the master menu for `component:` and `render:`:

```sh
cd admin
grep -rnE "\b(component|render):" src/common/MasterMenu.tsx
```

Then type-check the admin and fix the remaining errors:

```sh
cd admin
npx tsc --noEmit
```

Start the admin and open each page of the master menu, a stack page, a tab and an edit dialog to check that they render.

### Update Apollo Client to v4

The admin packages now require Apollo Client v4. See the [Apollo Client 4 migration guide](https://www.apollographql.com/docs/react/migrating/apollo-client-4-migration) for the complete list of changes.

Update `@apollo/client` and add `rxjs`, which Apollo Client v4 requires as a peer dependency:

```sh
cd admin
npm install @apollo/client@^4.3.5 rxjs@^7.8.2
```

#### Run the codemod

Apollo provides a codemod that moves the imports to their new entry points (e.g., the React hooks to `@apollo/client/react`) and renames the types that moved into namespaces (e.g., `QueryHookOptions` to `useQuery.Options`):

```sh
cd admin
npx @apollo/client-codemod-migrate-3-to-4 --parser tsx --extensions ts,tsx src
```

#### Remove the codemod's placeholders

The codemod adds code marked with `Inserted by Apollo Client 3->4 migration codemod`. Find it:

```sh
grep -rn "Inserted by Apollo Client 3->4 migration codemod" src
```

Remove the `localState` option and the `LocalState` import unless your project uses the `@client` directive. Remove the `incrementalHandler` option, the `Defer20220824Handler` import and the `declare module "@apollo/client"` block unless your project uses the `@defer` directive.

The codemod also imports some removed types from `@apollo/client/v4-migration`. These imports only exist to help with the migration, so replace them:

```sh
grep -rn "@apollo/client/v4-migration" src
```

`ApolloError` doesn't exist anymore. Check for the specific error class instead:

```diff
- import { ApolloError } from "@apollo/client";
+ import { CombinedGraphQLErrors } from "@apollo/client";

- if (error instanceof ApolloError && error.graphQLErrors.length > 0) {
-     showErrors(error.graphQLErrors);
+ if (CombinedGraphQLErrors.is(error)) {
+     showErrors(error.errors);
  }
```

#### Check the loading states

`notifyOnNetworkStatusChange` is `true` by default now, so `loading` is `true` while a query refetches or polls. Where your admin replaces its content with a loading indicator, it shows the indicator on every poll or refetch. Show the loading indicator only while there's no data yet, or pass `notifyOnNetworkStatusChange: false` to keep the previous behavior.

Pass `notifyOnNetworkStatusChange: false` in your Data Grids, so a refetch doesn't show the loading overlay of a Data Grid:

```diff
  const { data, loading, error } = useQuery<GQLProductsGridQuery, GQLProductsGridQueryVariables>(productsQuery, {
      variables: { offset, limit, sort, filter },
+     notifyOnNetworkStatusChange: false,
  });
```

Find them:

```sh
grep -rln "<DataGrid" src
```

#### Update the usages of the changed Dextinity APIs

`ApolloClient` has no type parameter anymore. Remove it where your code passes the client to Dextinity, e.g., in the `onPaste` and `onDelete` callbacks of `CrudContextMenu`, in `submitChangesWithMutation`, in `queryUpdatedAt`, in `resolvePath` of a dependency, or when reading `apolloClient` from the block context:

```diff
- onPaste={async ({ input, client }: { input: CopyData; client: ApolloClient<object> }) => {
+ onPaste={async ({ input, client }: { input: CopyData; client: ApolloClient }) => {
```

The errors that Dextinity passes to your code are typed as `ErrorLike` instead of `ApolloError`. This affects the `error` prop of `TableQuery`, the `error` component of `Selected`, the `error` returned by `usePage` and the `query.error` returned by `useEditState`. Use the `is()` helpers of the error classes instead of `graphQLErrors` and `networkError`:

```diff
- import { type ApolloError } from "@apollo/client";
+ import { CombinedGraphQLErrors, type ErrorLike } from "@apollo/client";

- function ErrorMessage({ error }: { error: ApolloError }) {
-     return <>{error.graphQLErrors[0]?.message}</>;
+ function ErrorMessage({ error }: { error: ErrorLike }) {
+     return <>{CombinedGraphQLErrors.is(error) ? error.errors[0]?.message : error.message}</>;
  }
```

The options of `useTableQuery` and `useSaveConflictQuery` are based on the Apollo Client 4 types. Remove `onCompleted` and `onError` from `useTableQuery`; handle the result in an effect instead.

`ITableQueryHookResult` is a type alias now, so you can't extend it with declaration merging.

### Return every content scope dimension the full-text search needs from `getContentScopesForUser`

`myFullTextSearch` only finds entities in the content scopes the user has the required permission for.
Before, a permission in any content scope was enough.
The search checks the content scopes returned by `getContentScopesForUser` and `getPermissionsForUser`, and doesn't call `isAllowed`.
If your access control service overrides `isAllowed` to check a dimension that `getContentScopesForUser` leaves out, the search doesn't find the entities that have this dimension.

Find an override of `isAllowed`:

```sh
grep -rn "isAllowed(" src --include=*.ts
```

If it checks a dimension that `getContentScopesForUser` leaves out, return this dimension, with the wildcard `"*"` if the user may access every value:

```diff
 getContentScopesForUser(user: User): ContentScopesForUser {
-    return [{ domain: "main" }];
+    return [{ domain: "main", language: "*" }];
 }
```

### Update the queries of `myFullTextSearch`

`myFullTextSearch` returns `FullTextSearchResults` instead of `PaginatedEntityInfo`.
Its results are of type `FullTextSearchResult` instead of `EntityInfo`, and `limit` is at most 50.
`SearchHeaderItem` is already updated, so only your own queries are affected.

Find them:

```sh
grep -rn "myFullTextSearch" src
```

Selections such as `nodes { id entityName name secondaryInformation } totalCount` keep working.
Change fragments on `EntityInfo` that are spread into the results to `FullTextSearchResult`:

```diff
- fragment SearchResult on EntityInfo {
+ fragment SearchResult on FullTextSearchResult {
      id
      entityName
      name
  }
```

Lower a `limit` above 50 to 50.

### Import the color picker from `@dextinity/admin`

The `@dextinity/admin-color-picker` package has been merged into `@dextinity/admin`. Remove the package:

```diff title="admin/package.json"
{
    "dependencies": {
-       "@dextinity/admin-color-picker": "10.15.0",
    }
}
```

Import its components and types from `@dextinity/admin` instead:

```diff
- import { ColorField } from "@dextinity/admin-color-picker";
+ import { ColorField } from "@dextinity/admin";
```

### Move the entity map to the `entityMeta` option

`DextinityConfigProvider` no longer has a `dependencies` option. Pass the map of `entityDependencyMap` directly to the new `entityMeta` option. Find the usage:

```sh
grep -rn "entityDependencyMap" src
```

```diff title="admin/src/App.tsx"
<DextinityConfigProvider
    // ...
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

These exports are renamed:

| Before                            | After                             |
| --------------------------------- | --------------------------------- |
| `DependencyInterface`             | `EntityMeta`                      |
| `createDependencyMethods`         | `createEntityMetaMethods`         |
| `createDocumentDependencyMethods` | `createDocumentEntityMetaMethods` |
| `createDamFileDependency`         | `createDamFileEntityMeta`         |

Find the usages:

```sh
grep -rlwE "DependencyInterface|createDependencyMethods|createDocumentDependencyMethods|createDamFileDependency" src
```

Rename your own constants as well, for example `NewsDependency` to `NewsEntityMeta`:

```diff
- import { createDependencyMethods, type DependencyInterface } from "@dextinity/cms-admin";
+ import { createEntityMetaMethods, type EntityMeta } from "@dextinity/cms-admin";

- export const NewsDependency: DependencyInterface = {
+ export const NewsEntityMeta: EntityMeta = {
      displayName: <FormattedMessage id="news.displayName" defaultMessage="News" />,
-     ...createDependencyMethods({
+     ...createEntityMetaMethods({
```

### Remove the publisher and the builds UI

`BuildEntry`, `PublisherPage` and `LatestBuildsDashboardWidget` are removed together with the API for builds. The `SsgRunning` and `SsgStandby` icons are removed from `@dextinity/admin-icons`.

Find the usages:

```sh
grep -rnE "BuildEntry|PublisherPage|LatestBuildsDashboardWidget|SsgRunning|SsgStandby|\"builds\"" src
```

Remove `BuildEntry` from the header:

```diff title="admin/src/common/MasterHeader.tsx"
  <ContentScopeControls />
- <BuildEntry />
  <UserHeaderItem />
```

Remove the publisher route from the master menu:

```diff title="admin/src/common/MasterMenu.tsx"
- {
-     type: "route",
-     primary: <FormattedMessage id="menu.publisher" defaultMessage="Publisher" />,
-     route: {
-         path: "/system/publisher",
-         element: <PublisherPage />,
-     },
-     requiredPermission: "builds",
- },
```

Remove `LatestBuildsDashboardWidget` from the dashboard, and remove every other check for the `builds` permission, for instance `isAllowed("builds")`.

### Update styles targeting the TipTap rich text toolbar

The editor of `createTipTapRichTextBlock` is now `TipTapRichTextEditor` from `@dextinity/admin`, so its toolbar's class name changes from `DextinityAdminTipTapToolbar-root` to `DextinityAdminTipTapRichTextEditorToolbar-root`.

Find the usages:

```sh
grep -rn "DextinityAdminTipTapToolbar" src
```

Replace the class name:

```diff
-    .DextinityAdminTipTapToolbar-root {
+    .DextinityAdminTipTapRichTextEditorToolbar-root {
```

To restyle the toolbar everywhere, prefer `styleOverrides` of `DextinityAdminTipTapRichTextEditorToolbar` in the theme over a class name selector.

### Rename overridden messages of the TipTap rich text editor

The messages of the editor of `createTipTapRichTextBlock` move from `dextinity.blocks.tipTapRichText.*` to `dextinity.tipTapRichTextEditor.*`.
The messages of the block itself keep their IDs: `dextinity.blocks.tipTapRichText`, `dextinity.blocks.tipTapRichText.insertBlock`, `dextinity.blocks.tipTapRichText.insertBlock.tooltip`, `dextinity.blocks.tipTapRichText.editBlock` and `dextinity.blocks.tipTapRichText.removeBlock`.

Find the messages your project overrides:

```sh
grep -rn "dext[a-z]*\.blocks\.tipTapRichText\." src
```

Also check your project's own translation files, if it keeps overrides there.

Rename each one that isn't a message of the block itself.
The underline tooltip's ID also loses a typo:

```diff
-  "dextinity.blocks.tipTapRichText.bold.tooltip": "Fett",
-  "dextintiy.blocks.tipTapRichText.underline.tooltip": "Unterstrichen",
+  "dextinity.tipTapRichTextEditor.bold.tooltip": "Fett",
+  "dextinity.tipTapRichTextEditor.underline.tooltip": "Unterstrichen",
```

<!-- "Verify lint passes" must always be the last step for this service. -->

### Replace `FormMutation` with `useMutation`

`FormMutation` is removed from `@dextinity/admin`. Find the usages:

```sh
grep -rn "FormMutation" src
```

Call `useMutation` from `@apollo/client/react` for each mutation instead, and combine their loading and error states:

```diff
- import { FormMutation } from "@dextinity/admin";
+ import { useMutation } from "@apollo/client/react";

- <FormMutation createMutation={createMutation} updateMutation={updateMutation}>
-     {({ create, update }, { loading, error }) => <MyForm onCreate={create} onUpdate={update} loading={loading} error={error} />}
- </FormMutation>
+ const [create, { loading: createLoading, error: createError }] = useMutation(createMutation);
+ const [update, { loading: updateLoading, error: updateError }] = useMutation(updateMutation);
+
+ <MyForm onCreate={create} onUpdate={update} loading={updateLoading || createLoading} error={updateError ?? createError} />
```

### Type the values of checkbox and switch fields as `boolean`

The value of `CheckboxField`, `SwitchField`, `FinalFormCheckbox` and `FinalFormSwitch` is typed as `boolean` instead of `string` now. Find the fields:

```sh
grep -rnE "<(CheckboxField|SwitchField)|FinalForm(Checkbox|Switch)\b" src
```

Where one of them gets `validate`, `parse` or `format`, retype the value parameter from `string` to `boolean`:

```diff
- <CheckboxField name="inStock" validate={(value: string) => ...} />
+ <CheckboxField name="inStock" validate={(value: boolean) => ...} />
```

### Remove `disableClearable` from the autocomplete fields

The `disableClearable` prop and the `DisableClearable` type parameter are removed from `FinalFormAutocomplete`, `FinalFormAsyncAutocomplete`, `AutocompleteField` and `AsyncAutocompleteField`. The fields show their own clear button depending on `required`, `disabled` and `readOnly`. Find the usages:

```sh
grep -rnE "disableClearable|(FinalForm(Async)?Autocomplete|(Async)?AutocompleteField)<" src
```

Remove the `disableClearable` prop. Where you pass the type arguments explicitly, remove the third one, `DisableClearable`. The order changes from `<T, Multiple, DisableClearable, FreeSolo>` to `<T, Multiple, FreeSolo>`:

```diff
- <AutocompleteField<Option, true, false, true> name="tags" disableClearable ... />
+ <AutocompleteField<Option, true, true> name="tags" ... />
```

### Call `requiredValidator` of the RTE with the value only

`requiredValidator` from `@dextinity/admin-rte` only takes the value now. Passing it to `validate` keeps working. Find direct calls:

```sh
grep -rn "requiredValidator(" src
```

Pass only the value:

```diff
- const error = requiredValidator(value, allValues);
+ const error = requiredValidator(value);
```

### Type the events of `onOpen` and `onClose` as `SyntheticEvent`

`onOpen` and `onClose` of `AsyncOptionsProps`, which `useAsyncOptionsProps` and `useAsyncAutocompleteOptionsProps` return, receive a `SyntheticEvent` instead of a `ChangeEvent` now. Find your own implementations:

```sh
grep -rnE "AsyncOptionsProps|use(AsyncOptionsProps|AsyncAutocompleteOptionsProps)" src
```

Where your code implements or wraps these handlers, type the event as `SyntheticEvent`:

```diff
- const onOpen = (event: ChangeEvent) => { ... };
+ const onOpen = (event: SyntheticEvent) => { ... };
```

### Read the values directly in `valuesToInput` of `createEditPageNode`

`valuesToInput` of `createEditPageNode` is called with the form values directly instead of `{ values }`. The values contain the fields of the page tree node and of `additionalFormFields`. Find the usages:

```sh
grep -rn "valuesToInput" src
```

Remove the destructuring and type the parameter with your additional values:

```diff
  createEditPageNode({
      additionalFormFields: <UserGroupField />,
-     valuesToInput: ({ values }) => ({ userGroup: values.userGroup }),
+     valuesToInput: (values: { userGroup: string }) => ({ userGroup: values.userGroup }),
  });
```

### Convert `InfoTag` and `SitePreviewAction` of documents to function components

`InfoTag` and `SitePreviewAction` of a `DocumentInterface` must be function components now. `DocumentInterface` takes the type of the page tree node's additional fields as third type argument, which types the props of both. Find the documents that set them:

```sh
grep -rnE "InfoTag|SitePreviewAction" src
```

Convert class components to function components. Pass the type of your additional fields where the props use them:

```diff
- export const Page: DocumentInterface<Pick<GQLPage, "content" | "seo">, GQLPageInput> = {
+ export const Page: DocumentInterface<Pick<GQLPage, "content" | "seo">, GQLPageInput, { userGroup: GQLUserGroup }> = {
      // …
      InfoTag: ({ page }) => <Chip label={page.userGroup} />,
  };
```

Remove `DocumentInterface<any, any>` annotations that were only needed to combine document types with different input and output types in a `Record<string, DocumentInterface>`:

```sh
grep -rn "DocumentInterface<any, any>" src
```

```diff
- const documentTypes: Record<string, DocumentInterface<any, any>> = { Page, Link };
+ const documentTypes: Record<string, DocumentInterface> = { Page, Link };
```

### Remove the `state` annotations of `visibleOrderedBlocksForState`

`visibleOrderedBlocksForState` of `createCompositeBlock` receives the typed state of the composite block now. Find the usages:

```sh
grep -rn "visibleOrderedBlocksForState" src
```

Remove the type annotation of the `state` parameter. It is often wrong, for instance the block's data type instead of its state:

```diff
- visibleOrderedBlocksForState: (state: LayoutBlockData) => ...,
+ visibleOrderedBlocksForState: (state) => ...,
```

### Update `@dextinity/admin-babel-preset` to Babel 8

Skip this step if your project doesn't use `@dextinity/admin-babel-preset`:

```sh
git grep -n "@dextinity/admin-babel-preset" -- "*package.json" "*babel*"
```

The preset requires `@babel/core` v8 and is ESM-only now. Update `@babel/core` and your other Babel packages to v8 in each `package.json` that uses the preset (see the [Babel 8 migration guide](https://babeljs.io/docs/v8-migration)):

```sh
npm install --save-dev @babel/core@^8
```

Referencing the preset by name in a Babel config, for instance `"presets": ["@dextinity/admin-babel-preset"]` in `.babelrc.json`, keeps working. Where a config loads the preset with `require()`, use `import` instead:

```diff
- const dextinityAdminBabelPreset = require("@dextinity/admin-babel-preset");
+ import dextinityAdminBabelPreset from "@dextinity/admin-babel-preset";
```

The preset only uses the development JSX transform when `NODE_ENV` is `development` now. Before, it used it whenever `NODE_ENV` wasn't set. Set `NODE_ENV=development` in the scripts that should keep using it.

### Add `ActionLogDialogProvider` for the Brevo module

Skip this step if your project doesn't use `@dextinity/brevo-admin`.

The Brevo config, email campaign and target group forms open their action log in a dialog, which `ActionLogDialogProvider` renders. Add it once in `App.tsx`, inside the `ContentScopeProvider`:

```diff
+ import { ActionLogDialogProvider } from "@dextinity/cms-admin";

  <ContentScopeProvider>
-     {() => <Routes>{/* ... */}</Routes>}
+     {() => (
+         <ActionLogDialogProvider>
+             <Routes>{/* ... */}</Routes>
+         </ActionLogDialogProvider>
+     )}
  </ContentScopeProvider>
```

### Verify lint passes

```sh
cd admin
npm run lint
```

Repeat this step, fixing all lint errors, until the lint passes.

## Site

### Handle `null` in optional block fields

The generated block types (`dextinity generate-block-types`) type optional block fields as `T | null` instead of `?: T`, matching the API, which always returns `null` for an optional field without a value. Regenerate the block types and fix the type errors:

```diff title="src/blocks.generated.ts"
  export interface HeadlineBlockData {
-     eyebrow?: string;
+     eyebrow: string | null;
  }
```

Values of optional fields can't be passed to props that only accept `undefined` anymore. Convert them where needed, e.g., `eyebrow ?? undefined`.
Type checks don't catch these runtime pitfalls, so search for them as well:

- Strict comparisons with `undefined` (`eyebrow === undefined`) miss `null`. Use `!eyebrow` or `eyebrow === null` instead.
- Default values (`{ eyebrow = "" }` or `function f(eyebrow = "")`) don't apply to `null`. Use `eyebrow ?? ""` instead.

### Rename `middleware.ts` to `proxy.ts`

Skip this step if your project doesn't use `@dextinity/site-nextjs`.

`@dextinity/site-nextjs` no longer bundles `@dextinity/site-react`. As a consequence, a middleware running in the Edge runtime fails to build as soon as it imports from `@dextinity/site-nextjs`:

```
Attempted import error: 'useContext' is not exported from 'react'
```

Run the middleware in the Node.js runtime instead. Since Next.js 16, the middleware is called proxy and always runs in the Node.js runtime. Check whether the site still has a middleware:

```sh
ls src/middleware.ts middleware.ts
```

If it does, update the site to Next.js 16 if it isn't yet (see the [Next.js 16 upgrade guide](https://nextjs.org/docs/app/guides/upgrading/version-16)), then rename the middleware with the codemod:

```sh
npx @next/codemod@canary middleware-to-proxy .
```

The codemod renames `middleware.ts` to `proxy.ts` and the exported `middleware` function to `proxy`. Remove `runtime: "edge"` from the exported `config` if it's set, since the proxy doesn't support the Edge runtime.

Then verify that the site builds:

```sh
npm run build
```

### Copy `legacyPagesRouterSitePreviewApiHandler` into your project

`legacyPagesRouterSitePreviewApiHandler` is removed from `@dextinity/site-nextjs/server`. Check whether your site uses it:

```sh
grep -rn "legacyPagesRouterSitePreviewApiHandler" src
```

If it does, copy [the handler](https://github.com/vivid-planet/dextinity/blob/1302d4d1324b10a4e7e8db7e43e8c64782458db0/packages/site/site-nextjs/src/sitePreview/pagesRouter/legacyPagesRouterSitePreviewApiHandler.ts) into your site, next to the API route that uses it.
The handler imports `verifyJwt` and `SitePreviewJwtPayload` from a file that isn't exported by `@dextinity/site-nextjs`. Replace that import in your copy with their definitions:

```diff
-import { type SitePreviewJwtPayload, verifyJwt } from "../previewUtils";
+import type { PreviewData } from "@dextinity/site-react";
+import { errors, jwtVerify } from "jose";
+
+type SitePreviewJwtPayload = {
+    // eslint-disable-next-line @typescript-eslint/no-explicit-any
+    scope: Record<string, any>;
+    previewData?: PreviewData;
+    userId: string;
+    path: string;
+};
+
+async function verifyJwt<T>(jwt: string): Promise<T | null> {
+    if (!process.env.SITE_PREVIEW_SECRET) {
+        throw new Error("SITE_PREVIEW_SECRET environment variable is required.");
+    }
+    try {
+        const data = await jwtVerify<T>(jwt, new TextEncoder().encode(process.env.SITE_PREVIEW_SECRET));
+        return data.payload;
+    } catch (e) {
+        if (e instanceof errors.JOSEError) {
+            return null;
+        }
+        throw e;
+    }
+}
```

Add `jose` to the dependencies of your site if it isn't there yet.

Then import the handler from your copy:

```diff
-import { legacyPagesRouterSitePreviewApiHandler } from "@dextinity/site-nextjs/server";
+import { legacyPagesRouterSitePreviewApiHandler } from "@src/util/legacyPagesRouterSitePreviewApiHandler";
```

### Verify lint passes

```sh
cd site
npm run lint
```

Repeat this step, fixing all lint errors, until the lint passes.

## Mails

Skip this section if your project doesn't use `@dextinity/mail-react`.

### Await `renderMailHtml`

`@dextinity/mail-react` now uses MJML 5, which renders asynchronously. `renderMailHtml` from `@dextinity/mail-react/server` and `@dextinity/mail-react/client` returns a promise now. Find its calls in every package that uses it (usually the API and the site):

```sh
grep -rn "renderMailHtml(" src
```

Await each call, and make the enclosing function `async` where it isn't yet:

```diff
- const { html, mjmlWarnings } = renderMailHtml(<MyMail />);
+ const { html, mjmlWarnings } = await renderMailHtml(<MyMail />);
```

A missing `await` compiles in places that don't use the result's properties, so check every call, not only the ones TypeScript reports.

### Update `mjml`

If a package lists `mjml` in its own `package.json` (e.g., a Next.js site that renders mails on the server), update it to v5:

```sh
npm install mjml@^5.4.1
```

Then verify that the package still builds and lint passes.

### Add `id="body"` to mails without `MjmlMailRoot`

`renderMailHtml` no longer adds `id="body"` to the `<body>` of every mail. `MjmlMailRoot` sets it on its `MjmlBody` now. If a mail renders its own `MjmlBody` instead of using `MjmlMailRoot` and its CSS targets `#body`, set the id yourself:

```diff
- <MjmlBody>
+ <MjmlBody id="body">
```

### Test the mails in every supported mail client

MJML 5 changes the HTML it generates, so a mail can look different even though its code didn't change. See the [MJML 5 release notes](https://github.com/mjmlio/mjml/releases/tag/v5.0.0) for the full list. The changes most likely to affect your mails:

- The HTML and CSS are minified more aggressively. Tooling that parses or compares the generated HTML (snapshots, regular expressions) may need updating.
- `mj-body` generates the `<body>` tag now. Its `class` moves from the inner `<div>` to `<body>`, and its background color moves from `<body>` to the inner `<div>`, so CSS targeting either of them may stop applying.
- The `inner-padding` of `mj-hero` applies in every client now, not only in Outlook.
- Template syntax inside CSS or `style` attributes (e.g., `{{ color }}`) can make the CSS minification fail.

Client-specific workarounds are especially sensitive to these changes, because they often depend on the exact HTML structure. Send every mail of your project to each mail client you support (e.g., Outlook, Gmail, Apple Mail) and compare it with the version rendered by MJML 4.

## Agent features

### Get the `dev-pm` skill from `dev-process-manager`

The `dev-pm` skill is no longer shipped by `@dextinity/agent-features`. It now comes with `dev-process-manager` itself, so it stays in sync with the tool it documents.

Update `dev-process-manager` to at least `4.1.0` and reinstall the agent features:

```sh
npm install --save-dev dev-process-manager@^4.1.0
npx @dextinity/cli install-agent-features
```

`install-agent-features` discovers the skill in `node_modules/dev-process-manager/skills/` and symlinks it into `.agents/skills/` and `.claude/skills/` as before, so nothing else changes for agents.

If you don't update `dev-process-manager`, remove the stale copy so agents don't load an outdated version:

```sh
rm -rf .agents/skills/dev-pm .claude/skills/dev-pm
```

The other skills, the rules under `rules/coding-guidelines/` and the `agent-features.json` format are unchanged.

## Optional: Replace Draft.js with TipTap

Draft.js is no longer maintained. `@dextinity/admin-rte` and `createRichTextBlock` are based on it, so they are deprecated in v11 and will be removed in a future major version. They still work in v11. You can do this step in a separate change once the project runs on v11.

Find the usages in the API, the admin, the site and the mails:

```sh
git grep -nE "@dextinity/admin-rte|createRichTextBlock|draft-js|redraft"
```

Skip this section if there are none.

### Replace `createRichTextBlock`

Replace the block in the API. `migrateFromDraftJs` converts existing content when it is loaded from the database:

```diff title="api/src/common/blocks/rich-text.block.ts"
- import { createRichTextBlock } from "@dextinity/cms-api";
+ import { createTipTapRichTextBlock } from "@dextinity/cms-api";

- export const RichTextBlock = createRichTextBlock({ link: LinkBlock });
+ export const RichTextBlock = createTipTapRichTextBlock({ link: LinkBlock, migrateFromDraftJs: true });
```

Replace it in the admin as well:

```diff title="admin/src/common/blocks/RichTextBlock.tsx"
- import { createRichTextBlock } from "@dextinity/cms-admin";
+ import { createTipTapRichTextBlock } from "@dextinity/cms-admin";

- export const RichTextBlock = createRichTextBlock({ link: LinkBlock });
+ export const RichTextBlock = createTipTapRichTextBlock({ link: LinkBlock });
```

Then do the following for each block:

1. If the old block sets `rte` options, translate them with the [feature comparison](../2-core-concepts/2-blocks/tiptap-rich-text-block.mdx#feature-comparison). The options of the API and the admin must match, otherwise the API rejects content the editor produces.
2. If the old block has custom block types or inline styles, [map them](../2-core-concepts/2-blocks/tiptap-rich-text-block.mdx#mapping-custom-draftjs-styles) in `migrateFromDraftJs`. The migration loses the styles that aren't mapped.
3. Regenerate the block types.
4. In the site, replace `redraft` with `renderTipTapRichText` and `hasRichTextBlockContent` with `hasTipTapRichTextContent`, see the [site setup](../2-core-concepts/2-blocks/tiptap-rich-text-block.mdx#site).
5. In mails, replace `createRichTextBlock` from `@dextinity/mail-react` with `createTipTapRichTextBlock`.

Test the migration with a copy of the production content. In production, content that is invalid for the new block falls back to plain text, or to an empty document if that is invalid too.

### Replace the fields of `@dextinity/admin-rte`

Find the fields:

```sh
grep -rnE "createRteField|createFinalFormRte|makeRteApi" admin/src
```

The next step depends on the format each field stores. Check the `format` function in its `rteApiOptions` (or in the options of `makeRteApi`):

| `format`                                    | Stored format | Next step                                                                                 |
| ------------------------------------------- | ------------- | ----------------------------------------------------------------------------------------- |
| not set, or returns `convertToRaw(…)`       | Draft.js JSON | [Replace fields that store Draft.js JSON](#replace-fields-that-store-draftjs-json)        |
| returns HTML, e.g. `stateToHTML(…)`         | HTML          | [Replace fields that store HTML or Markdown](#replace-fields-that-store-html-or-markdown) |
| returns Markdown, e.g. `stateToMarkdown(…)` | Markdown      | [Replace fields that store HTML or Markdown](#replace-fields-that-store-html-or-markdown) |

### Replace fields that store Draft.js JSON

Replace the field with `TipTapRichTextEditorField`, which stores TipTap JSON. These options match the defaults of `createRteField`:

```diff title="admin/src/products/ManufacturerForm.tsx"
- import { createRteField } from "@dextinity/admin-rte";
+ import { TipTapRichTextEditorField, type TipTapRichTextEditorOptions } from "@dextinity/admin";
+ import { TextField } from "@mui/material";

- const { RteField } = createRteField();
+ const descriptionOptions: TipTapRichTextEditorOptions = {
+     strike: false,
+     textBlocks: [
+         { name: "paragraph", tag: "p", label: <FormattedMessage id="richText.paragraph" defaultMessage="Paragraph" /> },
+         { name: "heading-1", tag: "h1", label: <FormattedMessage id="richText.heading1" defaultMessage="Heading 1" /> },
+         { name: "heading-2", tag: "h2", label: <FormattedMessage id="richText.heading2" defaultMessage="Heading 2" /> },
+         { name: "heading-3", tag: "h3", label: <FormattedMessage id="richText.heading3" defaultMessage="Heading 3" /> },
+     ],
+     listLevelMax: 5,
+     link: {
+         createInitialData: () => ({ url: "" }),
+         Form: ({ data, onChange }) => (
+             <TextField label="URL" value={data.url} onChange={(event) => onChange({ url: event.target.value })} />
+         ),
+     },
+ };

- <RteField name="description" label="Description" />
+ <TipTapRichTextEditorField name="description" label="Description" options={descriptionOptions} />
```

If the old field sets `rteOptions`, adapt the options:

- Translate `supports`, `blocktypeMap`, `customInlineStyles`, `standardBlockType` and `maxBlocks` with the [feature comparison](../2-core-concepts/2-blocks/tiptap-rich-text-block.mdx#feature-comparison). Set `underline`, `nonBreakingSpace` and `softHyphen` to `true` if the old field supports them.
- Increase `listLevelMax` by one. The old option counts how often a list item can be indented, the new one counts the list levels.
- Set `contentTranslation` to `true` if the project uses the [content translation](../3-features-modules/14-content-translation/index.md) and the old field doesn't set `disableContentTranslation`.

In the API, store the content in a JSON property and validate it with the same options:

```diff title="api/src/products/entities/manufacturer.entity.ts"
- @Property({ type: "text", nullable: true })
- @Field({ nullable: true })
- description?: string = undefined;
+ @Property({ type: "json", nullable: true })
+ @Field(() => GraphQLJSONObject, { nullable: true })
+ description?: TipTapRichTextContent = undefined;
```

```diff title="api/src/products/dto/manufacturer.input.ts"
+ class UrlLinkData {
+     @IsUrl()
+     url: string;
+ }

  @InputType()
  export class ManufacturerInput {
      @IsNullable()
-     @IsString()
-     @Field({ nullable: true, defaultValue: null })
-     description?: string;
+     @IsTipTapRichText({
+         strike: false,
+         textBlocks: [
+             { name: "paragraph", tag: "p" },
+             { name: "heading-1", tag: "h1" },
+             { name: "heading-2", tag: "h2" },
+             { name: "heading-3", tag: "h3" },
+         ],
+         listLevelMax: 5,
+         link: UrlLinkData,
+     })
+     @Field(() => GraphQLJSONObject, { nullable: true, defaultValue: null })
+     description?: TipTapRichTextContent;
  }
```

`IsTipTapRichText` and `TipTapRichTextContent` come from `@dextinity/cms-api`, `GraphQLJSONObject` from `graphql-scalars`. Remove the property from the string filter and the search of the entity, since they don't work on JSON.

Convert the stored content in a database migration with `createDraftJsToTipTapRichTextConverter`. Follow [Migrating existing Draft.js content](../2-core-concepts/2-blocks/tiptap-rich-text-block.mdx#migrating-existing-draftjs-content), which contains a complete migration.

In the site, replace `redraft` with [`renderTipTapRichText`](../2-core-concepts/2-blocks/tiptap-rich-text-block.mdx#site). Map the `link` mark, whose `attrs.data` holds the link's data, for instance `{ url }`.

### Replace fields that store HTML or Markdown

`TipTapRichTextEditorField` can't store HTML or Markdown. Create an editor with TipTap's own extensions instead, see [Building your own editor](../2-core-concepts/2-blocks/tiptap-rich-text-block.mdx#building-your-own-editor). The Demo contains [a complete field with a toolbar and a link dialog](https://github.com/vivid-planet/dextinity/tree/v11.0.0/demo/admin/src/common/tipTapRichText) that you can copy. It has no content translation.

Enable only the extensions the old field supports. TipTap drops the formatting it has no extension for when it loads the content.

The API and the database need no change, but TipTap writes the content differently when it is saved the next time:

- **HTML:** strikethrough becomes `<s>` instead of `<del>`, the text of list items is wrapped in `<p>`, and links get `target="_blank"` and `rel` attributes. Check that the site's styles and its HTML sanitizer handle this. Superscript and subscript need `@tiptap/extension-superscript` and `@tiptap/extension-subscript`.
- **Markdown:** a line break within a paragraph is loaded as a space, inline HTML is dropped, and underlined text that Draft.js stored as `++text++` shows the plus signs.

### Replace `RteReadOnly`

Use `TipTapRichTextEditor` with `readOnly` for content that is stored as TipTap JSON:

```diff
- <RteReadOnly content={manufacturer.description} />
+ <TipTapRichTextEditor value={manufacturer.description} options={descriptionOptions} readOnly />
```

`value` must not be `null`, so render the editor only if there is content. There is no replacement for `plainTextOnly`. Collect the `text` of the content's nodes yourself where you need plain text.

### Check features without a replacement

Decide how to handle these features of `@dextinity/admin-rte` if the project uses them:

- `blockquote`: there is no such text block, and existing quotes become paragraphs. For a block or a field that stores TipTap JSON, map them to a [text block](../2-core-concepts/2-blocks/tiptap-rich-text-block.mdx#text-blocks) of your own with `textBlockMap`.
- Custom toolbar buttons and entities other than `LINK`: build them with the `extensions` and `toolbarItems` options. The conversion of existing content keeps only the text of these entities.
- `draftJsProps.placeholder`: the editor shows no text while it is empty. The `placeholders` option is a different feature.
- `ref.focus()`: the editor can't be focused from outside.

### Remove the Draft.js dependencies

Remove the packages that are no longer used from the admin and the site, for instance:

```sh
npm uninstall draft-js @types/draft-js draft-js-export-html draft-js-import-html redraft
```

Keep `@dextinity/admin-rte` in the admin if it uses `@dextinity/cms-admin`, which requires it as a peer dependency in v11.

Then verify that lint passes in every package you changed.
