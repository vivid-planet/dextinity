# @comet/cms-api

## 11.0.0-beta.1

### Major Changes

- 7a51249: Require `@nestjs/mcp` v1 as a peer dependency

    ```sh
    npm install @nestjs/mcp@^1.0.0
    ```

- 6f3d0e6: Detect the file type of SVG files in `createFileUploadInputFromUrl`

    `file-type` can't detect text-based formats such as SVG, which resulted in files named `<name>.undefined` without a MIME type. The file type is now taken from the extension in the URL when `file-type` can't detect it.

    **Breaking:** If neither works, `createFileUploadInputFromUrl` throws an error instead of returning a file without a type.

### Minor Changes

- 1b00ebf: Deprecate `@dextinity/admin-rte` and `createRichTextBlock`

    They are based on Draft.js, which is no longer maintained, and will be removed in a future major version. Use `TipTapRichTextEditor` and `TipTapRichTextEditorField` from `@dextinity/admin` instead of `@dextinity/admin-rte`, and `createTipTapRichTextBlock` instead of `createRichTextBlock`.

- d530b32: Add `createDraftJsToTipTapRichTextConverter` to convert Draft.js content stored outside of blocks

    Use it in a database migration to replace a field of `@dextinity/admin-rte` with `TipTapRichTextEditorField`. It takes the options of the field's `IsTipTapRichText` and throws if the converted content isn't valid for them:

    ```ts
    const convert = createDraftJsToTipTapRichTextConverter({ link: UrlLinkData });
    const description = await convert(manufacturer.description);
    ```

- fe2eb9b: Add `IsTipTapRichText` to validate TipTap rich text outside of blocks

    Use it in the input of content stored by `TipTapRichTextEditorField` in the Admin, e.g. a JSON property of an entity. It takes the same options as `createTipTapRichTextBlock`, except that `link` is a class that validates a link's data and that non-breaking spaces and soft hyphens are rejected unless `nonBreakingSpace` and `softHyphen` enable them, like in the Admin's editor. Custom nodes added by the Admin's `extensions` need the same `extensions` here. Their attributes' `validate` checks the values the nodes store. Type the property with `TipTapRichTextContent`:

    ```ts
    class UrlLinkData {
        @IsUrl()
        url: string;
    }

    @InputType()
    export class ManufacturerInput {
        @IsNullable()
        @IsTipTapRichText({ link: UrlLinkData })
        @Field(() => GraphQLJSONObject, { nullable: true, defaultValue: null })
        description?: TipTapRichTextContent;
    }
    ```

### Patch Changes

- 89b0de0: Leave relations with `hidden: true` out of the action log snapshot

    Until now, `hidden: true` only kept the entity's own fields out of the snapshot, but the ID of a hidden many-to-one or owning one-to-one relation was still stored and readable by every user who may read the entity's action log.

- d33d1ef: Fix the `get_block_schema` tool of `AiModeMcpModule` telling the agent to leave out nullable fields without a value

    Block inputs must contain these fields, so the agent's input was rejected. The tool now tells the agent to set them to `null`.

- a6bf638: Require the `aiMode` instead of the `pageTree` permission for the block tools of `AiModeMcpModule`

    Users without access to the page tree may still edit blocks, for instance, in news.

- c679c8b: Prevent moving DAM files and folders into a folder of another scope

    The `updateDamFile`, `createDamFolder` and `updateDamFolder` mutations now fail if the target folder's scope doesn't match the scope of the file or folder.

- 6d6f0dd: Treat `null` and `undefined` content scope dimensions as the same value in every scope comparison

    The permission check already did this. Other comparisons, for example in the DAM, the page tree, and the content scope select, considered `{ domain: "main", language: null }` and `{ domain: "main", language: undefined }` different scopes. A missing dimension still differs from a `null` one.

## 11.0.0-beta.0

### Major Changes

- 42da062: Publish the API packages as ES modules

    Applications need to be converted to ESM as well: a CommonJS application would load dependencies that ship separate CommonJS and ESM builds twice, for instance two copies of the `graphql-scalars` types, which breaks the GraphQL schema. See the [migration guide](https://cms-docs.dextinity.com/docs/migration-guide/migration-from-v10-to-v11) for the required steps.

- 84563a0: Expose only the package root through an `exports` map

    Deep imports such as `@dextinity/cms-api/lib/...` no longer resolve. Import from the package root instead.

- 06c5845: Add `AiModeMcpModule`, the MCP server of the admin's AI Mode

    The module serves an MCP server at `/mcp` for the AI Hub chat in the admin. Its tools let the agent read and change the page tree and read the DAM files and the block schemas, as the user the request was authenticated as: each tool checks its permission and scope as the corresponding resolver does, and the route requires the `aiMode` permission. A project without DAM or page tree leaves out `dam` or `pageTree`, and a DAM without scope leaves out `dam.scopeSchema`. A project adds tools of its own, e.g. for its documents, with `tools`, and passes the modules of the services they inject with `imports`. It can use `McpSignedInUserGuard`, `McpRefusalReasonFilter`, `McpNotFoundFilter` and `validateMcpInput` for them.

    `@nestjs/mcp`, `@modelcontextprotocol/server` and `zod` are now peer dependencies. Add them to your API's dependencies if they aren't there yet. `@nestjs/mcp` must be the same copy as your project's, so that its `@Tool` decorator registers your tools.

    **Example**

    ```ts
    AiModeMcpModule.forRoot({
        adminUrl: config.adminUrl,
        dam: { File: DamFile, scopeSchema: z.strictObject({ domain: z.string() }) },
        pageTree: {
            PageTreeNode,
            PageTreeNodeCreateInput,
            PageTreeNodeUpdateInput,
            scopeSchema: z.strictObject({ domain: z.string(), language: z.string() }),
            categorySchema: z.enum(PageTreeNodeCategory),
            defaultCategory: PageTreeNodeCategory.mainNavigation,
            documentTypes: ["Page", "Link"],
            additionalFields: { userGroup: z.enum(UserGroup).default(UserGroup.all).describe("The users the node is shown to") },
        },
        imports: [PagesModule],
        tools: [PageTools],
    }),
    ```

- b07606f: Read the EXIF data of uploaded images with `exifreader` instead of `exifr`

    `exifr` is no longer maintained and leaves a file handle open when it fails, which crashes the API on Node 26. `image.exif` of new uploads contains the human-readable description of each tag, for instance `"DateTimeOriginal": "2026:05:01 10:20:30"` instead of an ISO date and `"ExposureTime": "1/250"` instead of `0.004`. Images uploaded before keep their EXIF data in the previous format. See the [migration guide](https://cms-docs.dextinity.com/docs/migration-guide/migration-from-v10-to-v11) for the required steps.

- 69ea50f: Require `@opentelemetry/api` as a peer dependency

    `@dextinity/cms-api` now uses the same copy of `@opentelemetry/api` as your API's OpenTelemetry SDK. Previously, it could resolve its own copy, and if that copy was a newer minor version than the one the SDK registered, the API ignored the registered tracer and the spans of `@dextinity/cms-api` were dropped.

    Add `@opentelemetry/api` to your API's dependencies if it isn't there yet.

- 7ad19a5: Remove `PAGE_TREE_REPOSITORY` and the repository fields of the page tree services

    The page tree now uses the `EntityManager` instead of entity repositories.
    This removes the `PAGE_TREE_REPOSITORY` injection token and the public `pageTreeRepository` and `attachedDocumentsRepository` fields of `PageTreeService`, `PageTreeReadApiService` and `AttachedDocumentLoaderService`.
    Use the `EntityManager` instead:

    ```ts
    // Before
    @Inject(PAGE_TREE_REPOSITORY) private readonly pageTreeRepository: EntityRepository<PageTreeNodeInterface>

    const node = await this.pageTreeRepository.findOne({ id });

    // After
    private readonly entityManager: EntityManager

    const node = await this.entityManager.findOne(PageTreeNode, { id });
    ```

- 29c8b07: Return `validationErrors` from the `ExceptionFilter` as a list of paths and messages

    For a `DextinityValidationException`, `validationErrors` is now the list of `formatValidationErrors()` instead of the tree of class-validator errors, so that an API client, for instance an AI agent, can fix the input of a failed mutation:

    ```json
    "validationErrors": [{ "path": "content.blocks[3].props.height", "message": "height must be an integer number" }]
    ```

    The deprecated `ExceptionInterceptor` still returns the tree of class-validator errors.

- 32c98b1: Only find entities in `myFullTextSearch` in the content scopes the user has the required permission for

    Before, a user who had the `pageTree` permission only for one domain also found the pages of other domains. The `scope` argument only filters the results. Entities without a scope, such as products, are found in every scope when the user has their permission in any scope.

- 32c98b1: Return the type of each result and the number of results per type in `myFullTextSearch`, with results whose name matches first

    `myFullTextSearch` returns `FullTextSearchResults` instead of `PaginatedEntityInfo`, and its results are of type `FullTextSearchResult` instead of `EntityInfo`, so fragments on `EntityInfo` must be changed. `limit` is at most 50. See the [full-text search documentation](https://cms-docs.dextinity.com/docs/features-modules/full-text-search).

- 6fe5867: Upgrade MikroORM to v7

    See the [migration guide](https://cms-docs.dextinity.com/docs/migration-guide/migration-from-v10-to-v11) for the required steps, and the [MikroORM v6 to v7 upgrade guide](https://mikro-orm.io/docs/upgrading-v6-to-v7) for the complete list of upstream changes.

    Add `resolveEntityClass` to look an entity class up by its name, replacing the name-based references v7 removed. Use it where importing the class isn't possible, for instance when it would close an import cycle or when the entity is created at runtime by a factory such as `createFileEntity()`.

    **Example**

    ```ts
    import { resolveEntityClass } from "@dextinity/cms-api";

    const news = await entityManager.findOneOrFail(resolveEntityClass<News>("News"), id);
    ```

- 1957596: Upgrade NestJS to v12

    See the [migration guide](https://cms-docs.dextinity.com/docs/migration-guide/migration-from-v10-to-v11) for the required steps, and the [NestJS migration guide](https://docs.nestjs.com/migration-guide) for the complete list of upstream changes.

    `nest-commander` pins `@golevelup/nestjs-discovery` at a version that still asks for NestJS v11 as a peer. npm and yarn install it as a nested copy and need nothing; pnpm with `strictPeerDependencies` needs the override the migration guide gives.

    `@nestjs/core` exposes its subpaths through an `exports` map that maps `@nestjs/core/<name>` to `<name>.js`. `@nestjs/core/repl` is a directory, so that specifier no longer resolves — import `repl` from `@nestjs/core` instead:

    ```diff
    - import { NestFactory } from "@nestjs/core";
    - import { repl } from "@nestjs/core/repl";
    + import { NestFactory, repl } from "@nestjs/core";
    ```

- 2035487: Use `null` for optional block fields

    An optional block field, i.e., a field with `@BlockField({ nullable: true })`, is always present and `null` when it has no value, never `undefined`.
    The properties of the library blocks are typed as `T | null`, and `generate-block-types` generates `T | null` instead of `?: T` for these fields:

    ```diff
      export interface AnchorBlockData {
    -     name?: string;
    +     name: string | null;
      }
    ```

    Block inputs must contain optional fields: `null` is accepted, a missing field fails validation.
    Validate custom optional fields with `@IsNullable()` instead of `@IsOptional()` or `@IsUndefinable()`, and pass the type to `@BlockField` explicitly, e.g. `@BlockField({ type: "string", nullable: true })`. TypeScript emits `Object` as the design type of a union with `null`, so it can't be inferred.

    Existing block data is migrated once by a core block migration, counted in `$$coreVersion` next to `$$version` and `$$vendorVersion`: missing optional fields are set to `null`. The `migrateBlocks` command persists the migrated data.
    Adding an optional field to an existing block later on requires a block migration that sets the field to `null`.
    `BlockDataMigrationVersion` takes an options object, `{ version, vendorVersion, coreVersion }`, instead of positional version numbers.

    In the Admin, use `null` instead of `undefined` as the default value of optional fields. `BlocksFinalForm` submits a cleared field as `null`.
    See the migration guide for details.

- 7ec935e: Generate `block-meta.json` from the used blocks and remove the block registry

    Blocks were registered as a side effect of `createBlock`. Therefore, blocks that a library creates on import (e.g., the deprecated `SpaceBlock`) ended up in the application's `block-meta.json` even when the application didn't use them. Besides generating types for unused blocks, this caused broken types when an application defined a block with the same name (e.g., its own `Space` block).

    `block-meta.json` now only contains the blocks the application actually uses: all root blocks and, recursively, the blocks they reference. Root blocks are discovered from the entities, so make sure every entity holding block data is annotated with `@RootBlockEntity()` and every column containing block data with `@RootBlock(ExampleBlock)`. Blocks of an entity missing these annotations are no longer written to `block-meta.json`.

    Nothing reads the registry anymore, so `registerBlock()` and `getRegisteredBlocks()` are removed. `getBlocksMeta()` requires the blocks to generate the meta for and returns their meta together with the meta of all blocks they reference:

    ```ts
    const metaJson = getBlocksMeta([PageContentBlock, SeoBlock]);
    ```

- 3f96aa9: Fail when two different blocks have the same name

    Blocks with the same name ended up as two interfaces of the same name in `blocks.generated.ts`, and the block clipboard mixed them up. This went unnoticed, for instance when a block factory was called twice without a name.

    `getBlocksMeta()` now throws when two different blocks it reaches have the same name. The API generates the block meta on start when it can write `block-meta.json`, so it fails to start locally in this case. Pass a different name to one of the blocks:

    ```ts
    export const MailRichTextBlock = createRichTextBlock({ link: MailLinkBlock }, "MailRichText");
    ```

- 8dd37db: Remove the `BuildsModule` and the other features for static site generation

    Projects no longer generate their sites statically, so builds of the site aren't needed anymore.

    The following exports are removed:

    - API: `BuildsModule`, `BuildsResolver`, `BuildsService`, `AutoBuildStatus`, `ChangesSinceLastBuild`, `SkipBuild`, `SKIP_BUILD_METADATA_KEY`, `BUILDS_CONFIG` and `BUILDS_MODULE_OPTIONS`
    - Admin: `BuildEntry`, `PublisherPage` and `LatestBuildsDashboardWidget`
    - Icons: `SsgRunning` and `SsgStandby`

    The `check-changes` console command and the `builds` permission are removed as well.
    A migration drops the `ChangesSinceLastBuild` table.

    **Migrating**

    Remove the usages of the exports above, the `check-changes` CronJob and the builder CronJobs from your deployment.
    Remove the `builds` permission from your permission assignments.

    The cron jobs and jobs now check the content scope of a CronJob against the `cronJobs` permission instead of the `builds` permission.
    Users that should see the CronJobs of a content scope need the `cronJobs` permission for it.

- 088fddf: Remove the `@CrudGenerator` and `@CrudSingleGenerator` decorators

    The API Generator, which read them, has been removed. Remove the decorators from your entities.

    See the [migration guide](https://cms-docs.dextinity.com/docs/migration-guide/migration-from-v10-to-v11) for the required steps.

- bca815e: Remove deprecated `SpaceBlock`

    The block has been deprecated since v6.8.0: it offered a single free-form pixel height, which doesn't fit projects that define spacing through a design system.
    Use `createSpaceBlock` instead, which builds a block with a project-specific set of spacing options.

    **Example**

    API

    ```ts
    // Before
    import { SpaceBlock } from "@dextinity/cms-api";

    // After
    import { createSpaceBlock } from "@dextinity/cms-api";

    export enum Spacing {
        d100 = "d100",
        d200 = "d200",
    }

    export const SpaceBlock = createSpaceBlock({ spacing: Spacing });
    ```

    Admin

    ```tsx
    // Before
    import { SpaceBlock } from "@dextinity/cms-admin";

    // After
    import { createSpaceBlock } from "@dextinity/cms-admin";

    const options = [
        { value: "d100", label: "Dynamic 100" },
        { value: "d200", label: "Dynamic 200" },
    ];

    export const SpaceBlock = createSpaceBlock<SpaceBlockData["spacing"]>({ defaultValue: options[0].value, options });
    ```

    **Migrating existing data**

    The stored `height` has no equivalent in the factory block, so map it to the closest spacing option in a block migration:

    ```ts
    // migrations/1-height-to-spacing.migration.ts
    import { BlockMigration, type BlockMigrationInterface } from "@dextinity/cms-api";

    const heights: Record<Spacing, number> = { [Spacing.d100]: 50, [Spacing.d200]: 100 };

    export class HeightToSpacingMigration
        extends BlockMigration<(from: { height: number }) => { spacing: Spacing }>
        implements BlockMigrationInterface
    {
        public readonly toVersion = 1;

        protected migrate({ height }: { height: number }) {
            const [spacing] = Object.entries(heights).sort(([, a], [, b]) => Math.abs(a - height) - Math.abs(b - height))[0];

            return { spacing: spacing as Spacing };
        }
    }
    ```

    ```ts
    export const SpaceBlock = createSpaceBlock(
        { spacing: Spacing },
        { name: "Space", migrate: { version: 1, migrations: typeSafeBlockMigrationPipe([HeightToSpacingMigration]) } },
    );
    ```

- 103dc87: Replace `@CrudField` with `@Searchable`

    Only the `search` option of `@CrudField` was still read, by `searchToMikroOrmQuery` and `gqlArgsToMikroOrmQuery`. All other options were only read by the removed API Generator. String, text and UUID fields, including those of many-to-one relations, are searched unless they're marked as not searchable:

    ```diff
    - @CrudField({ search: false })
    + @Searchable(false)
      internalNote: string;
    ```

    Remove `@CrudField` where it doesn't set `search: false`.

    `CrudFieldOptions` is removed. `getCrudSearchFieldsFromMetadata` is renamed to `getSearchFieldsFromMetadata`. `hasCrudFieldFeature(entityClass, propName, "search")` is replaced with `isSearchable(entityClass, propName)`.

    See the [migration guide](https://cms-docs.dextinity.com/docs/migration-guide/migration-from-v10-to-v11) for the required steps.

- 207addf: Require `graphql-scalars` v2 as a peer dependency

    Projects often depend on `graphql-scalars` themselves. As a peer dependency, `cms-api` and `brevo-api` use the project's copy. Before, a project on a different major got a second copy, and the GraphQL schema couldn't be built because both copies define a scalar named `JSONObject`.

    See the [migration guide](https://cms-docs.dextinity.com/docs/migration-guide/migration-from-v10-to-v11) for the required steps.

- 7c4f8db: Require Node 24.15 or newer

    Update the Node version of your project to 24.15 or newer, for example in `.nvmrc`, Dockerfiles and the CI configuration.

- 9b2f96d: Include the link block of rich text blocks in the block meta

    The block meta didn't contain the link block used for links in rich text content, so consumers of `block-meta.json` had no way to tell which block the link data inside the rich text content belongs to.

    Rich text blocks created with `createRichTextBlock` now use the new `RichTextBlock` field kind (instead of `Json`) for their `draftContent` field, which contains the link block:

    ```json
    {
        "name": "draftContent",
        "kind": "RichTextBlock",
        "nullable": false,
        "linkBlock": "Link"
    }
    ```

    Rich text blocks created with `createTipTapRichTextBlock` contain the link block in their existing `TipTapRichTextBlock` field, next to the child blocks. It is omitted when links are disabled:

    ```json
    {
        "name": "tipTapContent",
        "kind": "TipTapRichTextBlock",
        "nullable": false,
        "childBlocks": {},
        "linkBlock": "Link"
    }
    ```

    The field kind of the `draftContent` field changes from `Json` to `RichTextBlock`, which affects projects that read `block-meta.json` themselves. See the migration guide for instructions on how to upgrade your project.

- 2035487: Type `RedirectsLinkBlock` with the `internal` and `external` targets only

    Before, the type allowed any custom target, so the block data of the `internal` and `external` targets wasn't type-checked. Pass your custom targets as a type parameter, e.g. `RedirectsLinkBlock<{ news: typeof NewsLinkBlock }>`.

### Minor Changes

- d147db7: Add an action log that records a snapshot of an entity on every change

    Decorate an entity with `@ActionLogs()` and register `ActionLogsModule.forRoot()` once. Every create, update and delete then stores a snapshot of the entity together with the action and the user who made the change. The entity doesn't need to extend `BaseEntity`. The snapshot contains the entity's own fields, and the ID of each entity it references through a many-to-one or owning one-to-one relation.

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

- b9dc7cc: Add optional `findUsersByIds` to `UserPermissionsUserServiceInterface`

    Implement it in the `UserService` you pass to `UserPermissionsModule` to look up several users with one call, for instance one request to the identity provider. Dextinity uses it where it resolves many users in one request, such as the users of the action log entries. Without it, Dextinity calls `findUser` once per user ID.

    The returned users don't need to be in the order of the passed IDs, and missing users can be left out or returned as `null`.

    **Example**

    ```ts
    @Injectable()
    export class UserService implements UserPermissionsUserServiceInterface {
        async findUsersByIds(ids: string[]): Promise<User[]> {
            return this.identityProvider.getUsers({ ids });
        }
        // ...
    }
    ```

- ab98f43: Add `AiHubProxyModule` and the `aiMode` permission

    The module serves a proxy at `/ai-hub` for the chat web component of the Dextinity AI Hub. The chat sends its requests to the API instead of the AI Hub API, so the secret key of the widget stays on the server, and the conversations belong to the user the request was authenticated as: the proxy sets that user's ID wherever the AI Hub reads one. Only the requests the chat makes are forwarded. Users need the new `aiMode` permission.

    **Example**

    ```ts
    AiHubProxyModule.register({
        apiUrl: config.aiHub.apiUrl,
        apiKey: config.aiHub.apiKey,
    }),
    ```

    **Body size**

    The chat sends the whole conversation with every message, so a long chat outgrows the JSON body limit of most apps. Raise the limit for the proxy in `main.ts`, before the app's own JSON parser, which skips a body that is already parsed. The AI Hub accepts 10 MB:

    ```ts
    app.use("/api/ai-hub", json({ limit: "10mb" }));
    app.use(json({ limit: "1mb" }));
    ```

    The proxy pipes the file uploads and speech recordings of the chat through unread, so no middleware may read a `multipart/form-data` body below `/api/ai-hub`.

- be800c9: Export `CombinedPermission`
- 84563a0: Export the `SearchField` type

    It's the return type of the already exported `getSearchFieldsFromMetadata`.

- a8cd689: Show retried and killed attempts of jobs in the CronJobs module

    The status cell of the jobs grid now shows, below the status, how many attempts a retried job had, why attempts ended abnormally (e.g. "OOMKilled (exit 137)") and why the job failed (e.g. "Deadline exceeded").

    For this, `KubernetesJob` has new fields `attempts` (the Job's Pods with `podName`, `startedAt`, `finishedAt`, `terminationReason` and `exitCode`), `failureReason` and `failureMessage` (from the Job's `Failed` condition, e.g. `BackoffLimitExceeded` or `DeadlineExceeded`).
    `kubernetesJobs` loads the Pods of all Jobs of the CronJob with a single request.

    The logs returned by `kubernetesJobLogs` are now sorted by attempt, and each attempt's log is wrapped in a header and footer line stating the Pod, when it started and why it ended (e.g. `OOMKilled, exit code 137`).
    If the Job failed, the reason of the `Failed` condition is appended.

    A Job is no longer reported as `failed` while it waits for a retry.
    After a failed attempt, Kubernetes waits for a backoff delay before it retries the Job, and no Pod is active in the meantime.
    The Job was reported as `failed` during this delay, so a CronJob or build could be started a second time while the retry was pending.
    The Job is now `pending` until it has the `Failed` condition.

- d65999b: Allow marking a video as decorative in `DamVideoBlock`, `YouTubeVideoBlock` and `VimeoVideoBlock`

    Editors can mark a video without controls as decorative, for instance a background video. The site then hides the video from assistive technology with `aria-hidden="true"`. The play/pause button stays accessible.

    The option is only available while "Show controls" is off, because `aria-hidden` would hide the controls from screen reader users. Showing the controls unmarks the video, and the site ignores the option for a video with controls.

    A block created with `createDamVideoBlock` has the option when `controls` is enabled.

- 48525b1: Export `BlockWarningsServiceInterface`, `CreateWarningsServiceInterface` and `WarningData`

    Projects implement these interfaces for the services that create block and entity warnings, so they need to import them.

- cb27af1: Return the highlighted search terms in the name (`nameHighlights`) and a `snippet` of the matching content for each result of `myFullTextSearch`

    The snippets are built with the `onCreate`/`onUpdate` callbacks of the full-text property, so these callbacks must not have side effects.

- f0b0c7f: Add a `types` filter to `myFullTextSearch` and the `myFullTextSearchTypes` query, which returns all types the current user may search
- ef7f256: Support MCP tool calls of `@nestjs/mcp` in `DextinityAuthGuard` and `UserPermissionsGuard`

    `@nestjs/mcp` runs the app's global guards around every MCP tool call, so MCP tools can declare their permissions with `@RequiredPermission()`, `@AffectedEntity()` and `@AffectedScope()` like GraphQL resolvers:

    ```ts
    @Injectable()
    export class PageTools {
        @Tool({ name: "get_page", description: "…", inputSchema: z.object({ id: z.uuid() }) })
        @RequiredPermission("pageTree")
        @AffectedEntity(Page, { idArg: "id" })
        async getPage({ id }: { id: string }, @GetCurrentUser() user: CurrentUser) {
            // …
        }
    }
    ```

    Before, the guards read the tool input instead of the HTTP request and denied every call. They now authenticate the user from the HTTP request of the call and read the scope arguments from the tool input. `CdnGuard`, `@GetCurrentUser()`, `@RequestContext()` and `getRequestFromExecutionContext()` support MCP calls as well. MCP calls over stdio have no HTTP request and are denied unless the tool disables the Dextinity guards. In such a tool, `@GetCurrentUser()` returns `undefined`, `@RequestContext()` returns the defaults and `CdnGuard` denies the call. `getRequestFromExecutionContext()` returns `undefined` for them, so its return type now includes `undefined`.

- 1b7a04d: Find DAM files in the full text search

    The search finds DAM files by their file name, title and alt text. A migration adds the `fullText` column to `DamFile` and fills it for the existing files.

    `@EntityInfo` with `sql` now also accepts `fullText`, the name of the `tsvector` column to search.

- c8c3926: Add `PageTreeService#getSlugAvailability` and export the page tree config

    `getSlugAvailability` answers whether a slug is available, taken or reserved under a parent node, as the `pageTreeNodeSlugAvailable` query does, so code outside the GraphQL resolver, for instance an MCP tool, can check a slug the same way. Its result is the newly exported `PageTreeSlugAvailability` enum.

    The config of the `PageTreeModule` can be injected with the exported `PAGE_TREE_CONFIG` token and typed with `PageTreeConfig`, for instance to check `allowPageDelete` before deleting a page tree node.

- 0c6f6fa: Keep manually assigned content scopes that are also granted by a rule

    A content scope that was both manually assigned and granted by a rule could not be removed in the assigned-scopes grid and was silently dropped when another scope was added or removed. The admin derived the manual scopes by subtracting the rule-based scopes from the union, which loses a scope that is present in both.

    The API now exposes both lists directly via the new query `userPermissionsAssignedContentScopes(userId)`, which returns `byRule` and `manual`. The assigned-scopes grid uses them instead of deriving the manual scopes. Such a scope is now shown as "Manual", stays removable, and is preserved when editing other scopes.

    `userPermissionsContentScopes` is deprecated. Use `userPermissionsAssignedContentScopes` instead.

### Patch Changes

- 50cee2e: Log MCP tool calls of `@nestjs/mcp` in the access log

    `AccessLogInterceptor` treated every call that isn't a GraphQL operation as an HTTP request and threw for MCP calls. It now logs them with the IP address, the user, the tool name, and the arguments that identify what the tool acted on: the ID arguments of `@AffectedEntity()`, the `scope` argument, and the scope of `@AffectedScope()`. The rest of the tool input isn't logged, since MCP tools pass content and free text as top-level arguments.

- c30a0f6: Speed up the calculation of user permissions and `allowedContentScopes` for users with many permissions and content scopes

    Permission IDs are now hashed with `node:crypto` instead of the pure-JavaScript SHA-1 of `uuid-by-string`. The generated IDs are unchanged.
    `allowedContentScopes` no longer compares every available content scope with every content scope of every permission.

- f72144c: Update `jsdom` to v31

    `jsdom` is used to validate uploaded SVG files. v31 requires Node `^22.22.2 || ^24.15.0 || >=26.0.0`.

- a3515e5: Remove the `base64url` dependency in favor of Node's built-in `base64url` Buffer encoding
- b3c3f98: Answer errors of MCP tool calls of `@nestjs/mcp` with their message in `ExceptionFilter`

    `ExceptionFilter` treated every call that isn't a GraphQL operation as an HTTP request and wrote the error to its response. An MCP call has no response, so the filter failed, and the agent got "Internal server error" instead of the exception's message, e.g. of a `NotFoundException` a tool throws. The filter now rethrows the exception of an MCP call, which `@nestjs/mcp` turns into the tool's error result.

- 06a4b33: Stop showing the `fileLicenseExpired` warning on the last day of a file's license

    The warning appeared one day before the license actually expires: a license is valid until the end of its `durationTo` day, as `isLicenseValid` already treats it. On its last day, the file now gets the `fileLicenseSoonToExpire` warning instead.

- 1b7a04d: Find entities whose scope has fewer dimensions than the content scope in the full text search

    For example, a DAM file scoped by `{ domain: "main" }` is now found when searching in `{ domain: "main", language: "en" }`.

- b620b70: Fix unresolvable imports in the published type declarations

    Some declaration files imported other modules through the package's `baseUrl` (e.g., `helpers/ThemedComponentBaseProps` or `src/warnings/dto/warning-data`), which can't be resolved in consuming projects, causing these types to become `any`.

- 7648709: Index the content of table cells

    The table block didn't report its cells as child blocks, so the dependencies, the search text and the block warnings left out everything inside a cell, for example a link to another page.

    For existing content, the dependencies are updated when the `migrateBlocks` command runs after the deployment.
    The search text of a page is only updated when the page is saved again, and its warnings when it's saved or on the next run of the `check-warnings` command.

- 6d4d14b: Load page tree nodes requested at the same time with a single query

    `PageTreeReadApi.getNode` now combines concurrent calls into one database query. This removes the N+1 queries when transforming blocks with many internal links, for instance a footer with a list of links, without having to call `preloadNodes` first.

- 64c79f6: Find page tree nodes by name in the full-text search

    The name and slug of a page tree node were only indexed when the node was updated, so new nodes couldn't be found by their name. Nodes without an indexed document, such as links, were missing from the search entirely. Both are now found by name. Existing nodes don't need to be saved again.

- 3f8d5dc: Enforce content-scope boundaries when attaching documents and nesting page tree nodes

    `PageTreeService` now rejects operations that the argument-level scope check didn't cover, because the relevant ids are nested inside input objects: attaching a document that is already attached to another node (`attachDocument`, `createNode`, `updateNode`) and placing a node below a parent in a different scope (`createNode`, `updateNodePosition`).

    Without these checks an editor restricted to one scope could read and overwrite documents of another scope, for instance by passing a foreign `pageId` to `savePage`, a foreign `attachedDocument.id` to `createPageTreeNode`/`updatePageTreeNode`, or a foreign `parentId` to `movePageTreeNodesByPos`.

- 11d944d: Stop sending request headers, cookies and the GraphQL context to Sentry

    Errors reported by `SentryModule` included the `Authorization` header, cookies and, for GraphQL requests, the whole GraphQL context.
    The default integrations now include `requestDataIntegration` with headers and cookies disabled.
    If you pass your own `integrations`, configure `requestDataIntegration` the same way.

- 2c5a645: Say what is invalid in the validation error of the content of a TipTap rich text block

    The error used to read "tipTapContent must be valid TipTap JSON content" for every problem. It now names the problem, e.g. a document without content, an empty text node, or a text block, mark, placeholder, or child block that the rich text doesn't support, and shows what a valid empty rich text looks like.

## 10.17.0

### Minor Changes

- a8cd689: Show retried and killed attempts of jobs in the CronJobs module

    The status cell of the jobs grid now shows, below the status, how many attempts a retried job had, why attempts ended abnormally (e.g. "OOMKilled (exit 137)") and why the job failed (e.g. "Deadline exceeded").

    For this, `KubernetesJob` has new fields `attempts` (the Job's Pods with `podName`, `startedAt`, `finishedAt`, `terminationReason` and `exitCode`), `failureReason` and `failureMessage` (from the Job's `Failed` condition, e.g. `BackoffLimitExceeded` or `DeadlineExceeded`).
    `kubernetesJobs` loads the Pods of all Jobs of the CronJob with a single request.

    The logs returned by `kubernetesJobLogs` are now sorted by attempt, and each attempt's log is wrapped in a header and footer line stating the Pod, when it started and why it ended (e.g. `OOMKilled, exit code 137`).
    If the Job failed, the reason of the `Failed` condition is appended.

    A Job is no longer reported as `failed` while it waits for a retry.
    After a failed attempt, Kubernetes waits for a backoff delay before it retries the Job, and no Pod is active in the meantime.
    The Job was reported as `failed` during this delay, so a CronJob or build could be started a second time while the retry was pending.
    The Job is now `pending` until it has the `Failed` condition.

- d65999b: Allow marking a video as decorative in `DamVideoBlock`, `YouTubeVideoBlock` and `VimeoVideoBlock`

    Editors can mark a video without controls as decorative, for instance a background video. The site then hides the video from assistive technology with `aria-hidden="true"`. The play/pause button stays accessible.

    The option is only available while "Show controls" is off, because `aria-hidden` would hide the controls from screen reader users. Showing the controls unmarks the video, and the site ignores the option for a video with controls.

    A block created with `createDamVideoBlock` has the option when `controls` is enabled.

- 48525b1: Export `BlockWarningsServiceInterface`, `CreateWarningsServiceInterface` and `WarningData`

    Projects implement these interfaces for the services that create block and entity warnings, so they need to import them.

- 0c6f6fa: Keep manually assigned content scopes that are also granted by a rule

    A content scope that was both manually assigned and granted by a rule could not be removed in the assigned-scopes grid and was silently dropped when another scope was added or removed. The admin derived the manual scopes by subtracting the rule-based scopes from the union, which loses a scope that is present in both.

    The API now exposes both lists directly via the new query `userPermissionsAssignedContentScopes(userId)`, which returns `byRule` and `manual`. The assigned-scopes grid uses them instead of deriving the manual scopes. Such a scope is now shown as "Manual", stays removable, and is preserved when editing other scopes.

    `userPermissionsContentScopes` is deprecated. Use `userPermissionsAssignedContentScopes` instead.

### Patch Changes

- c30a0f6: Speed up the calculation of user permissions and `allowedContentScopes` for users with many permissions and content scopes

    Permission IDs are now hashed with `node:crypto` instead of the pure-JavaScript SHA-1 of `uuid-by-string`. The generated IDs are unchanged.
    `allowedContentScopes` no longer compares every available content scope with every content scope of every permission.

- 06a4b33: Stop showing the `fileLicenseExpired` warning on the last day of a file's license

    The warning appeared one day before the license actually expires: a license is valid until the end of its `durationTo` day, as `isLicenseValid` already treats it. On its last day, the file now gets the `fileLicenseSoonToExpire` warning instead.

- 7648709: Index the content of table cells

    The table block didn't report its cells as child blocks, so the dependencies, the search text and the block warnings left out everything inside a cell, for example a link to another page.

    For existing content, the dependencies are updated when the `migrateBlocks` command runs after the deployment.
    The search text of a page is only updated when the page is saved again, and its warnings when it's saved or on the next run of the `check-warnings` command.

- 6d4d14b: Load page tree nodes requested at the same time with a single query

    `PageTreeReadApi.getNode` now combines concurrent calls into one database query. This removes the N+1 queries when transforming blocks with many internal links, for instance a footer with a list of links, without having to call `preloadNodes` first.

- 64c79f6: Find page tree nodes by name in the full-text search

    The name and slug of a page tree node were only indexed when the node was updated, so new nodes couldn't be found by their name. Nodes without an indexed document, such as links, were missing from the search entirely. Both are now found by name. Existing nodes don't need to be saved again.

- 3f8d5dc: Enforce content-scope boundaries when attaching documents and nesting page tree nodes

    `PageTreeService` now rejects operations that the argument-level scope check didn't cover, because the relevant ids are nested inside input objects: attaching a document that is already attached to another node (`attachDocument`, `createNode`, `updateNode`) and placing a node below a parent in a different scope (`createNode`, `updateNodePosition`).

    Without these checks an editor restricted to one scope could read and overwrite documents of another scope, for instance by passing a foreign `pageId` to `savePage`, a foreign `attachedDocument.id` to `createPageTreeNode`/`updatePageTreeNode`, or a foreign `parentId` to `movePageTreeNodesByPos`.

- 11d944d: Stop sending request headers, cookies and the GraphQL context to Sentry

    Errors reported by `SentryModule` included the `Authorization` header, cookies and, for GraphQL requests, the whole GraphQL context.
    The default integrations now include `requestDataIntegration` with headers and cookies disabled.
    If you pass your own `integrations`, configure `requestDataIntegration` the same way.

## 10.16.0

### Minor Changes

- e91490a: Add `createDamVideoBlock` factory

    The `DamVideoBlock` always stores everything it has (autoplay, loop, show controls, preview image), even for sites that don't use any of it. `createDamVideoBlock` is the API counterpart of the Admin factory of the same name: disable what the site doesn't use, and it is part of neither the block's data nor its input, so it doesn't show up in `blocks.generated.ts` and isn't stored for new content. Sending it as input is rejected by validation.
    Values that were stored before an option was disabled survive reading, so disabling an option leaves existing content untouched, but they are dropped the next time an editor saves the block.

    The options are enabled by default and disabled by passing `false`:

    - `controls` — autoplay, loop and show controls, offered together
    - `previewImage` — the poster image

    `DamVideoBlock` is now created from the factory with both enabled and still exported next to it, so this is non-breaking. Since it occupies the block name `DamVideo`, a block created with the factory needs a name of its own.
    The name is passed as the second parameter, the same `nameOrOptions` the other block factories take, so it can carry a `migrate` option as well.

    **Example**

    ```ts
    import { createDamVideoBlock } from "@dextinity/cms-api";

    // For a site that only reads the video's URL
    export const TeaserVideoBlock = createDamVideoBlock({ controls: false, previewImage: false }, "TeaserVideo");
    ```

    Use the same options and the same name for the Admin block.

    **Migrations**

    A block created by the factory carries the migrations shipped with the `DamVideoBlock` as vendor migrations, so it can replace the `DamVideoBlock` in an existing project: it reads the content the `DamVideoBlock` stored, and its own migrations start with version 1.

    When the preview image is enabled, a missing one is defaulted to an empty one when the block loads content. This also covers content no migration reaches, for instance content stored while the preview image was disabled, before it was enabled again.

- 0b43115: Mark the TipTap Rich Text Block as stable

    `createTipTapRichTextBlock` and `renderTipTapRichText` are no longer experimental and now follow the regular semantic-versioning guarantees.

### Patch Changes

- edf91ce: Match the last word as a prefix in `myFullTextSearch` and `pageTreeFullTextSearch`

    Both queries only found whole words, so searching for `Navig` didn't find `Navigation`. The last word of the search is now matched as a prefix, so results appear while the user is still typing.

- e67962d: Keep the stored file when deleting a file upload whose content is used by another file upload

    Previously, `FileUploadsService.delete()` removed the file from the blob storage even if another file upload with the same content hash still referenced it, which made that file upload's download fail.

- 8f21cbf: Validate the columns, rows and cells of `createTableBlock`

    Before, the API saved a table block without validating its content. For example, it saved a `javascript:` link in a cell, which the rich text block rejects outside a table.

## 10.15.0

### Minor Changes

- 41492ce: Add `createExternalLinkBlock` factory

    The `ExternalLinkBlock` always has the options "Open in new window" and "No follow" besides the URL, even where neither has an effect. The factory disables an option by passing `false`, both are enabled by default. A disabled option is neither offered in the editor nor part of the block: it is absent from `block-meta.json` and the generated types, and sending it as input is rejected by validation. `ExternalLinkBlock` is now created from the factory and still exported, so this is non-breaking.

    **Example**

    ```ts
    // API
    import { createExternalLinkBlock } from "@dextinity/cms-api";

    export const UrlLinkBlock = createExternalLinkBlock({ openInNewWindow: false, noFollow: false }, "UrlLink");
    ```

    ```tsx
    // Admin
    import { createExternalLinkBlock } from "@dextinity/cms-admin";

    export const UrlLinkBlock = createExternalLinkBlock({ name: "UrlLink", openInNewWindow: false, noFollow: false });
    ```

    Create the API and the admin block with the same name and the same options disabled, and add a site component.

    A block created by the API factory carries the migrations shipped with the `ExternalLinkBlock` as vendor migrations, so it can replace the `ExternalLinkBlock` in an existing project: it reads the content the `ExternalLinkBlock` stored, and its own migrations start with version 1. Values stored for a disabled option aren't passed on to the admin or the site, and are dropped the next time an editor saves the block.

    **Redirects no longer offer "Open in new window" and "No follow"**

    A redirect resolves to an HTTP redirect, which has neither a `target` nor a `rel` attribute, so both options were without effect there. The external target of redirects is now a `RedirectsExternalLink` block without them, in the API and the admin. Stored redirects load as before.

### Patch Changes

- d9c1a9b: Fix images breaking with "Missing crop dimensions"

    Clicking into the crop area without dragging cleared the selected crop area in the DAM's crop settings and in the image block's crop dialog. Saving afterwards stored a crop area that had a focal point but no dimensions. Such a crop area cannot be cropped: images using it fail to render with `Missing crop dimensions` when `aspectRatio="inherit"` is used, and their image URLs resolve to an invalid crop.

    Crop areas without usable dimensions are now rejected by the API, existing ones in the DAM are reset to the full image by a migration, and existing ones in image blocks fall back to the DAM's crop settings.

- ba7823c: Stop reporting `missingTarget` for links without a target page

    The Admin creates an internal link without a target in every `createLinkBlock` with `allowEmpty: false` (the default) as soon as the parent block is saved, so every optional link produced a `missingTarget` warning although the site hides the empty link. An empty link is not an error; `InternalLinkBlock` now only reports `invalidTarget` for a link to a deleted page.

- db525c0: Fix `TableBlock` running the migrations of its cells again when saving

    This could break saving a cell, for instance, when the cell contains a link block with migrations.

- aabf937: Reject one-of block input whose `activeType` has no matching entry in `attachedBlocks`

    Previously, input such as `{ "attachedBlocks": [], "activeType": "external" }` was saved. The site then rendered nothing, and the admin failed when opening the block.
    Blocks created with `allowEmpty: false` now also reject a missing `activeType`.

## 10.14.0

### Minor Changes

- bbd5b81: Add default descriptions to `createOneOfBlock`, `createLinkBlock`, `createListBlock`, `createBlocksBlock` and `createOptionalBlock`

    The descriptions state the rules of the block input that the fields in `block-meta.json` don't show, for instance that `activeType` of a one-of block must name an entry in `attachedBlocks`.
    This lets tools outside the admin, such as AI agents, build valid input for these blocks from the block meta alone.
    Pass `description` in the options to replace the default:

    ```ts
    createListBlock({ block: TeaserItemBlock }, { name: "Teaser", description: "Teaser items, shown side by side." });
    ```

- 5db7734: Add an optional redirect type to choose between temporary and permanent redirects

    Redirects have a new `redirectType` field (`temporary` or `permanent`), which defaults to `temporary` for new and existing redirects.
    The site must handle the redirect type, so the setting is hidden in the admin by default. To enable it, first respect the redirect type in the site:

    ```tsx
    const { redirectBySource } = await graphQLFetch(/* query including redirectBySource { target redirectType } */);

    if (redirectBySource.redirectType === "permanent") {
        permanentRedirect(destination); // 308
    } else {
        redirect(destination); // 307
    }
    ```

    Then enable the setting in the admin:

    ```tsx title="App.tsx"
    <DextinityConfigProvider
        redirects={{
            scopeParts: ["domain"],
            enableRedirectType: true,
        }}
    >
    ```

    The redirect type only applies to path redirects.

- 1595266: Add a `textAlign` option to `createTipTapRichTextBlock`

    Editors can align paragraphs and headings left, center, right, or justified, using the toolbar or the shortcuts `Mod-Shift-L`, `Mod-Shift-E`, `Mod-Shift-R`, and `Mod-Shift-J`.
    The alignment is stored in the text block's `textAlign` attribute.
    The option is disabled by default and must be enabled in both the API and the Admin:

    ```ts
    createTipTapRichTextBlock({ textAlign: true });
    ```

    To enable only some of the alignments, pass an object:

    ```ts
    createTipTapRichTextBlock({ textAlign: { left: true, center: true } });
    ```

    `renderTipTapRichText` renders the alignment as the text block's `text-align` style.
    A custom `textBlock` handler has to apply `node.attrs.textAlign` itself.

### Patch Changes

- a5e4799: Support `@sentry/node` v10 and v11

    The peer dependency now allows `^9.0.0 || ^10.0.0 || ^11.0.0`.

    **Upgrading to v11**

    Review the [Sentry v10 to v11 migration guide](https://github.com/getsentry/sentry-javascript/blob/master/MIGRATION.md) before upgrading. Changes that affect projects using `SentryModule`:

    - `sendDefaultPii` was replaced by `dataCollection`, which collects more data by default (user info, cookies, request/response bodies and headers, database queries). Pass `dataCollection` to `SentryModule.forRootAsync()` to restrict it.
    - `skipOpenTelemetrySetup` was replaced by `enableOpenTelemetrySetup` with inverted meaning.
    - `Sentry.setupExpressErrorHandler(app)` is deprecated, but keep calling it. Sentry's automatic Express error capturing only works when Sentry is initialized before Express is loaded, and `SentryModule` initializes it afterwards.
    - v11 supports self-hosted Sentry 26.4.2 or later.

## 10.13.1

### Patch Changes

- 795901f: Support `@kubernetes/client-node` v2

    The peer dependency now allows `^1.0.0 || ^2.0.0`. Note that v2 requires Node.js 22.19.0 or later.

- 94991f8: Update `jose` to v6

## 10.13.0

### Minor Changes

- 7d8cbff: Add `formatValidationErrors()` for readable validation errors

    It turns the tree of class-validator errors into a list of `{ path, message }`, with paths like `content.blocks[3].props.height`, so that an API client, for instance an AI agent, can fix its input.
    Use it, for instance, in a query that only validates an input:

    ```ts
    const errors = await validate(plainToInstance(PageInput, input), { whitelist: true, forbidNonWhitelisted: true });

    return formatValidationErrors(errors);
    // [{ path: "content.blocks[3].props.height", message: "height must be an integer number" }]
    ```

- ad3f6d5: Make blocking files with an invalid license opt-in with `blockFilesWithInvalidLicense`

    A project decides whether files whose license has expired or isn't valid yet are blocked. While the option is off, which is the default, such files are delivered as before blocking was added: their URLs don't answer `410 Gone`, blocks don't hide them or replace them with the fallback image, and the DAM hides its "Settings" action, where the fallback image is chosen.

    A project that blocks such files since blocking was added needs to enable the option in the API and in the Admin:

    ```ts
    DamModule.register({
        damConfig: {
            enableLicenseFeature: true,
            blockFilesWithInvalidLicense: true,
            // ...
        },
    });
    ```

    ```tsx
    <DextinityConfigProvider dam={{ enableLicenseFeature: true, blockFilesWithInvalidLicense: true /* ... */ }}>
    ```

- a476170: Never treat a royalty-free license as expired or not valid yet

    Switching a file's license from rights managed to royalty free keeps its duration. Such a file was still blocked once the duration ended: the DAM answered `410 Gone`, blocks replaced it with the invalid-license fallback image, and the warnings reported an expired license.
    A royalty-free license now ignores its duration: `isLicenseValid` returns `true`, `expirationDate` is `null`, and no license warning is created.

## 10.12.0

### Minor Changes

- 6d552f0: Add the TipTap editor schema of a `TipTapRichTextBlock` field to the block meta

    The field's entry in `block-meta.json` now carries a `tipTap` description next to `childBlocks`: the node and mark types of the editor schema, the text blocks with their styles, the default text block, the ordered and unordered list (`null` when disabled), the inline styles, the placeholders, the link block (`null` when links are disabled), `maxTextBlocks` and `listLevelMax`.
    This allows tools outside the editor, for instance an AI agent, to build content the API accepts instead of falling back to TipTap's defaults.
    The block's default description explains how to build content from it.

### Patch Changes

- 2735896: TipTap Rich Text Block: disable the horizontal rule

    The schema contained StarterKit's `horizontalRule` node, so the editor inserted one when typing `---`, `___ ` or `*** ` at the start of a text block. Neither the site nor the mail renderer renders it, so it silently disappeared on the site. The API now rejects content containing a `horizontalRule`, and the editor no longer creates one.

    Remove horizontal rules from existing content before saving it again, as saving fails otherwise.

- a3ba4c9: Fix combining multiple fields in a `RedirectFilter`

    A filter like `{ sourceType: { equal: "domain" }, active: { equal: true } }` only applied its last field, so `paginatedRedirects` also returned redirects that didn't match the other fields. All fields of a filter now have to match.

    If your site's domain redirect middleware (`redirectToMainHost.ts`) only filters on `sourceType`, add `active: { equal: true }` to the filter, so redirects that are deactivated in the admin no longer redirect:

    ```ts
    filter: { sourceType: { equal: "domain" }, active: { equal: true } },
    ```

## 10.11.0

### Minor Changes

- 05ea45d: Replace images with an invalid license with a fallback image

    When the license feature is enabled (`enableLicenseFeature`), `PixelImageBlock` renders a fallback image instead of an image whose license has expired or isn't valid yet.
    The fallback image is set per DAM scope in the DAM settings.
    It is delivered under its own URL and with its own crop area, the crop area set in the block is ignored.
    If no fallback image is set, the block renders no image.

    `SvgImageBlock`, `DamVideoBlock` and `DamFileDownloadLinkBlock` render no file if its license is invalid, and `DamVideoBlock` leaves out captions with an invalid license.

    The GraphQL fields `DamFile.fileUrl`, `DamFileImage.url` and `DamFileImage.urlTemplate` return the fallback image's URL for a pixel image with an invalid license.
    `DamFileImage.url` and `DamFileImage.urlTemplate` return `null` if no fallback image is set.

    None of this applies to requests for preview DAM URLs, so the Admin keeps showing the original file.

    The public file and image URLs of a file with an invalid license respond with `410 Gone`.

### Patch Changes

- 97b3b42: Allow `graphql-scalars` v2

    v2 only drops support for `graphql` below v16 and for Node 20, so projects can update to it whenever they want.

- 22bd832: Fix the error after uploading files to the DAM when the asset list isn't sorted

    When no sort column was selected in the asset list, `damItemListPosition` failed with an SQL error such as `column folder.undefined does not exist`, and the admin showed this error after every upload.
    `damItemsList` and `damItemListPosition` now sort by `name` when no sort column is given, and the GraphQL schema declares `name` as the default of their `sortColumnName` argument.

- bc24036: Keep inline styles and links in place after emojis when migrating Draft.js content to TipTap

    Draft.js stores the offsets of inline styles and entities in code points, but `migrateFromDraftJs` used them as string indices, which count UTF-16 code units.
    Every emoji or other character outside the Basic Multilingual Plane shifted the ranges after it by one character, and a range ending inside such a character split it into two broken characters.

- 79c2746: Reject unknown block types in the input of `createBlocksBlock` and `createOneOfBlock`

    Previously, an item with a `type` that isn't in `supportedBlocks` was removed from `blocks` or `attachedBlocks` before validation, and the mutation saved the block without it.
    Now, such an input fails validation with an `isIn` error at the `type` of the item, for instance `blocks.1.type`.
    The index in the error path is the index of the item in the input.
    Code that calls `blockInputFactory` without validating the result keeps such an item now, and `transformToBlockData()` throws for it. Call `validate()` to detect it.

    The Admin only sends supported block types and isn't affected.
    Stored block data with unknown types is still filtered when loaded, as a block may have been removed from `supportedBlocks` since the data was saved.

- 79c2746: Report invalid block input as validation errors instead of internal errors

    - `createBlocksBlock` and `createOneOfBlock`: Report a `blocks` or `attachedBlocks` value that isn't an array with an `isArray` error. Previously, the mutation failed with `value.filter is not a function`. `createListBlock` additionally reports an `isArray` error. All three report an item that is an array with an `isObject` error, which `createListBlock` accepted before and which failed when saving.
    - `ChildBlockInput`: Report a missing non-nullable child block with an `isDefined` error. Previously, the mutation failed with `Missing child block input for '<key>'`. Code that calls `blockInputFactory` without validating the result doesn't get this error anymore and must call `validate()` to detect a missing child block. This includes the `openGraphImage` of the SEO block, which was marked as optional although the mutation failed without it.
    - `createRichTextBlock`: Add a message to the `isDraftContent` error, which was empty

- 75ebfd4: Require Node.js 22.12.0 or later

    `@dextinity/cms-api` is a CommonJS package that loads dependencies which are only available as ES modules, for instance `content-disposition`.
    Node.js supports loading ES modules with `require()` without a flag only from version 22.12.0.
    On older versions, the API fails at startup with `ERR_REQUIRE_ESM`.
    The other packages require the same version, so that all packages have the same Node.js minimum.
    For `@dextinity/site-react` and `@dextinity/site-nextjs`, this drops support for Node.js 18 and 20, which no longer receive security updates.

- 9a5fd29: Report each validation error in the `openGraphImage` of the SEO block once

    The field had an additional `@ValidateNested()` next to `@ChildBlockInput()`, which already adds it, so the image was validated twice.

- c5f02ac: Keep bold, italic and links on soft hyphens and non-breaking spaces in TipTap rich texts

    `migrateFromDraftJs` and the editor's soft hyphen and non-breaking space buttons created these nodes without the marks of the surrounding text.
    On the site, a soft hyphen in a bold word was rendered outside the `<strong>`, so the hyphen at a line break was thinner than the letters around it, and a link containing one was split into two links.

- a6050c4: Validate `damFileId` as UUID in `PixelImageBlock` and `SvgImageBlock`

    Previously, any non-empty string was accepted and saved, resulting in a broken image.

## 10.10.0

### Minor Changes

- 3862673: Add the `includeFormatExtensionInImageUrls` option to include a file extension in DAM image URLs

    CDN features that cache an image per format, such as Cloudflare's [Vary for Images](https://developers.cloudflare.com/cache/advanced-configuration/vary-for-images/) or the WebP option of Bunny's [Vary Cache](https://bunny.net/docs/cdn/vary-cache), require the file extension in the URL path.
    With the option enabled, image URLs end with the extension of the format the API delivers when the `Accept` header offers no modern format, e.g. `photo.png`.
    Originals that aren't JPEG, PNG or GIF get `.jpg`, because the API delivers them as JPEG.
    Image URLs with an outdated filename, i.e. without extension or from before the file was renamed, permanently redirect to the current URL.

    The API accepts image URLs with and without extension regardless of the option, so disabling it again doesn't break URLs that are already in use.

    **Example**

    ```ts
    DamModule.register({
        damConfig: {
            // ...
            includeFormatExtensionInImageUrls: true,
        },
        // ...
    });
    ```

- b6bca3b: TipTap Rich Text Block: fill in a missing text block style with the `defaultStyle` when reading the block

    Content written before a `defaultStyle` was configured carries no style, so the site had to render a missing style like the default. The API now applies the `defaultStyle` of the text block, or inside a list item of the list, whenever it reads a text block without a style. The site always receives the style's name, and the content needs no migration.

- 7a121f1: Rework the content scopes management in the user permissions panel

    The user permissions panel now renders a consistent set of content scope columns for every user based on the content scope dimensions declared in the API (`userPermissionsAvailableContentScopeDimensions`). A dimension whose value is the `"*"` wildcard is shown as "All".
    - Content scopes are assigned through an "Add scope" dialog that builds a scope from one dropdown per enumerable dimension, cascading so that only existing combinations can be selected. Each dropdown also offers an "All" option to grant every value of that dimension (`*` wildcard). Dimensions that are not part of `availableContentScopes` are entered as a free text value (`*` grants all values).
    - The assigned content scopes and the permission-specific content scopes (override dialog) use the same paginated grid and add dialog, and show manually assigned scopes first.
    - Removing a content scope asks for confirmation, consistent with removing a permission.
    - The assignment type is shown in a consistent way across the permissions and content scopes grids.

- ad1ad05: Add `visible` to `EntityInfo` and support filtering and sorting warnings by it

    The `EntityInfo` GraphQL type now exposes the entity's visibility (e.g., whether a page is published).
    The `warnings` query accepts a `visible` filter and sort field, resolved via the joined `EntityInfo`.
    Warnings of entities without an `EntityInfo` are treated as visible.

### Patch Changes

- b6441cb: Convert a soft line break in DraftJS content to a `hardBreak` node when migrating to TipTap

    DraftJS stores a soft line break (Shift+Enter) as a newline within the block's text. The migration kept it as a newline in a TipTap text node, which the rich text renderers don't render as a line break.

- d5d2a85: Return one search text entry per text block in `createTipTapRichTextBlock`

    Previously, `searchText()` returned one entry per TipTap text node. Since TipTap splits a line into several text nodes wherever a mark such as bold, italic or a link starts or ends, a single sentence ended up as several entries. Consumers that join the entries with spaces got stray spaces, for instance before a period following a link.

    Now `searchText()` returns one entry per paragraph or heading, like the DraftJS-based rich text block. A hard break within a text block becomes a newline.

## 10.9.1

## 10.9.0

### Minor Changes

- d32c558: Write a block's description to `block-meta.json`

    Tools that read `block-meta.json` can use the description to tell the blocks of an application apart.

    **Example**

    ```ts
    export const HeadlineBlock = createBlock(HeadlineBlockData, HeadlineBlockInput, {
        name: "Headline",
        description: "A headline with an optional eyebrow text above it. Use it to introduce a section.",
    });
    ```

    ```json title="block-meta.json"
    {
        "name": "Headline",
        "description": "A headline with an optional eyebrow text above it. Use it to introduce a section.",
        "fields": [{ "name": "eyebrow", "kind": "String", "nullable": true }],
        "inputFields": [{ "name": "eyebrow", "kind": "String", "nullable": true }]
    }
    ```

- 13838dc: Support scopes in `DependentsList` and `DependenciesList`

    Entities can be used across scopes, for instance a DAM that is shared between multiple sites. Until now, the links in both lists always pointed to the currently active scope, leading to a wrong or non-existent page. In addition, the lists didn't show which scope an entry belongs to.

    The `Dependency` type now has a `scope` field, which is resolved from the entity's `scope` property or its `@ScopedEntity()` decorator. Both lists use it to link to the entry in its own scope and show a scope column when more than one scope exists.

    **Example**

    Request the new field in your dependents/dependencies queries:

    ```diff
        dependents(offset: $offset, limit: $limit, forceRefresh: $forceRefresh, filter: $filter, sort: $sort) {
            nodes {
                rootGraphqlObjectType
                rootId
                rootColumnName
                jsonPath
                name
                secondaryInformation
                visible
    +           scope
            }
            totalCount
        }
    ```

- d32c558: Describe blocks whose purpose isn't obvious from their name and fields

    `RichText` and `TipTapRichText` now carry a description that says which rich text editor they use, since an application typically has both and their fields look alike. `Seo` carries a description of the fields it bundles (title, description, social preview, sitemap settings, canonical URL), since "Seo" alone doesn't say which of those it covers.

    The description reaches an application through `block-meta.json`.

- 1c29104: TipTap Rich Text Block: add `defaultStyle` to a text block

    The styling select always offered a "Default" entry standing for "no style", even where a design has no unstyled variant and every paragraph or heading is meant to carry one of the configured styles.

    A text block (or list) with a `defaultStyle` has no such state: the select drops its "Default" entry, and the style is applied to new content, to a text block the editor converts through the type select, and to any text block the editor creates without one — pressing Enter at the end of a text block, the `Mod-Alt-<level>` shortcuts, or pasting. Switching the type keeps a style the new text block also offers and falls back to its `defaultStyle` otherwise.

    Toggling a list hands a paragraph from its text block to the list or back, so the styles of whichever now holds it apply. The list keyboard shortcuts do this as well as the toolbar's list buttons.

    Because the default sits on the text block rather than on a shared tag, two text blocks with the same tag can have different defaults, and a text block without one keeps the "Default" entry next to text blocks that have one.

    **Example**

    ```tsx
    createTipTapRichTextBlock({
        textBlocks: [
            { name: "heading-1", label: "Heading 1", tag: "h1", styles: headlineStyles, defaultStyle: "headline300" },
            { name: "heading-2", label: "Heading 2", tag: "h2", styles: headlineStyles, defaultStyle: "headline400" },
        ],
    });
    ```

    `defaultStyle` must be one of the text block's `styles`, otherwise an error is thrown. It only exists next to `styles`, not next to a text block's own `element`.

    Content written before a `defaultStyle` was configured carries no style, and the editor fills it in on the first edit rather than when the document is opened, so opening a document does not mark it as changed.

- 070b357: TipTap Rich Text Block: convert custom Draft.js list block types in `migrateFromDraftJs`

    The Draft.js migration knew only the built-in `unordered-list-item` and `ordered-list-item`. A custom list block type, for instance a `blocktypeMap` entry with `supportedBy: "unordered-list"`, became a paragraph, and since the migration runs once, the list structure was lost for good.

    Map such block types in `listItemMap` to the list they become items of and the list style the item carries:

    ```ts
    const listSizes = { styles: [{ name: "small" }, { name: "large" }] };

    createTipTapRichTextBlock({
        unorderedList: listSizes,
        orderedList: listSizes,
        migrateFromDraftJs: {
            listItemMap: {
                "unordered-list-item-small": { list: "unordered", textBlockStyle: "small" },
                "ordered-list-item-small": { list: "ordered", textBlockStyle: "small" },
            },
        },
    });
    ```

    Consecutive items of the same list stay one list, whatever their style. An error is thrown at startup when the list is disabled, when `textBlockStyle` isn't one of the list's `styles`, when a block type is also in `textBlockMap`, or when it is one of the built-in list types.

- e84ba03: TipTap Rich Text Block: define text block styles inside the text blocks

    A text block style had to be configured in two places: globally in `textBlockStyles`, and again through an `appliesTo` listing the text block types it was allowed for. Reading what a text block offers meant scanning every style's `appliesTo`.

    A text block now carries its style definitions directly, and `textBlockStyles` is gone. Text blocks that offer the same style share its definition, which makes the shared set explicit instead of implying it through repeated names.

    **Example**

    ```tsx
    const headlineStyles: TipTapTextBlockStyle[] = [
        { name: "headline300", label: "Headline 300", element: (props, Tag) => <Tag {...props} /> },
        { name: "headline400", label: "Headline 400", element: (props, Tag) => <Tag {...props} /> },
    ];

    createTipTapRichTextBlock({
        textBlocks: [
            {
                name: "paragraph",
                label: "Paragraph",
                tag: "p",
                styles: [
                    { name: "copy100", label: "Copy 100", element: (props, Tag) => <Tag {...props} /> },
                    { name: "copy200", label: "Copy 200", element: (props, Tag) => <Tag {...props} /> },
                ],
            },
            { name: "heading-1", label: "Heading 1", tag: "h1", styles: headlineStyles },
            { name: "heading-2", label: "Heading 2", tag: "h2", styles: headlineStyles },
        ],
    });
    ```

    In the API the styles are `{ name }` objects, mirroring the Admin configuration without the labels and elements.

    A text block that needs no style choice carries its own `element` instead of `styles`. The two exclude each other, so a text block offers a style choice or renders one way, never both:

    ```tsx
    createTipTapRichTextBlock({
        textBlocks: [{ name: "display", label: "Display", tag: "h1", element: (props, Tag) => <Tag style={{ fontSize: 64 }} {...props} /> }],
    });
    ```

    **Migrating an existing configuration**
    - `textBlockStyles` and a style's `appliesTo` → the `styles` of the text blocks that offer the style.
    - `appliesTo: ["ordered-list", "unordered-list"]` → `orderedList`/`unorderedList` accept `{ styles }` instead of `true`.
    - An inline style's `appliesTo` now lists text block names (plus `ordered-list`/`unordered-list`) instead of text block types.
    - In the Admin, a style's `element` receives the tag of the text block it is applied to, so one style can be shared: `element: (props, Tag) => <Tag {...props} />`.

    A style's `name` still identifies it in the content's `textBlockStyle` attribute, so the stored content format is unchanged.

### Patch Changes

- fa3c71f: Allow `class-validator` v0.15 as peer dependency

    The peer dependency range is widened to `^0.14.0 || ^0.15.0`.

    `class-validator` v0.15 changes the signature of `@IsIBAN()`: it now accepts an options argument, which breaks existing calls that pass an argument, e.g. `@IsIBAN({ forbidUnknownValues: false })`. Check your usage of `@IsIBAN()` before upgrading to v0.15.

- 4446a81: Fix validation error for block inputs without validation annotations

    Saving a document failed with `an unknown value was passed to the validate function` as soon as it contained a block whose input class has no class-validator annotations at all, for instance a block without fields. class-validator rejects such classes since v0.14, where `forbidUnknownValues` is enabled by default. Affected were, among others, link blocks in rich text blocks (DraftJS and TipTap) as their links are validated with a direct `validate()` call.

    `BlockInput` now provides validation metadata, so block inputs validate as expected no matter which validation path is used.

- 8c8f1c4: Update `nodemailer` to v10

    nodemailer now ships its own type definitions, so `@types/nodemailer` is no longer needed. The return type of `MailerService#sendMail` is now the `SentMessageInfo` returned by the transport instead of the (incorrect) `Mail` type.

    Since v9, nodemailer validates TLS certificates when fetching remote content (e.g., attachments with an `href`). To fetch from a host with a self-signed certificate, add its certificate or CA to the trusted ones (e.g., via `NODE_EXTRA_CA_CERTS` or the `tls.ca` option of the attachment) instead of disabling certificate verification.

- e9067c3: Fix saving a TipTap rich text that ends with a list

    Since v10.8.0, the editor added an empty list after a list at the end of the content. The API rejects a list without items, so saving failed with "Validation failed". Removing the list didn't fix it: the empty list stayed at the end of the content, where editors couldn't see or remove it.

    ProseMirror fills content with the schema's first block node, for instance after a list at the end of the content or when all content is deleted. When the `textBlock` node replaced the paragraph and heading nodes, it lost the paragraph's priority, so a list became the first block node. The `textBlock` node gets the paragraph's priority again, so the editor adds an empty text block after a list, as it did before v10.8.0.

    With `maxTextBlocks`, the editor only adds this empty text block when the content stays within the limit. Otherwise, a list as the last allowed block was followed by a block over the limit, and the content couldn't be saved.

## 10.8.0

### Minor Changes

- 383e9ed: Add a `description` option to `createBlock`

    A block's name alone often doesn't say what the block is meant for. The description holds that information, so that consumers of the block meta, such as editor tooling and AI agents, can tell blocks apart.

    **Example**

    ```ts
    export const HeadlineBlock = createBlock(HeadlineBlockData, HeadlineBlockInput, {
        name: "Headline",
        description: "A headline with an optional eyebrow text above it. Use it to introduce a section.",
    });
    ```

    The block factories that take a name, for instance `createBlocksBlock` and `createOneOfBlock`, accept the description in their options as well.

- 0076f28: Add vendor migrations to blocks

    A block's `version` is a single counter, so only one party can advance it. That doesn't work for a block that receives migrations from the library providing it as well as from the application using it: `createTipTapRichTextBlock` with `migrateFromDraftJs` took version 1, so the application had to know that and start its own migrations at 2 — and the numbers collided as soon as the library added a migration of its own.

    The migrations that ship with a block are therefore declared in `migrateVendor`, next to the `migrate` option the application fills. They form a chain of their own, counting from 1 independently of the block's `version`, stored per block instance in `$$vendorVersion`, and they run before the block's own migrations. Both options stay separate, so neither side can overwrite the other's migrations.

    **Example**

    ```ts
    createBlock(VideoBlockData, VideoBlockInput, {
        name: "Video",
        migrate: {
            version: 1,
            migrations: typeSafeBlockMigrationPipe([ChangeTitleMigration]),
        },
        migrateVendor: {
            version: 1,
            migrations: typeSafeBlockMigrationPipe([ChangeAspectRatioMigration]),
        },
    });
    ```

    The migrations of the blocks Dextinity ships — `ExternalLinkBlock`, `YouTubeVideoBlock`, `DamVideoBlock` and the Draft.js migration of `createTipTapRichTextBlock` — moved into their vendor chain. Existing content doesn't need to be touched: the version it was saved with is split into the two counters when it is loaded.

    A block that extends the data of a block with vendor migrations inherits them, so it runs them before its own migrations without declaring them, and its own migrations start at 1.

    Deploy this before content is saved with it: once a block instance has been saved with `$$vendorVersion`, an older Dextinity version reads its vendor chain as unmigrated and migrates it a second time.

    **Migrating existing `migrateFromDraftJs` blocks**

    The Draft.js → TipTap migration is now a vendor migration, so it no longer occupies version 1 of the block. Renumber the migrations of a block that uses `migrateFromDraftJs`, so they start at 1 again:

    ```diff
     export const TipTapRichTextBlock = createTipTapRichTextBlock(
         { link: LinkBlock, migrateFromDraftJs: true },
         {
             name: "TipTapRichText",
             migrate: {
    -            version: 2,
    +            version: 1,
                 migrations: typeSafeBlockMigrationPipe([Heading1ToHeading2Migration]),
             },
         },
     );
    ```

    Lower the `toVersion` of each of those migrations by one as well.

- 9109aa3: TipTap Rich Text Block: replace the `paragraph` and `heading` options with `textBlocks`

    The text block type select could only ever offer a fixed paragraph entry plus every enabled heading level, in a fixed order. `textBlocks` configures the text block types explicitly, which decouples a text block from the tag it is stored as and lets several text blocks share a tag, for instance a display headline next to a regular heading 1.

    **Example**

    ```tsx
    createTipTapRichTextBlock({
        textBlocks: [
            { name: "paragraph", label: "Paragraph", tag: "p" },
            { name: "display", label: "Display", tag: "h1" },
            { name: "heading-1", label: "Heading 1", tag: "h1" },
            { name: "heading-2", label: "Heading 2", tag: "h2" },
        ],
        defaultTextBlock: "paragraph",
    });
    ```

    The API takes the same option without the labels.

    **Migrating an existing configuration**
    - `paragraph`/`heading` → one `textBlocks` entry per text block type (`tag: "p"` for the paragraph, `h1`-`h6` for the headings). It defaults to a paragraph plus a heading for every level, so only a restricted set needs to be configured. Leaving the paragraph out replaces `paragraph: false`.
    - `heading: { levels }` → the `textBlocks` entries for those levels.
    - `heading: { defaultLevel }` → `defaultTextBlock`, which names the text block new content starts with and defaults to the first one.
    - `migrateFromDraftJs`' `textBlockStyleMap` → `textBlockMap`, which now takes a `{ textBlock, textBlockStyle }` object for every DraftJS block type: `textBlock` names the text block the block becomes (instead of the tag the previous `textBlockType` named), `textBlockStyle` stays optional. Where two text blocks share a heading tag, `textBlockMap` has to name the one a DraftJS `header-one`…`header-six` becomes, unless it is the `defaultTextBlock` — the block throws otherwise, because the conversion runs once and the DraftJS content is gone afterwards.

    **The stored format changes**

    Every paragraph and heading is now one `textBlock` node that names its text block, instead of a `paragraph`/`heading` node with a `level`:

    ```json
    { "type": "textBlock", "attrs": { "textBlock": "heading-2" }, "content": [{ "type": "text", "text": "Headline" }] }
    ```

    The tag lives in the configuration, so changing a text block's `tag` takes effect without a migration, while renaming or removing one invalidates the content that names it.

    Content stored by an earlier version holds `paragraph` and `heading` nodes. A vendor migration converts it when the block is loaded, so a project needs no migration of its own. It resolves the text block from the node's tag, which is unambiguous for that content: two text blocks could not share a tag before `textBlocks` existed.

    A project migration sees the converted nodes, because the vendor migrations run before the block's own. A migration written against `{ type: "heading", attrs: { level } }` has to be changed to match `{ type: "textBlock", attrs: { textBlock } }`.

    On the site, `renderTipTapRichText` renders a `textBlock` by its name: `heading-1` to `heading-6` — the default text blocks — as `<h1>` to `<h6>`, anything else as `<p>`. A block that renames a text block or adds one needs its own handler, which reads the name:

    ```tsx
    const nodeMapping: Record<string, TipTapNodeHandler> = {
        textBlock: ({ node, children }) => <Headline variant={node.attrs?.textBlock}>{children}</Headline>,
    };
    ```

### Patch Changes

- 44125b9: Wait for the permission to be deleted in the `userPermissionsDeletePermission` mutation

    Previously, the mutation returned `true` before the deletion was flushed, so errors during deletion weren't reported to the client.

- 8538d98: Fix DAM file URLs (both inline "open in new tab" and download links) missing the file extension, which caused browsers to save downloaded files without their extension (e.g. `.pdf`).

    Requests for a DAM file URL whose filename segment no longer matches the file (for instance, a URL generated before this fix) now get a permanent redirect to the current canonical URL instead of being served under the stale filename.

- 5d9bf35: Send `Vary: Accept` in DAM image responses

    The image format depends on the `Accept` header. Without `Vary`, a CDN could send a cached WebP image to a client that does not support WebP. For example, images in emails could fail to load in classic Outlook for Windows.

    Some CDNs ignore `Vary` by default. Check if your CDN needs a setting to cache each image format separately.

- 4a1da4e: Exclude the TypeScript build cache from the published packages

    The published tarballs contained the `.tsbuildinfo` files that TypeScript writes next to the build output for incremental builds — 1.3 MB of build cache in `@dextinity/cms-api` alone, which has no use outside the repository.

- dddb222: Prevent the API from crashing when the dominant color calculation or the cleanup of outdated mail logs fails

    Both run in the background without being awaited. A failure previously caused an unhandled promise rejection, which terminates the process by default. The error is now logged instead.

- 8fbfbce: Replace the `hasha` dependency with Node's built-in `crypto`

    `hasha` isn't needed — Node's `crypto` covers everything we use it for. Hashing now uses `crypto` directly, producing identical hex-encoded MD5 hashes, so existing `contentHash` values and scaled-image cache paths remain valid.

- 36f7f17: Replace the deprecated `lodash.isequal` dependency with Node's built-in `util`

    `lodash.isequal` is deprecated and isn't needed — Node's `isDeepStrictEqual` from `util` covers the deep comparisons we use it for, with the same results for the compared values (plain JSON block data and content scopes). Both packages drop the `lodash.isequal` dependency.

## 10.7.0

### Minor Changes

- ae93af6: Support heading-only TipTap rich text blocks

    `paragraph` is now a feature of `createTipTapRichTextBlock` like the other text block types, enabled by default. Turning it off results in a heading-only block (e.g. a headline): the text block type select only offers headings, the editor starts with a heading instead of a paragraph, and content containing a paragraph is rejected during validation.

    The `heading` options gain a `defaultLevel`, the level a newly created heading gets. It defaults to the lowest allowed level and must be one of them. `migrateFromDraftJs` uses it for Draft.js blocks that don't carry a heading level, so migrated content doesn't fall back to paragraphs the schema doesn't allow.

    **Example**

    A headline block that only offers H2-H4 and starts with an H3:

    ```tsx
    createTipTapRichTextBlock({
        paragraph: false,
        heading: { levels: [2, 3, 4], defaultLevel: 3 },
        maxTextBlocks: 1,
    });
    ```

    Lists are disabled in a heading-only block, because a list item's content starts with a paragraph. Enabling one explicitly throws, as does turning off `paragraph` and `heading` together, which would leave no text block type at all.

## 10.6.0

### Patch Changes

- 073dcd7: Add the file name to the `Content-Disposition` header of DAM file downloads

    The header was previously set to `attachment` without a file name, so browsers derived the name of the downloaded file from the URL, which contains the file name without its extension.

- 012411c: Add a `Content-Disposition: inline` header with the file name to DAM file endpoints

    The endpoints serving a file for display previously sent no `Content-Disposition` header at all, so browsers derived the name from the URL when saving the file. They now send `inline` together with the file name, which keeps the file being displayed instead of downloaded.

- d6a910e: Include `attachedBlocks` in the input fields of the block meta of one-of blocks

    The block meta of blocks created with `createOneOfBlock` (and `createLinkBlock`) was missing the `attachedBlocks` field in `inputFields`, causing the generated block input types to only contain `activeType`.

## 10.5.1

### Patch Changes

- 9d150e6: Fix scope validation in `PageTreeModule.forRoot` and `DamModule.register` rejecting correctly decorated scope classes

    `@InputType()` doesn't register its metadata immediately, it only queues the registration until a GraphQL schema is built. Since the scope is validated while the module is being defined, the queued registration hadn't run yet and a scope class decorated with `@InputType("PageTreeNodeScopeInput")` could be rejected with:

    ```
    Error: Invalid input type name for provided page tree scope class.
    Make sure to decorate the class with @InputType("PageTreeNodeScopeInput")
    ```

    The queued registrations are now executed before the scope is validated.

## 10.5.0

### Minor Changes

- f4d091f: Allow declaring content scope dimensions at runtime

    Add an optional `availableContentScopeDimensions` option to the `UserPermissionsModule` to declare the content scope dimensions (with optional labels). When omitted, the dimensions are derived from the keys of `availableContentScopes`.

    A content scope may hold any value (including the `"*"` wildcard) for a dimension that is not part of `availableContentScopes`. Content scopes are no longer validated against `availableContentScopes`; access is enforced per request by `isAllowed`, which compares the requested scope against the user's granted scopes.

    **Example**

    ```ts
    UserPermissionsModule.forRootAsync({
        useFactory: () => ({
            availableContentScopes: [ ... ],
            availableContentScopeDimensions: [{ name: "domain", label: "Domain (Website)" }, { name: "language" }, { name: "product" }],
            // ...
        }),
        // ...
    });
    ```

- 0be2f59: Replace the TipTap Rich Text Block's `supports` array with one option per feature

    `createTipTapRichTextBlock` now takes a single root options object with one option per editor feature, similar to TipTap's `StarterKit` configuration. Feature-specific options move into a nested options object of the feature they belong to, so `headingLevels` becomes `heading: { levels: [...] }`.

    Every feature is enabled by default (except `underline`) and is disabled by passing `false`, so a configuration only has to state what deviates from the defaults instead of repeating every supported feature. Links stay the exception: they are enabled by passing the link block as `link`.

    **Example**

    ```ts
    // Before
    createTipTapRichTextBlock({
        supports: ["bold", "italic", "strike", "sub", "sup", "heading", "ordered-list", "unordered-list"],
        headingLevels: [2, 3],
    });

    // After
    createTipTapRichTextBlock({
        nonBreakingSpace: false,
        softHyphen: false,
        heading: { levels: [2, 3] },
    });
    ```

    The features are named after their option: `bold`, `italic`, `underline`, `strike`, `sub`, `sup`, `heading`, `orderedList`, `unorderedList`, `nonBreakingSpace`, `softHyphen` and `link`. Additionally, `undoRedoButtons` (Admin only) shows or hides the undo/redo buttons in the toolbar; the keyboard shortcuts work regardless. The document-level limits `maxTextBlocks` and `listLevelMax` are unchanged.

### Patch Changes

- 02bba49: Validate the GraphQL type names of a custom `PageTreeNode` scope passed to `PageTreeModule.forRoot()`

    `PageTreeModule.forRoot()` now throws an error at startup if the provided `Scope` class isn't decorated with `@ObjectType("PageTreeNodeScope")` and `@InputType("PageTreeNodeScopeInput")`, mirroring the existing validation for `DamModule`'s `Scope` option. This prevents runtime GraphQL schema errors caused by an accidentally renamed scope type.

## 10.4.0

### Minor Changes

- a00f0b2: Support wildcard values for content scope dimensions in `getContentScopesForUser`

    `getContentScopesForUser` can now use the wildcard value `"*"` as the value of a content scope dimension to grant access to any value for that dimension. The wildcard is matched during the content scope check, so it does not need to be part of `availableContentScopes`.

    **Example**

    ```ts
    getContentScopesForUser(user: User): ContentScopesForUser {
        // Grant access to every language within the "main" domain
        return [{ domain: "main", language: "*" }];
    }
    ```

    For users with access to all content scopes, `currentUser.permissions[].contentScopes` now returns a single wildcard scope (e.g. `[{ domain: "*", language: "*" }]`) instead of the enumerated `availableContentScopes`. The default `isAllowed` and `currentUser.allowedContentScopes` handle the wildcard; a custom `isAllowed` must treat `"*"` as matching any value of a dimension.

## 10.3.0

### Minor Changes

- 0c211e9: Stop deduplicating content scopes in the user permissions API

    `UserPermissionsService.getAvailableContentScopes()`, `getContentScopes()` and `getPermissionsAndContentScopes()` no longer deduplicate their content scopes. Deduplication only mattered for how the scopes are displayed, so it now happens in the admin where the lists are rendered. This also removes the `lodash.uniqwith` dependency.

    Projects that consume `UserPermissionsPublicService` or the `currentUser` / `availableContentScopes` GraphQL fields directly and rely on the scopes being unique should deduplicate them on their side.

- ddea65d: Remove the "Permissions" and "Scopes" columns from the user permissions users list

    The users list now shows the name, the email and the row actions. The `permissionsCount` and `contentScopesCount` fields of `UserPermissionsUser` are deprecated and now return `0`. They will be removed in the next major version.

- 66cb98a: DAM: Allow replacing a file with a file of the same category instead of the same mimetype

    Previously, "Replace File" only accepted a file with the exact same mimetype, so a JPEG couldn't be replaced by a WebP even though both are pixel images. Now a file can be replaced by any file of the same category:

    | Category     | Examples             |
    | ------------ | -------------------- |
    | `pixelImage` | JPEG, PNG, WebP      |
    | `svgImage`   | SVG                  |
    | `audio`      | MP3, OGG, WAV        |
    | `video`      | MP4, WebM, QuickTime |
    | `document`   | PDF, DOCX, VTT, ZIP  |

    SVG images and pixel images remain separate categories.

    Files in the `document` category still require the exact same mimetype, since their purposes vary too much: a VTT file is a video's subtitles, whereas a PDF is a download, so replacing one with the other must not be possible.

    The file's usages stay unchanged. Only the extension of the file's name is adjusted to match the new file (for instance, `photo.jpg` becomes `photo.webp`). If a file with that name already exists in the same folder, a counter is appended to keep the name unique (for instance, `photo-2.webp`), and the Admin shows a snackbar informing about the new name.

    The new `getDamFileCategory` helper is exported from both packages:

    ```ts
    import { getDamFileCategory } from "@dextinity/cms-api"; // or "@dextinity/cms-admin"

    getDamFileCategory("image/webp"); // "pixelImage"
    getDamFileCategory("image/svg+xml"); // "svgImage"
    ```

### Patch Changes

- 3ffe174: Throw a validation error for malformed UUID id args in `@AffectedEntity`

    The permission check loads affected entities before input validation (e.g., `@IsUUID()`) runs, because guards execute before pipes. A malformed UUID therefore reached PostgreSQL, which failed with `invalid input syntax for type uuid` and surfaced as an internal server error.

    Now id args for entities with a UUID primary key (and `pageTreeNodeIdArg` values) are validated upfront, and a `DextinityValidationException` is thrown for malformed UUIDs.

## 10.2.0

### Minor Changes

- a4ec0fe: Make the DAM's scope-based access control optional

    The DAM controllers required an `AccessControlService`, so `DamFilesModule` couldn't be registered without `UserPermissionsModule`. The service is optional now. A DAM that has neither the service nor the option below refuses to start, because its GraphQL resolvers would serve requests unguarded.

    Pass `disableScopeAccessControl` to run the DAM behind your own authentication guard, without any scope checks:

    ```ts
    DamFilesModule.register({
        damConfig,
        Scope: DamScope,
        File: DamFile,
        Folder: DamFolder,
        disableScopeAccessControl: true,
    });
    ```

    The option is only available on `DamFilesModule`, not on `DamModule`, which always runs with `UserPermissionsModule`.

    Applications using `DamModule` together with `UserPermissionsModule` are unaffected: the endpoints keep using the registered `AccessControlService`.

- edf2027: Allow restricting selectable heading levels in the TipTap rich text block via a new `headingLevels` option

    `createTipTapRichTextBlock` accepts a new `headingLevels?: number[]` option to limit which heading levels (1-6) are allowed, mirroring the same option added to `@dextinity/cms-admin`. Content with a heading level outside this set is rejected during validation. Defaults to `[1, 2, 3, 4, 5, 6]`, so existing usages are unaffected. Must be a non-empty array of unique integers between 1 and 6, otherwise an error is thrown.

    ```tsx
    createTipTapRichTextBlock({
        supports: ["heading"],
        headingLevels: [2, 3, 4],
    });
    ```

## 10.1.0

## 10.0.1

## 10.0.0

### Major Changes

- f843a5e: Rename `@comet/cms-api` to `@dextinity/cms-api`

    Update the dependency in `package.json` and all imports.

    **Breaking changes**
    - Rename `CometException` and its subclasses: `CometValidationException` -> `DextinityValidationException`, `CometEntityNotFoundException` -> `DextinityEntityNotFoundException`, `CometImageResolutionException` -> `DextinityImageResolutionException`. The error codes returned by the API change accordingly, so a matching `@dextinity/cms-admin` version is required
    - Rename `CometAuthGuard` to `DextinityAuthGuard` and the `@DisableCometGuards()` decorator to `@DisableDextinityGuards()`
    - Rename the database tables `CometFileUpload`, `CometUserPermission` and `CometUserContentScopes` to `DextinityFileUpload`, `DextinityUserPermission` and `DextinityUserContentScopes`. A migration is shipped with the package, so running the migrations is sufficient
    - Rename the site preview cookie from `__comet_site_preview` to `__dextinity_site_preview` and the impersonation cookie from `comet-impersonate-user-id` to `dextinity-impersonate-user-id`

### Minor Changes

- 86f90cb: Support `dextinity.com/*` Kubernetes labels and annotations

    The Builds, Cron Jobs and Kubernetes modules now read the labels and annotations of Kubernetes resources with the `dextinity.com` prefix:

    | Previously                      | Now                             |
    | ------------------------------- | ------------------------------- |
    | `comet-dxp.com/instance`        | `dextinity.com/instance`        |
    | `comet-dxp.com/parent-cron-job` | `dextinity.com/parent-cron-job` |
    | `comet-dxp.com/label`           | `dextinity.com/label`           |
    | `comet-dxp.com/builder`         | `dextinity.com/builder`         |
    | `comet-dxp.com/trigger`         | `dextinity.com/trigger`         |
    | `comet-dxp.com/content-scope`   | `dextinity.com/content-scope`   |

    The `comet-dxp.com` prefix is still supported, so existing Helm charts keep working without changes.
    Resources are expected to use one prefix or the other: if no resource matches the `dextinity.com` labels, the `comet-dxp.com` ones are used instead.

    **Example**

    ```yaml
    metadata:
        annotations:
            dextinity.com/label: "Demo Cron Job"
            dextinity.com/content-scope: '{ "domain": "main", "language": "en" }'
    ```

## 10.0.0-beta.0

### Major Changes

- f843a5e: Rename `@comet/cms-api` to `@dextinity/cms-api`

    Update the dependency in `package.json` and all imports.

    **Breaking changes**
    - Rename `CometException` and its subclasses: `CometValidationException` -> `DextinityValidationException`, `CometEntityNotFoundException` -> `DextinityEntityNotFoundException`, `CometImageResolutionException` -> `DextinityImageResolutionException`. The error codes returned by the API change accordingly, so a matching `@dextinity/cms-admin` version is required
    - Rename `CometAuthGuard` to `DextinityAuthGuard` and the `@DisableCometGuards()` decorator to `@DisableDextinityGuards()`
    - Rename the database tables `CometFileUpload`, `CometUserPermission` and `CometUserContentScopes` to `DextinityFileUpload`, `DextinityUserPermission` and `DextinityUserContentScopes`. A migration is shipped with the package, so running the migrations is sufficient
    - Rename the site preview cookie from `__comet_site_preview` to `__dextinity_site_preview` and the impersonation cookie from `comet-impersonate-user-id` to `dextinity-impersonate-user-id`

### Minor Changes

- 86f90cb: Support `dextinity.com/*` Kubernetes labels and annotations

    The Builds, Cron Jobs and Kubernetes modules now read the labels and annotations of Kubernetes resources with the `dextinity.com` prefix:

    | Previously                      | Now                             |
    | ------------------------------- | ------------------------------- |
    | `comet-dxp.com/instance`        | `dextinity.com/instance`        |
    | `comet-dxp.com/parent-cron-job` | `dextinity.com/parent-cron-job` |
    | `comet-dxp.com/label`           | `dextinity.com/label`           |
    | `comet-dxp.com/builder`         | `dextinity.com/builder`         |
    | `comet-dxp.com/trigger`         | `dextinity.com/trigger`         |
    | `comet-dxp.com/content-scope`   | `dextinity.com/content-scope`   |

    The `comet-dxp.com` prefix is still supported, so existing Helm charts keep working without changes.
    Resources are expected to use one prefix or the other: if no resource matches the `dextinity.com` labels, the `comet-dxp.com` ones are used instead.

    **Example**

    ```yaml
    metadata:
        annotations:
            dextinity.com/label: "Demo Cron Job"
            dextinity.com/content-scope: '{ "domain": "main", "language": "en" }'
    ```

### Patch Changes

## 9.5.0

### Minor Changes

- 4eadaf5: Deprecate `FilesService.calculateDominantColor`

    Computing the dominant color of an image was the only part of `FilesService` that used imgproxy. It moved to an internal service that `DamImagesModule` provides, so file handling no longer depends on imgproxy.

    `FilesService.calculateDominantColor` returns the color when `DamImagesModule` is registered, and `undefined` when it is not.

- 4eadaf5: Split `DamModule` into composable sub-modules

    `DamModule` is now a facade composing four sub-modules: `DamFilesModule` (file and folder storage, upload and serving), `DamImagesModule` (image scaling via imgproxy, dominant color), `DamBlocksModule` (block transformers) and `DamDependentsModule` (the `dependents` field on `DamFile`). `DamModule.register()` keeps its signature and still composes all four.

    `DamModule` and its sub-modules now throw when they are registered more than once in the same process. A second registration would mount the DAM routes twice and add the `dependents` field to the file type again, so it never worked as intended.

    Projects that only need DAM file upload and storage can register `DamFilesModule` on its own, without `ImgproxyModule` and without `DependenciesModule`:

    ```ts
    DamFilesModule.register({ damConfig, Scope: DamScope, File: DamFile, Folder: DamFolder });
    ```

    In that setup, `FilesService` receives no dominant color calculator, so uploads skip the color and `FilesService.calculateDominantColor` returns `undefined`.

## 9.4.0

### Patch Changes

- 0dac371: Keep the list nesting when migrating Draft.js content to TipTap

    The `migrateFromDraftJs` option of `createTipTapRichTextBlock` ignored the `depth` of Draft.js list items, so nested lists were flattened into a single list. The migration now converts the `depth` into nested TipTap lists.

    Nesting is limited by the block's `listLevelMax` option: list items that are indented deeper are placed on the deepest allowed level instead of being dropped.

- 14d481e: Keep the text block type when the Draft.js → TipTap migration maps a block type to a `textBlockStyle`

    A Draft.js block type listed in `migrateFromDraftJs.textBlockStyleMap` was always converted to a paragraph, so a `header-two` block mapped to a `headline450` style lost its heading tag and was rendered with whatever tag the style defaults to. Mapped header types now keep their heading level and only receive the mapped `textBlockStyle`.

    For custom Draft.js block types that were rendered as a heading (e.g. a `headline450` block type rendered as `<h2>`), the target text block type can now be set explicitly by passing an object instead of a style name:

    **Example**

    ```ts
    createTipTapRichTextBlock({
        textBlockStyles: [{ name: "headline450", appliesTo: ["heading-2"] }],
        migrateFromDraftJs: {
            textBlockStyleMap: { headline450: { textBlockType: "heading-2", textBlockStyle: "headline450" } },
        },
    });
    ```

    `textBlockType` accepts `paragraph` and `heading-1` … `heading-6`, and both properties are optional.

- 8c6be74: Improve performance of the `contentScopesCount` field when querying the users list

    When resolving `contentScopesCount` for a list of users, the available content scopes were recomputed (and deduplicated) once per row. They are now resolved a single time per request through a request-scoped `DataLoader`, which noticeably speeds up the users list when many content scopes are configured.

## 9.3.0

### Minor Changes

- 924b66c: Add `underline` support to `createTipTapRichTextBlock`

    The `underline` inline style is now part of the `supports` list and can be toggled via a new toolbar button. The underline mark is validated by the API, rendered as `<u>` by `renderTipTapRichText`, and the DraftJS migration maps the `UNDERLINE` inline style to it when supported. Per default it is disabled, pass a `supports` list with `underline` to enable it.

### Patch Changes

- a8e8f02: Export `DamFileAiContentType` enum

## 9.2.2

### Patch Changes

- d1022e2: Improve performance of the `block_index_dependencies` materialized view refresh

    Resolve the `EntityInfo` of the root and target entity once over the union of all root blocks, instead of joining `EntityInfo` inside each root block's `SELECT`. Previously the `EntityInfo` view (a `UNION` over every entity, including a recursive DAM folder-path CTE) was re-evaluated once per root block, which dominated the refresh cost on large datasets. The refreshed view's columns and contents are unchanged.

- a2515ce: Add timing and outcome logs to the `refreshBlockIndexViews` command

    The command now logs how long the refresh took and whether a refresh was actually performed or skipped because the block index views were still fresh enough.

## 9.2.1

## 9.2.0

### Minor Changes

- ee0bf93: Add AI content disclosure for DAM assets (EU AI Act, Article 50)

    Editors can mark a DAM asset as **AI generated** or **AI modified** in the file settings. When such an asset is published, the site renders the official EU AI-content label and merges the disclosure into the media element's accessible name, so screen-reader users learn which asset is AI.

    **API**

    New `aiContentType` field (`Generated` | `Modified`) on DAM files, exposed through the `PixelImage` and `DamVideo` blocks.

    **Admin**

    New "AI content" field in the DAM file settings, shown for image, video and audio assets only (other file types cannot constitute a deep fake).

    **Site**

    `PixelImageBlock` and `DamVideoBlock` render the disclosure automatically for marked assets. Both accept props to customize it:
    - `aiContentDisclosureProps` — override the badge.
    - `customAiContentDisclosure` — render your own disclosure, or `null` for none.
    - `aiContentAltTextPrefixLabels` — localize the accessible-name prefix (defaults to English).

    `@comet/site-react` also exports the `AiContentDisclosure` badge and the `getAiContentAltTextWithPrefix` helper.

- 8d46a98: Remove special handling that excluded DAM URLs from the access log

    Previously, requests to DAM routes were excluded from the access log. They are now logged like any other HTTP request.

### Patch Changes

- 3c28742: Prevent `pg_advisory_xact_lock` query spam when refreshing block index dependencies

    `DependenciesService.refreshViews()` runs once per resolved `dependents`/`dependencies` field, so a single view (e.g. the DAM "Usages" column) triggers many parallel refreshes. When the last refresh was older than 15 minutes (or none existed), each took the blocking lock path and piled up waiting, each holding a database connection. This could exhaust the connection pool and surface as `Knex: Timeout acquiring a connection` errors.

    Parallel refreshes within a process are now deduplicated into a single in-flight refresh, so at most one advisory lock is taken per instance, while the cross-instance advisory lock still prevents concurrent `REFRESH MATERIALIZED VIEW` runs.

## 9.1.1

## 9.1.0

### Minor Changes

- 319f5b8: Allow filtering, searching and sorting warnings by name, info and type

    The warnings data grid now supports filtering and full-text searching by the related entity's name and secondary information, filtering by type, and sorting by name and type.

    On the API, the `WarningFilter` gains `name` and `secondaryInformation` fields and `WarningSortField` gains a `name` value. The related entity's name and secondary information are resolved by joining the `EntityInfo` view, while the type is read from the warning's `sourceInfo`. The view is only joined when a query actually references name or info. A migration adds an index on the `EntityInfo` join keys to keep that join fast.

## 9.0.1

## 9.0.0

### Major Changes

- 8c2fdde: Add filtering and sorting to `DependenciesList` and `DependentsList`

    Users can now filter dependencies/dependents by name, type, secondary information, and visibility, and sort by all columns. A default filter shows only visible items. The `GqlFilter` type is now exported from `@comet/admin`.

    **Breaking changes:**

    **`@comet/cms-api`:** `DependencyFilter.targetGraphqlObjectType` and `DependentFilter.rootGraphqlObjectType` changed from `string` to `StringFilter`. Update any code passing a plain string to use `{ equal: "..." }` instead.

    **`@comet/cms-api`:** `DependenciesService.getDependents()` and `getDependencies()` consolidated the `filter`, `paginationArgs`, and `options` parameters into a single `options` object. If you call these methods directly, merge the arguments:

    ```ts
    // Before
    service.getDependents(target, filter, { offset, limit }, { forceRefresh, sort });

    // After
    service.getDependents(target, { filter, offset, limit, forceRefresh, sort });
    ```

    **`@comet/cms-admin`:** The GQL queries passed to `DependenciesList` and `DependentsList` must now accept `$filter` and `$sort` variables and forward them to the `dependencies`/`dependents` field. Update your queries as follows:

    ```graphql
    # DependentsList
    query MyDependents($id: ID!, $offset: Int!, $limit: Int!, $forceRefresh: Boolean = false, $filter: DependentFilter, $sort: [DependencySort!]) {
        item: myEntity(id: $id) {
            id
            dependents(offset: $offset, limit: $limit, forceRefresh: $forceRefresh, filter: $filter, sort: $sort) {
                nodes {
                    rootGraphqlObjectType
                    rootId
                    rootColumnName
                    jsonPath
                    name
                    secondaryInformation
                    visible
                }
                totalCount
            }
        }
    }

    # DependenciesList
    query MyDependencies($id: ID!, $offset: Int!, $limit: Int!, $forceRefresh: Boolean = false, $filter: DependencyFilter, $sort: [DependencySort!]) {
        item: myEntity(id: $id) {
            id
            dependencies(offset: $offset, limit: $limit, forceRefresh: $forceRefresh, filter: $filter, sort: $sort) {
                nodes {
                    targetGraphqlObjectType
                    targetId
                    rootColumnName
                    jsonPath
                    name
                    secondaryInformation
                    visible
                }
                totalCount
            }
        }
    }
    ```

- 0e7d7e9: Import blob storage backends dynamically

    `BlobStorageAzureConfig`, `BlobStorageAzureStorage`, `BlobStorageFileConfig`, and `BlobStorageFileStorage` are no longer exported from `@comet/cms-api` as they are now loaded dynamically based on the configured driver. Only the relevant backend class is imported, which avoids loading unused optional dependencies (e.g., `@azure/storage-blob` or `aws-sdk`).

- 3f3da52: Switch to SQL-based entity info system

    The `@EntityInfo` decorator now accepts a field-path-based object or a raw SQL string instead of a TypeScript function or service class.
    This enables efficient SQL-level filtering and sorting of dependencies and warnings based on entity info.

    **Breaking changes:**
    - `@EntityInfo` decorator API changed: now accepts `{ name, secondaryInformation?, visible? }` with dot-notation field paths, or a raw SQL string
    - `EntityInfoServiceInterface` has been removed from exports
    - `PageTreeNodeDocumentEntityInfoService` has been removed; `@EntityInfo` on `Page`, `Link`, and similar document entities is no longer needed
    - `block_index_dependencies` view exposes two new columns `blockVisible` and `entityVisible`; `visible` is now their logical AND (previously only reflected block-level visibility)
    - `block_index_dependencies` view now includes `rootName`, `rootSecondaryInformation`, `targetName`, and `targetSecondaryInformation` columns from `EntityInfo`, removing the need for a runtime JOIN when querying dependencies/dependents

- 962a320: Remove `importDamFileByDownload` mutation
- 2ea835c: Rename `RedirectSourceTypeValues` to `RedirectSourceType`
- 171c335: Redirects: add `domain` source type

    To fully support domain redirects, additional handling is required in the site middleware.

### Minor Changes

- f1a473a: Allow `AffectedScope` to return multiple scopes

    The `argsToScope` function can now return `ContentScope[]` in addition to a single `ContentScope`. When multiple scopes are returned, the user must have access to all of them (AND relationship).

    ```ts
    @AffectedScope((args: MyArgs) => [{ domain: args.fromDomain }, { domain: args.toDomain }])
    ```

- 8954d64: Add `findUser` / `findUserOrThrow` (and `findUserForLogin` / `findUserForLoginOrThrow`) to `UserPermissionsUserServiceInterface`

    The throwing `getUser` and `getUserForLogin` methods on `UserPermissionsUserServiceInterface` are now deprecated in favor of paired find methods:
    - `findUser(id): Promise<User | null>` / `findUserOrThrow(id): Promise<User>`
    - `findUserForLogin(id): Promise<User | null>` / `findUserForLoginOrThrow(id): Promise<User>`

    This lets consumers opt into a non-throwing path without wrapping lookups in `try`/`catch`. Existing implementations that only define `getUser` / `getUserForLogin` continue to work; the service falls back to them.

    **Example**

    ```ts
    export class UserService implements UserPermissionsUserServiceInterface {
        async findUser(id: string): Promise<User | null> {
            return this.users.find((user) => user.id === id) ?? null;
        }

        async findUserOrThrow(id: string): Promise<User> {
            const user = await this.findUser(id);
            if (!user) {
                throw new Error(`User not found: ${id}`);
            }
            return user;
        }

        // ...
    }
    ```

- 4c1aeb2: Add `noFollow` option to `ExternalLinkBlock`

    Editors can now mark an external link as `nofollow` via a new checkbox in the admin form. When enabled, the rendered `<a>` tag receives `rel="nofollow"`. Existing links are unaffected by an automatic block-data migration that sets `noFollow` to `false`.

- 67938b2: Filter `myFullTextSearch` results by the entity's required permission

    The `requiredPermission` of an entity (declared via the `@RequiredPermission` decorator) is now included in both the `EntityInfo` and `EntityInfoFullText` SQL views.

    The `myFullTextSearch` query (formerly `fullTextSearch`) filters results based on the current user's permissions, only returning entities where the user has the required permission. Entries without a required permission are excluded from results, as the permission cannot be determined. The `my` prefix reflects that the query operates on the current user and only returns entities the user is allowed to see.

    **Example usage:**

    ```ts
    @EntityInfo<Product>({
        name: "title",
        secondaryInformation: "category.name",
        visible: { status: { $eq: ProductStatus.Published } },
        fullText: "fullText",
    })
    @RequiredPermission("products")
    @ObjectType()
    @Entity()
    export class Product {
        // ...
    }
    ```

- c0cee12: Add `placeholders` option to `createTipTapRichTextBlock` that allows inserting pre-defined placeholder tokens into the rich text editor. Placeholders are rendered as non-editable chips and can only be removed as a whole unit.
- 7fbe2a7: Add `allowPageDelete` option to disable deletion of pages in the PageTree. When set to `false`, the delete option is hidden in the Admin UI and the API blocks deletion attempts.
- 54f57dd: Support loading data for child blocks embedded in rich text content in `recursivelyLoadBlockData`

    Child blocks embedded in a `createTipTapRichTextBlock` rich text block (stored as `cmsBlock`/`cmsInlineBlock` nodes) are now traversed by `recursivelyLoadBlockData`, so their registered block loaders run just like for any other nested block. This allows rich text child blocks to load additional data (e.g. via a GraphQL query) without relying on a `BlockTransformerService` on the API side.

    To support this, the `tipTapContent` field of a `createTipTapRichTextBlock` block is now declared with a dedicated `TipTapRichTextBlock` block meta kind (instead of `Json`) that carries the configured child blocks. The block loader uses this kind to detect rich text content instead of inspecting arbitrary `Json` fields.

    Also re-exported from `@comet/site-nextjs`.

- a50793a: Add `listFiles` method to `BlobStorageBackendService`
- cac2b3b: Add fullText query support for PageTree (pageTreeFullTextSearch query)

    To enable add a fullText column for a PageTree document (Page or others):

    ```ts
    @Index({ type: "fulltext" })
    @Property<Page>({ nullable: true, type: new FullTextType(), onUpdate: (page) => blockToMikroOrmFullText(page.content) })
    searchableContent?: string;
    ```

    and enable fullText option for PageTreeModule

- 9d5f045: Add a `urlTemplate` field resolver to `FileImagesResolver`
- c6703db: Add `ids` filter to `damFilesList`

    `FileFilterInput` now accepts an optional `ids: [ID!]` to restrict the result set to specific files. Useful for batch-loading a known selection (e.g. after a multi-file picker confirms) in a single request.

- b0ceb9c: Export `IsLinkTarget` validator
- 127a492: Add TipTapRichTextBlock as an alternative to RichTextBlock
- 1b37655: Add scope support to `myFullTextSearch`

    The `EntityInfoFullText` view now includes a `scopes` column, and the `myFullTextSearch` query accepts an optional `scope` argument to restrict results to a single content scope.

    The scopes are derived from either a `scope` property on the entity (simple case) or the `@ScopedEntity` decorator. To support building the scopes in SQL, `@ScopedEntity` accepts a new declarative, SQL-convertible variant in addition to the existing callback/service:

    ```ts
    // Field path to the scope object (an embeddable)
    @ScopedEntity("company.scope")

    // Object mapping scope properties to field paths
    @ScopedEntity({ companyId: "company.id" })

    // Multiple scopes
    @ScopedEntity(["company.scope", "otherCompany.scope"])
    ```

    The existing callback and service variants keep working everywhere `@ScopedEntity` is used (e.g. the auth guard). They cannot be converted to SQL, so an entity that is part of the full-text index must use the declarative variant (or have a `scope` property) — otherwise creating the `EntityInfoFullText` view throws.

- 70a77db: Reuse `@RequiredPermission` from entity in resolver permissions

    The `UserPermissionsGuard` now falls back to the entity's `@RequiredPermission` decorator when no permission is explicitly set on the resolver. The entity is resolved from the `@Resolver(() => Entity)` decorator.

    Additionally, the CRUD generator no longer emits `@RequiredPermission` on generated resolvers if the entity already has `@RequiredPermission` set. This avoids redundant permission declarations.

- 8498a7c: Export `EntityInfoObject`, `EntityInfoFullTextObject` and `PaginatedEntityInfo`

    This allows building custom full-text search resolvers (for example a public, permission-independent site search) that reuse the existing full-text search views and re-use the `entityInfo` relation to return name and secondary information.

- 8ad9dd8: Add support for deleting multiple redirects in the grid
- bc57b4a: Add support for child blocks in `createTipTapRichTextBlock`

    Child blocks can now be embedded into the TipTap rich text editor, similar to the existing link feature. Configure the supported blocks via the new `childBlocks` option (both admin and API): a record keyed by a stable key, where each entry is `{ block, display }`. `display` is either `"block"` (a standalone block element on its own line) or `"inline"` (rendered inline within the surrounding text). A "+" button in the toolbar opens a menu listing the configured child blocks. Selecting one opens a dialog with the block's Admin component; on confirmation, the block is inserted into the editor as a non-editable preview that can be edited (by clicking it) or removed.

    **Example**

    ```tsx
    createTipTapRichTextBlock({
        childBlocks: { productPrice: { block: ProductPriceBlock, display: "inline" } },
    });
    ```

- 2fe9d4b: Add support for translating page and document content

    Content translation can now be applied to entire documents at once, in addition to the existing field-level translation.

    **Setup**

    Wrap the application with `AzureAiTranslatorProvider` (supports `batchTranslate` automatically):

    ```tsx
    <AzureAiTranslatorProvider enabled showApplyTranslationDialog>
        {children}
    </AzureAiTranslatorProvider>
    ```

    **Making a document type translatable**

    Add `createDocumentTranslationMethods` and the `TranslatableInterface` type to the document definition:

    ```tsx
    import { createDocumentTranslationMethods, type TranslatableInterface } from "@comet/cms-admin";

    const rootBlocks = {
        content: PageContentBlock,
        seo: SeoBlock,
    };

    export const Page: DocumentInterface & TranslatableInterface & DependencyInterface = {
        // ...existing config
        ...createDocumentRootBlocksMethods(rootBlocks),
        ...createDocumentTranslationMethods(rootBlocks),
    };
    ```

    **Adding translate action to the edit page**

    `createUsePage` now returns a `translateContent` function. Use it with `TranslateContentMenuItem` inside a `CrudMoreActionsMenu`:

    ```tsx
    const { translateContent /* ...other fields */ } = usePage({ pageId: id });

    <CrudMoreActionsMenu overallActions={[<TranslateContentMenuItem translateContent={translateContent} />]} />;
    ```

    **Page tree integration**

    The page tree context menu and bulk action toolbar automatically show a "Translate" action for pages. This translates the page name, slug, and document content.

- dd51208: Update TypeScript compilation target to ES2023 and lib to ES2023 to match the required Node.js v22

### Patch Changes

- fa5c7a4: Fix `FileField` breaking image block selection

    The `DamFileFieldFile` fragment lost the image dimensions (`width`, `height`, `cropArea`) needed by `DamImageBlock`/`PixelImageBlock`. Selecting an image inside an image block crashed because those fields were missing. Restored them on the fragment.

    Composing the fragment into a parent collection (e.g. a many-to-many to `DamFile`) exposed a Mikro-ORM gotcha: `Collection.loadItems()` does not honor `eager: true`, so each loaded `DamFile` had an uninitialized `image` Reference and GraphQL threw `Cannot return null for non-nullable field DamFileImage.width`. Added an `image` `@ResolveField` on `FilesResolver` that initializes the Reference if needed, so consumers don't have to remember to populate it.

- f6a2932: Fix `MODULE_NOT_FOUND` errors caused by extensionless deep imports of `@nestjs/graphql` internals. `@nestjs/graphql` 13.3.0 tightened its `exports` map so that the `"./*": "./*"` pattern no longer maps to `.js` automatically. All deep imports of `@nestjs/graphql` internals now use explicit `.js` extensions.
- 35e9e0d: Fix copying the home page creating a second page with the slug `home`

    Previously, copying the home page produced a second page with the slug `home`, after which none of the home pages could be deleted (deleting a page with the slug `home` is forbidden). The copy now receives a different slug if the target scope already has a home page, and keeps `home` only when there is none yet.

- 91f4a9f: Fix DAM file listing failing for files larger than ~2 GB

    The `size` field of `DamFile` and `FileUpload` was exposed as a GraphQL `Int`, which can only represent 32-bit signed integers (max ~2.1 GB). Files exceeding this size (e.g. large videos) caused the GraphQL response to fail with `Int cannot represent non 32-bit signed integer value`, breaking the DAM file list and the "Select files from DAM" dialog. The field is now exposed as `BigInt`, which represents the full range of file sizes stored in the database (`bigint`).

- 6b7adc7: Fix `damFilesList` returning no files in subfolders when filtering by `ids`

    `damFilesList` implicitly constrains to the scope root when no `folderId` is passed. The constraint already had an escape hatch for `filter.searchText`; the same now applies to `filter.ids`. Resolving a selection via `filter: { ids: ... }` returns all matching files regardless of which folder they live in, which unblocks the admin `FileField` multi-select for files in subfolders.

- 31d9296: Fix duplicate TipTap `'link'` extension warning by explicitly disabling StarterKit's built-in Link extension

    StarterKit (v3+) includes `@tiptap/extension-link` by default. Since we register our own `CmsLink` mark (also named `"link"`), this caused a "Duplicate extension names found: ['link']" warning. Setting `link: false` in `StarterKit.configure()` resolves this.

- 19a0528: Fix `MailerLogStatus` GQL enum name (was incorrectly registered as `WarningStatus`)
- 71dce06: Support sorting folders by size (child count) in `FoldersService`
- f162fa5: Fix `AzureOpenAiContentGenerationService` for newer GPT models

    We still used the deprecated `max_tokens` that isn't supported anymore by newer models.
    Replaced it with the newer `max_completion_tokens`.

- 1ad7de3: Return null in `getNodeByPath` when path is `/home` to prevent the home page from being returned for that path (results in 404)
- affbb11: Load `jsdom` lazily for SVG validation

    `jsdom` (~90 MB resident) was imported and instantiated at module load time, so importing anything from `@comet/cms-api` pulled it into memory even when no SVG was ever validated. It's now loaded on the first SVG validation instead, reducing the package's base memory footprint.

- fad0167: Load `@kubernetes/client-node` lazily in `KubernetesService`

    `@kubernetes/client-node` (~85 MB resident) was statically imported, so importing anything from `@comet/cms-api` pulled it into memory even for projects that don't use the Kubernetes-based builds feature. The runtime parts of the client are now required lazily when `KubernetesService` actually connects to a cluster, reducing the package's base memory footprint.

- 6793853: Load `openai` lazily in `AzureOpenAiContentGenerationService`

    The `openai` client was statically imported, so importing anything from `@comet/cms-api` pulled it into memory even when the content-generation feature was disabled. It's now required lazily when a client is actually created, reducing the package's base memory footprint.

- a2c2eb5: Log the reason when a permission check denies access

    `AbstractAccessControlService.isEqualOrMorePermissions` now emits a NestJS `Logger.debug` line identifying the missing permission or content scope whenever it returns `false`. The `impersonationAllowed` resolver field additionally logs when a user attempts to impersonate themselves.

- 802b0b8: Remove `sharp` dependency by parsing the dominant color directly from the 1x1 PNG produced by imgproxy
- 8bf0e5b: Remove unused `ts-morph` dependency
- ac59b62: Validate uploaded SVGs with `DOMPurify` (backed by `jsdom`) instead of the custom XML-based check

    The previous implementation parsed SVGs with `fast-xml-parser` and applied a hand-written allow/deny list to reject scripts, event handlers and unsafe links.
    SVGs are now sanitized with the vetted `DOMPurify` library and rejected when it has to strip any tags or attributes, providing more robust protection against XSS vectors in uploaded SVGs.

    The `role` attribute and the `<use>` element are allowed, since they're commonly used in valid SVGs. `<use>` is restricted to same-document fragment references (e.g. `href="#id"`); references to external resources are rejected to prevent XSS/SSRF.

- 8722deb: Upgrade `file-type` dependency from v16 to v21

## 9.0.0-beta.6

### Minor Changes

- f1a473a: Allow `AffectedScope` to return multiple scopes

    The `argsToScope` function can now return `ContentScope[]` in addition to a single `ContentScope`. When multiple scopes are returned, the user must have access to all of them (AND relationship).

    ```ts
    @AffectedScope((args: MyArgs) => [{ domain: args.fromDomain }, { domain: args.toDomain }])
    ```

- 8954d64: Add `findUser` / `findUserOrThrow` (and `findUserForLogin` / `findUserForLoginOrThrow`) to `UserPermissionsUserServiceInterface`

    The throwing `getUser` and `getUserForLogin` methods on `UserPermissionsUserServiceInterface` are now deprecated in favor of paired find methods:
    - `findUser(id): Promise<User | null>` / `findUserOrThrow(id): Promise<User>`
    - `findUserForLogin(id): Promise<User | null>` / `findUserForLoginOrThrow(id): Promise<User>`

    This lets consumers opt into a non-throwing path without wrapping lookups in `try`/`catch`. Existing implementations that only define `getUser` / `getUserForLogin` continue to work; the service falls back to them.

    **Example**

    ```ts
    export class UserService implements UserPermissionsUserServiceInterface {
        async findUser(id: string): Promise<User | null> {
            return this.users.find((user) => user.id === id) ?? null;
        }

        async findUserOrThrow(id: string): Promise<User> {
            const user = await this.findUser(id);
            if (!user) {
                throw new Error(`User not found: ${id}`);
            }
            return user;
        }

        // ...
    }
    ```

- 4c1aeb2: Add `noFollow` option to `ExternalLinkBlock`

    Editors can now mark an external link as `nofollow` via a new checkbox in the admin form. When enabled, the rendered `<a>` tag receives `rel="nofollow"`. Existing links are unaffected by an automatic block-data migration that sets `noFollow` to `false`.

- 67938b2: Filter `myFullTextSearch` results by the entity's required permission

    The `requiredPermission` of an entity (declared via the `@RequiredPermission` decorator) is now included in both the `EntityInfo` and `EntityInfoFullText` SQL views.

    The `myFullTextSearch` query (formerly `fullTextSearch`) filters results based on the current user's permissions, only returning entities where the user has the required permission. Entries without a required permission are excluded from results, as the permission cannot be determined. The `my` prefix reflects that the query operates on the current user and only returns entities the user is allowed to see.

    **Example usage:**

    ```ts
    @EntityInfo<Product>({
        name: "title",
        secondaryInformation: "category.name",
        visible: { status: { $eq: ProductStatus.Published } },
        fullText: "fullText",
    })
    @RequiredPermission("products")
    @ObjectType()
    @Entity()
    export class Product {
        // ...
    }
    ```

- 7fbe2a7: Add `allowPageDelete` option to disable deletion of pages in the PageTree. When set to `false`, the delete option is hidden in the Admin UI and the API blocks deletion attempts.
- 1b37655: Add scope support to `myFullTextSearch`

    The `EntityInfoFullText` view now includes a `scopes` column, and the `myFullTextSearch` query accepts an optional `scope` argument to restrict results to a single content scope.

    The scopes are derived from either a `scope` property on the entity (simple case) or the `@ScopedEntity` decorator. To support building the scopes in SQL, `@ScopedEntity` accepts a new declarative, SQL-convertible variant in addition to the existing callback/service:

    ```ts
    // Field path to the scope object (an embeddable)
    @ScopedEntity("company.scope")

    // Object mapping scope properties to field paths
    @ScopedEntity({ companyId: "company.id" })

    // Multiple scopes
    @ScopedEntity(["company.scope", "otherCompany.scope"])
    ```

    The existing callback and service variants keep working everywhere `@ScopedEntity` is used (e.g. the auth guard). They cannot be converted to SQL, so an entity that is part of the full-text index must use the declarative variant (or have a `scope` property) — otherwise creating the `EntityInfoFullText` view throws.

- 70a77db: Reuse `@RequiredPermission` from entity in resolver permissions

    The `UserPermissionsGuard` now falls back to the entity's `@RequiredPermission` decorator when no permission is explicitly set on the resolver. The entity is resolved from the `@Resolver(() => Entity)` decorator.

    Additionally, the CRUD generator no longer emits `@RequiredPermission` on generated resolvers if the entity already has `@RequiredPermission` set. This avoids redundant permission declarations.

- 8498a7c: Export `EntityInfoObject`, `EntityInfoFullTextObject` and `PaginatedEntityInfo`

    This allows building custom full-text search resolvers (for example a public, permission-independent site search) that reuse the existing full-text search views and re-use the `entityInfo` relation to return name and secondary information.

### Patch Changes

- 35e9e0d: Fix copying the home page creating a second page with the slug `home`

    Previously, copying the home page produced a second page with the slug `home`, after which none of the home pages could be deleted (deleting a page with the slug `home` is forbidden). The copy now receives a different slug if the target scope already has a home page, and keeps `home` only when there is none yet.

- 91f4a9f: Fix DAM file listing failing for files larger than ~2 GB

    The `size` field of `DamFile` and `FileUpload` was exposed as a GraphQL `Int`, which can only represent 32-bit signed integers (max ~2.1 GB). Files exceeding this size (e.g. large videos) caused the GraphQL response to fail with `Int cannot represent non 32-bit signed integer value`, breaking the DAM file list and the "Select files from DAM" dialog. The field is now exposed as `BigInt`, which represents the full range of file sizes stored in the database (`bigint`).

- affbb11: Load `jsdom` lazily for SVG validation

    `jsdom` (~90 MB resident) was imported and instantiated at module load time, so importing anything from `@comet/cms-api` pulled it into memory even when no SVG was ever validated. It's now loaded on the first SVG validation instead, reducing the package's base memory footprint.

- fad0167: Load `@kubernetes/client-node` lazily in `KubernetesService`

    `@kubernetes/client-node` (~85 MB resident) was statically imported, so importing anything from `@comet/cms-api` pulled it into memory even for projects that don't use the Kubernetes-based builds feature. The runtime parts of the client are now required lazily when `KubernetesService` actually connects to a cluster, reducing the package's base memory footprint.

- 6793853: Load `openai` lazily in `AzureOpenAiContentGenerationService`

    The `openai` client was statically imported, so importing anything from `@comet/cms-api` pulled it into memory even when the content-generation feature was disabled. It's now required lazily when a client is actually created, reducing the package's base memory footprint.

- ac59b62: Validate uploaded SVGs with `DOMPurify` (backed by `jsdom`) instead of the custom XML-based check

    The previous implementation parsed SVGs with `fast-xml-parser` and applied a hand-written allow/deny list to reject scripts, event handlers and unsafe links.
    SVGs are now sanitized with the vetted `DOMPurify` library and rejected when it has to strip any tags or attributes, providing more robust protection against XSS vectors in uploaded SVGs.

    The `role` attribute and the `<use>` element are allowed, since they're commonly used in valid SVGs. `<use>` is restricted to same-document fragment references (e.g. `href="#id"`); references to external resources are rejected to prevent XSS/SSRF.

## 9.0.0-beta.5

### Minor Changes

- c0cee12: Add `placeholders` option to `createTipTapRichTextBlock` that allows inserting pre-defined placeholder tokens into the rich text editor. Placeholders are rendered as non-editable chips and can only be removed as a whole unit.
- 9d5f045: Add a `urlTemplate` field resolver to `FileImagesResolver`
- b0ceb9c: Export `IsLinkTarget` validator
- 8ad9dd8: Add support for deleting multiple redirects in the grid

### Patch Changes

- 6b7adc7: Fix `damFilesList` returning no files in subfolders when filtering by `ids`

    `damFilesList` implicitly constrains to the scope root when no `folderId` is passed. The constraint already had an escape hatch for `filter.searchText`; the same now applies to `filter.ids`. Resolving a selection via `filter: { ids: ... }` returns all matching files regardless of which folder they live in, which unblocks the admin `FileField` multi-select for files in subfolders.

- a2c2eb5: Log the reason when a permission check denies access

    `AbstractAccessControlService.isEqualOrMorePermissions` now emits a NestJS `Logger.debug` line identifying the missing permission or content scope whenever it returns `false`. The `impersonationAllowed` resolver field additionally logs when a user attempts to impersonate themselves.

## 9.0.0-beta.4

### Minor Changes

- c6703db: Add `ids` filter to `damFilesList`

    `FileFilterInput` now accepts an optional `ids: [ID!]` to restrict the result set to specific files. Useful for batch-loading a known selection (e.g. after a multi-file picker confirms) in a single request.

- 127a492: Add TipTapRichTextBlock as an alternative to RichTextBlock
- 2fe9d4b: Add support for translating page and document content

    Content translation can now be applied to entire documents at once, in addition to the existing field-level translation.

    **Setup**

    Wrap the application with `AzureAiTranslatorProvider` (supports `batchTranslate` automatically):

    ```tsx
    <AzureAiTranslatorProvider enabled showApplyTranslationDialog>
        {children}
    </AzureAiTranslatorProvider>
    ```

    **Making a document type translatable**

    Add `createDocumentTranslationMethods` and the `TranslatableInterface` type to the document definition:

    ```tsx
    import { createDocumentTranslationMethods, type TranslatableInterface } from "@comet/cms-admin";

    const rootBlocks = {
        content: PageContentBlock,
        seo: SeoBlock,
    };

    export const Page: DocumentInterface & TranslatableInterface & DependencyInterface = {
        // ...existing config
        ...createDocumentRootBlocksMethods(rootBlocks),
        ...createDocumentTranslationMethods(rootBlocks),
    };
    ```

    **Adding translate action to the edit page**

    `createUsePage` now returns a `translateContent` function. Use it with `TranslateContentMenuItem` inside a `CrudMoreActionsMenu`:

    ```tsx
    const { translateContent /* ...other fields */ } = usePage({ pageId: id });

    <CrudMoreActionsMenu overallActions={[<TranslateContentMenuItem translateContent={translateContent} />]} />;
    ```

    **Page tree integration**

    The page tree context menu and bulk action toolbar automatically show a "Translate" action for pages. This translates the page name, slug, and document content.

### Patch Changes

- fa5c7a4: Fix `FileField` breaking image block selection

    The `DamFileFieldFile` fragment lost the image dimensions (`width`, `height`, `cropArea`) needed by `DamImageBlock`/`PixelImageBlock`. Selecting an image inside an image block crashed because those fields were missing. Restored them on the fragment.

    Composing the fragment into a parent collection (e.g. a many-to-many to `DamFile`) exposed a Mikro-ORM gotcha: `Collection.loadItems()` does not honor `eager: true`, so each loaded `DamFile` had an uninitialized `image` Reference and GraphQL threw `Cannot return null for non-nullable field DamFileImage.width`. Added an `image` `@ResolveField` on `FilesResolver` that initializes the Reference if needed, so consumers don't have to remember to populate it.

- 31d9296: Fix duplicate TipTap `'link'` extension warning by explicitly disabling StarterKit's built-in Link extension

    StarterKit (v3+) includes `@tiptap/extension-link` by default. Since we register our own `CmsLink` mark (also named `"link"`), this caused a "Duplicate extension names found: ['link']" warning. Setting `link: false` in `StarterKit.configure()` resolves this.

## 9.0.0-beta.3

### Major Changes

- 0e7d7e9: Import blob storage backends dynamically

    `BlobStorageAzureConfig`, `BlobStorageAzureStorage`, `BlobStorageFileConfig`, and `BlobStorageFileStorage` are no longer exported from `@comet/cms-api` as they are now loaded dynamically based on the configured driver. Only the relevant backend class is imported, which avoids loading unused optional dependencies (e.g., `@azure/storage-blob` or `aws-sdk`).

- 962a320: Remove `importDamFileByDownload` mutation
- 2ea835c: Rename `RedirectSourceTypeValues` to `RedirectSourceType`

### Minor Changes

- a50793a: Add `listFiles` method to `BlobStorageBackendService`
- cac2b3b: Add fullText query support for PageTree (pageTreeFullTextSearch query)

    To enable add a fullText column for a PageTree document (Page or others):

    ```ts
    @Index({ type: "fulltext" })
    @Property<Page>({ nullable: true, type: new FullTextType(), onUpdate: (page) => blockToMikroOrmFullText(page.content) })
    searchableContent?: string;
    ```

    and enable fullText option for PageTreeModule

- dd51208: Update TypeScript compilation target to ES2023 and lib to ES2023 to match the required Node.js v22

### Patch Changes

- f6a2932: Fix `MODULE_NOT_FOUND` errors caused by extensionless deep imports of `@nestjs/graphql` internals. `@nestjs/graphql` 13.3.0 tightened its `exports` map so that the `"./*": "./*"` pattern no longer maps to `.js` automatically. All deep imports of `@nestjs/graphql` internals now use explicit `.js` extensions.
- 71dce06: Support sorting folders by size (child count) in `FoldersService`
- 802b0b8: Remove `sharp` dependency by parsing the dominant color directly from the 1x1 PNG produced by imgproxy
- 8bf0e5b: Remove unused `ts-morph` dependency
- 8722deb: Upgrade `file-type` dependency from v16 to v21

## 9.0.0-beta.2

### Patch Changes

- 1ad7de3: Return null in `getNodeByPath` when path is `/home` to prevent the home page from being returned for that path (results in 404)

## 9.0.0-beta.1

### Major Changes

- 8c2fdde: Add filtering and sorting to `DependenciesList` and `DependentsList`

    Users can now filter dependencies/dependents by name, type, secondary information, and visibility, and sort by all columns. A default filter shows only visible items. The `GqlFilter` type is now exported from `@comet/admin`.

    **Breaking changes:**

    **`@comet/cms-api`:** `DependencyFilter.targetGraphqlObjectType` and `DependentFilter.rootGraphqlObjectType` changed from `string` to `StringFilter`. Update any code passing a plain string to use `{ equal: "..." }` instead.

    **`@comet/cms-api`:** `DependenciesService.getDependents()` and `getDependencies()` consolidated the `filter`, `paginationArgs`, and `options` parameters into a single `options` object. If you call these methods directly, merge the arguments:

    ```ts
    // Before
    service.getDependents(target, filter, { offset, limit }, { forceRefresh, sort });

    // After
    service.getDependents(target, { filter, offset, limit, forceRefresh, sort });
    ```

    **`@comet/cms-admin`:** The GQL queries passed to `DependenciesList` and `DependentsList` must now accept `$filter` and `$sort` variables and forward them to the `dependencies`/`dependents` field. Update your queries as follows:

    ```graphql
    # DependentsList
    query MyDependents($id: ID!, $offset: Int!, $limit: Int!, $forceRefresh: Boolean = false, $filter: DependentFilter, $sort: [DependencySort!]) {
        item: myEntity(id: $id) {
            id
            dependents(offset: $offset, limit: $limit, forceRefresh: $forceRefresh, filter: $filter, sort: $sort) {
                nodes {
                    rootGraphqlObjectType
                    rootId
                    rootColumnName
                    jsonPath
                    name
                    secondaryInformation
                    visible
                }
                totalCount
            }
        }
    }

    # DependenciesList
    query MyDependencies($id: ID!, $offset: Int!, $limit: Int!, $forceRefresh: Boolean = false, $filter: DependencyFilter, $sort: [DependencySort!]) {
        item: myEntity(id: $id) {
            id
            dependencies(offset: $offset, limit: $limit, forceRefresh: $forceRefresh, filter: $filter, sort: $sort) {
                nodes {
                    targetGraphqlObjectType
                    targetId
                    rootColumnName
                    jsonPath
                    name
                    secondaryInformation
                    visible
                }
                totalCount
            }
        }
    }
    ```

- 3f3da52: Switch to SQL-based entity info system

    The `@EntityInfo` decorator now accepts a field-path-based object or a raw SQL string instead of a TypeScript function or service class.
    This enables efficient SQL-level filtering and sorting of dependencies and warnings based on entity info.

    **Breaking changes:**
    - `@EntityInfo` decorator API changed: now accepts `{ name, secondaryInformation?, visible? }` with dot-notation field paths, or a raw SQL string
    - `EntityInfoServiceInterface` has been removed from exports
    - `PageTreeNodeDocumentEntityInfoService` has been removed; `@EntityInfo` on `Page`, `Link`, and similar document entities is no longer needed
    - `block_index_dependencies` view exposes two new columns `blockVisible` and `entityVisible`; `visible` is now their logical AND (previously only reflected block-level visibility)
    - `block_index_dependencies` view now includes `rootName`, `rootSecondaryInformation`, `targetName`, and `targetSecondaryInformation` columns from `EntityInfo`, removing the need for a runtime JOIN when querying dependencies/dependents

- 171c335: Redirects: add `domain` source type

    To fully support domain redirects, additional handling is required in the site middleware.

### Patch Changes

- 19a0528: Fix `MailerLogStatus` GQL enum name (was incorrectly registered as `WarningStatus`)
- f162fa5: Fix `AzureOpenAiContentGenerationService` for newer GPT models

    We still used the deprecated `max_tokens` that isn't supported anymore by newer models.
    Replaced it with the newer `max_completion_tokens`.

## 9.0.0-beta.0

## 8.20.0

### Minor Changes

- ed00704: Add `TableBlock` using the `createTableBlock()` factory

    The passed in `richText` block is used to edit the cell content.

    **Admin:**

    ```ts
    import { createTableBlock } from "@comet/cms-admin";
    import { RichTextBlock } from "./RichTextBlock";

    export const TableBlock = createTableBlock({ richText: RichTextBlock });
    ```

    **API:**

    ```ts
    import { createTableBlock } from "@comet/cms-api";
    import { RichTextBlock } from "./rich-text.block";

    export const TableBlock = createTableBlock({ richText: RichTextBlock });
    ```

## 8.19.0

### Patch Changes

- 0eb28a7: Skip block index view creation when no root block entities are found instead of failing with a SQL syntax error

## 8.18.0

### Minor Changes

- 64b70bc: Deduplicate block index refreshes using PostgreSQL advisory locks

    Replace the race-condition-prone `pg_stat_activity` check in `DependenciesService.refreshViews()` with `pg_try_advisory_xact_lock`, ensuring only one refresh runs at a time. This fixes the issue where many parallel requests (e.g., from the DAM Usages column) could trigger multiple concurrent `REFRESH MATERIALIZED VIEW` operations, overloading the database.

- ef98821: Add option `shouldInvokeUserService` to `createJwtAuthService`

    Sometimes it is preferred to load the user from the `UserService` instead of using the data from the ID-Token (e.g. because the `UserService` provides additional data). This options allows to force this behavior.

### Patch Changes

- e9c54bc: Fix `DamFolder.mpath` column type

    Change the column type from `"uuid array"` to `"uuid[]"` to match PostgreSQL's canonical array type notation, preventing a redundant `alter column ... type uuid array` statement from being generated for every new migration.

- b3bfe86: Update `@aws-sdk/` dependencies to fix CVE-2026-25896

## 8.17.1

### Patch Changes

- 91e9a8f: Update fast-xml-parser to 5.3.6 to fix CVE-2026-26278 (entity expansion DoS)

## 8.17.0

## 8.16.0

## 8.15.0

## 8.14.0

### Minor Changes

- 736e4ae: Add `@AffectedScope` decorator

    See https://docs.comet-dxp.com/docs/core-concepts/content-scope/evaluate-content-scopes#operations-that-require-a-content-scope-independently-of-a-specific-entity

## 8.13.0

### Minor Changes

- 6b0b088: Allow UserService to implement getAccountUrl() which provides a "My Account" link in the UserHeaderItem
- 05638ed: `MailerService.sendMail()` now automatically creates a plaintext version from the HTML content

    When the params passed to `sendMail()` do not include a `text` property but do include a `html` property, a plaintext version will be automatically generated based on the HTML content.

## 8.12.0

### Minor Changes

- 488da0b: Add `registerAdditionalPermissions` helper

    The helper can be used register additional permissions into the permission enum used for the GraphQL schema.
    Only use this if you're building a library that requires additional permissions.
    For application-level permissions, use the `AppPermission` option in the module registration methods.

- 2930556: Send 401 instead 403 when CometAuthGuard cannot authenticate user

    Restores the behavior of Comet v7.

    Before (shortened):

    ```
    {
      "errors": [
        {
          "message": "Forbidden resource",
          "extensions": {
            "code": "FORBIDDEN",
            "originalError": {
              "message": "Forbidden resource",
              "error": "Forbidden",
              "statusCode": 403
            }
          }
        }
      ],
      "data": null
    }
    ```

    After (shortened):

    ```
    {
      "errors": [
        {
          "message": "No AuthService could authenticate the user",
          "extensions": {
            "code": "UNAUTHENTICATED",
            "originalError": {
              "message": "No AuthService could authenticate the user",
              "error": "Unauthorized",
              "statusCode": 401
            }
          }
        }
      ],
      "data": null
    }
    ```

## 8.11.1

## 8.11.0

### Minor Changes

- f34b750: Add Status to CronJob

## 8.10.0

### Minor Changes

- 5f025a9: Add Importer Module

    The module can be used to import data (e.g., from a CSV file) into applications.
    Review the [docs](https://docs.comet-dxp.com/docs/features-modules/importer/) for more information on how to use it.

## 8.9.0

### Minor Changes

- 5cf497f: Allow Easier Local Usage of the Kubernetes Module

    As projects increasingly use the Kubernetes API, local testing and debugging have become necessary.
    Previously, if you wanted to use the Kubernetes service locally (outside of a cluster), you had to overwrite the Kubernetes service inside the node_modules folder.
    Now, you can instantiate the Kubernetes module with a fixed namespace and Helm release, and the module will attempt to authenticate you using local credentials.
    The change in the configuration was made with backwards compatibility in mind.
    This update also renames the guard to be more descriptive.
    This update also adds the Kubernetes service to the public API.

    Example:

    ```app.module.ts
    KubernetesModule.register({
        helmRelease: "comet-test",
        namespace: "comet-test",
    }),
    ```

### Patch Changes

- ef30d93: Fix FileUploadModule: The `setInterval` for cleaning expired files was blocking application bootstrap. Moved interval initialization to the NestJS lifecycle hook `onApplicationBootstrap` and added cleanup in `beforeApplicationShutdown` to properly clear the interval.

## 8.8.0

### Minor Changes

- d328dac: Log guard rejections

    The following error now lead to a log output:
    - CometAuthGuard can't authenticate the user
    - CdnGuard does not receive correct header
    - UserPermissionsGuard does not receive an authenticated user
    - UserPermissionsGuard denies access due to insufficient permissions

- e62d6bd: Add support for temporary file uploads with configurable expiration times. The `expiresIn` duration can be set as a default value in the module configuration, and can be overridden by setting the value when using the `FileUploadsService` or sending the request to the upload endpoint.

    Files are automatically validated for expiration when accessed, and expired files are cleared every minute in the background.

    The `FileUploadField` also supports overriding the `expiresIn` property.

### Patch Changes

- b79687c: Fix a Bug where some warnings where not correctly detected

## 8.7.1

### Patch Changes

- 9ed0711: Improve Warnings SQL-Performance by setting appropriate indexes
- 182c930: Optimize `WarningEventSubscriber`. This improves performance for create and update requests where blocks occur.
- 07c9b17: Fix in-memory filtering in `paginatedRedirects` query
    - Fix `isEmpty` and `isNotEmpty` filters for string filters
    - Fix boolean filter handling: properly handle the "any" case (when no specific value is set)
    - Add support for `activatedAt` field in redirect filters

## 8.7.0

### Minor Changes

- 13babd1: Use `sharp` to calculate the dominant image color

    `sharp` replaces the previous implementation based on `get-image-colors`, which was removed because it's unmaintained and causes some security warnings.

### Patch Changes

- b2da6c9: Add `calculateInheritAspectRatio` to public API (for real)
- b305d5b: Add EntityInfo to RedirectEntity to provide additional entity information, particularly useful when displaying warnings.

## 8.6.0

### Minor Changes

- 206b352: Add `calculateInheritAspectRatio` to the public API
- fda9262: Add support for scope-specific site preview secrets

    The `sitePreviewSecret` in `PageTreeModule` now accepts a function `(scope: ContentScope) => string` to use different secrets based on the current content scope.

- 30b671e: File Uploads: add preview endpoint for files
- fbae3ae: Add new permissions `sitePreview` and `blockPreview` to `SitePreviewResolver`

    These permissions can be assigned to users who can't access the page tree, but some other parts of the CMS where site or block previews are needed.

    Users with the `pageTree` permission can still automatically access both previews.

### Patch Changes

- 6326641: Add validation of parentId to PageTreeNode to avoid setting a page as its own parent

## 8.5.2

## 8.5.1

## 8.5.0

### Patch Changes

- 942200f: Improve check-warnings job by adding a missing await which led to bad performance
- b7156bb: Fix crash in WarningModule with nullable blocks

## 8.4.2

## 8.4.1

## 8.4.0

### Minor Changes

- c8f5d89: Add support for literal arrays to block meta

### Patch Changes

- bdfb64f: Fix file replacement by id
- 8a6244e: Prevent a refresh of `block_index_dependencies` within 5 minutes of the last refresh

    This was already the desired behavior, but the previous implementation was not working correctly.

## 8.3.0

### Minor Changes

- 78b7703: Export additional types for UserPermissions
    - `ContentScopeWithLabel`
    - `PermissionForUser` (`PermissionsForUser` is already exported)

- 99950fa: Add new GraphQL to MikroORM helper: `gqlSortToMikroOrmOrderBy`, used by API Generator

### Patch Changes

- 613bc13: Warnings Module: fix `@ScopedEntity()` checks
- 4a9938a: Warnings Module: make warnings feature truly optional

## 8.2.0

### Minor Changes

- 5456186: Add `delete` method to `FileUploadsService`

### Patch Changes

- 049d5cd: Fix recipient option for mailer:send-test-mail command

## 8.1.1

### Patch Changes

- ef0f848: Export `SeoBlockInputInterface` type
- 5b61069: Export `ChildBlockInfo`

## 8.1.0

## 8.0.0

### Major Changes

- 04b8692: Add `class-transformer`, `reflect-metadata`, and `rxjs` as peer dependencies

    To upgrade, install the latest versions of the packages in your project.

- ef1c645: Add warnings feature

    The warnings module can be used to display application-wide warnings in the admin. See the [docs](https://docs.comet-dxp.com/docs/features-modules/warning-module) for more information.

- 3562a94: Bump MikroORM peer dependency to v6

    Follow the official [migration guide](https://mikro-orm.io/docs/upgrading-v5-to-v6) to upgrade.

- b039dcb: Separate `FileUploadsModule` completely from `DamModule`

    Multiple changes were necessary to achieve this:
    - `ScaledImagesCacheService` was moved to `BlobStorageModule`
    - You must now pass the `cacheDirectory` config option to `BlobStorageModule` (instead of `DamModule`)
    - `ImgproxyService` was moved to its own `ImgproxyModule`
    - You must add the `ImgproxyModule` to your `AppModule`
    - In the `DamModule` config, the `maxSrcResolution` option was moved from the `imgproxyConfig` to the `damConfig`

- abbe4af: Bump NestJS peer dependency to v11

    Follow the official [migration guide](https://docs.nestjs.com/migration-guide) to upgrade.

- b3e73a5: Remove `ImagesController` export from `@comet/cms-api`
- bc5f831: Merge `@comet/blocks-api` into `@comet/cms-api`

    The dedicated `@comet/blocks-api` package was originally introduced to support projects without CMS parts.
    It turned out that this is never the case, so the separation doesn't make sense anymore.
    Therefore, the `@comet/blocks-api` is merged into this package.

    **Breaking changes**
    - The `@comet/blocks-api` package doesn't exist anymore
    - The `getFieldKeys` function has been removed from the public API
    - Multiple exports that were too generic have been renamed
        - `getMostSignificantPreviewImageUrlTemplate` -> `getMostSignificantPreviewImageUrlTemplateFromBlock`
        - `getPreviewImageUrlTemplates` -> `getPreviewImageUrlTemplatesFromBlock`
        - `getSearchText` -> `getSearchTextFromBlock`
        - `inputToData` -> `blockInputToData`
        - `TransformResponse` -> `TransformBlockResponse`
        - `TransformResponseArray` -> `TransformBlockResponseArray`
        - `transformToSave` -> `transformToBlockSave`
        - `transformToSaveIndex` -> `transformToBlockSaveIndex`
        - `TraversableTransformResponse` -> `TraversableTransformBlockResponse`
        - `TraversableTransformResponseArray` -> `TraversableTransformBlockResponseArray`
        - `typesafeMigrationPipe` -> `typeSafeBlockMigrationPipe`

    **How to upgrade**

    To upgrade, perform the following changes:
    1. Uninstall the `@comet/blocks-api` package
    2. Update all your imports from `@comet/blocks-api` to `@comet/cms-api`
    3. Remove usages of `getFieldKeys` (probably none)
    4. Update imports that have been renamed

- f904b71: Require Node v22

    The minimum required Node version is now v22.0.0.
    See the migration guide for instructions on how to upgrade your project.

- 56064fc: Remove `node-fetch` in favor of Node's native Fetch API

    Note: **You need a Node version that supports the Fetch API, preferably Node v22.**

- e8f4b07: Bump class-validator peer dependency to v0.14.0

    To upgrade, install class-validator v0.14.10 or later.

- 412bbf2: Bump `@kubernetes/client-node` peer dependency to v1

    To upgrade, install `@kubernetes/client-node` v1.0.0 or later.

- 8e193a3: Introduce a strongly-typed permission system using the new `Permission` GraphQL enum and `Permission` type, replacing previous string-based permissions.

    **Breaking changes**
    1. **Mandatory `requiredPermission`**: The `@CrudGenerator` decorator now requires the `requiredPermission` parameter to be explicitly specified
    2. **Permission Type Changes**: All permission-related APIs now expect typed permissions instead of plain strings

- 0fa9b84: Remove absolute DAM URLs

    Until now, the API returned absolute URLs for DAM assets by default.
    You could optionally get relative URLs by setting the `x-relative-dam-urls` header.
    This regularly caused confusion regarding the handling of DAM URLs in the site and admin.

    Now, the API will always return relative URLs for DAM assets.
    The `x-relative-dam-urls` header is not supported anymore.

    A proxy should be set up in site and admin to proxy the relative /dam URLs to the API.

- 9cb98ee: PageTreeModule: sitePreviewSecret now is mandatory
- 44915b9: Changed format for `useCurrentUser().allowedContentScopes`
    - Old: `{ [key]: string }[]`
    - New: `{ scope: ContentScope; label: { [key in keyof ContentScope]: string }; }[]`

    To support a smooth transition the `defaultValue` prop of the `ContentScopeProvider` now must also have the same format.

- 8ef9a56: Use `GraphQLLocalDate` instead of `GraphQLDate` for date-only columns

    The `GraphQLDate` scalar coerces strings (e.g., `2025-06-30`) to `Date` objects when used as an input type.
    This causes problems when used in combination with MikroORM v6, which treats date-only columns as strings.
    Since using strings is preferred, the `GraphQLLocalDate` scalar is used instead, which performs no type coercion.

    **How to upgrade**
    1. Use `string` instead of `Date` for date-only columns:

    ```diff
    class Product {
        @Property({ type: types.date, nullable: true })
        @Field(() => GraphQLDate, { nullable: true })
    -   availableSince?: Date = undefined;
    +   availableSince?: string = undefined;
    }
    ```

    2. Use `GraphQLLocalDate` instead of `GraphQLDate`:

    ```diff
    - import { GraphQLDate } from "graphql-scalars";
    + import { GraphQLLocalDate } from "graphql-scalars";

    class Product {
        @Property({ type: types.date, nullable: true })
    -   @Field(() => GraphQLDate, { nullable: true })
    +   @Field(() => GraphQLLocalDate, { nullable: true })
        availableSince?: string = undefined;
    }
    ```

    3. Add the `LocalDate` scalar to `codegen.ts`:

    ```diff
    scalars: rootBlocks.reduce(
        (scalars, rootBlock) => ({ ...scalars, [rootBlock]: rootBlock }),
    +   { LocalDate: "string" }
    )
    ```

- 23f393b: Protect images in the site preview

    The image URLs in the site preview are now generated as preview URLs.
    Authorization is handled via the new `createSitePreviewAuthService`, which validates the site preview cookie.

- a567f60: `createAuthResolver` does not support the `currentUser` config option anymore
- 9c3f72e: Make impersonation usable for non root users.

    If activated, impersonation is only available if the impersonating user
    has as many or fewer permissions and content scopes as the user to impersonate.
    Since this is an expensive calculation the button to impersonate is only
    available in the detail view of the user and has been removed from the list
    view.

    When enabling the `impersonation` permission for non root users the
    permission should also be added to `requiredPermission` for
    `UserPermissionsPage`. This enables the user to select the user to impersonate.
    Nevertheless, without the `userPermissions` permission it's not possible to
    change permission of users.

- 0d210fe: Replace passport with auth services

    See the migration guide to upgrade.

- e478c6b: Directly pass the entity metadata instead of the repository in `gqlArgsToMikroOrmQuery`
- 4c48918: Bump `@sentry/node` peer dependency to v8
- 678bb0b: Move API Generator into separate `@comet/api-generator` package

    It can be run with the same `comet-api-generator` command as before.

- 8552e1b: Remove `createUserFromIdToken` from `UserPermissionsUserServiceInterface`

    `createUserFromRequest` (available since Comet v7.6.0) should be used instead.

- 52b0410: Replace nestjs-console with nest-commander

    The [nestjs-console](https://github.com/Pop-Code/nestjs-console) package isn't actively maintained anymore.
    We therefore replace it with [nest-command](https://nest-commander.jaymcdoniel.dev/).

    To upgrade, perform the following steps:
    1. Uninstall `nestjs-console`
    2. Install `nest-commander` and `@types/inquirer`
    3. Update `api/src/console.ts` to use `nest-commander`
    4. Update your commands to the new `nest-commander` syntax

    See the migration guide for more information.

- c5de11c: Change S3 config for BlobStorage

    Now the config has all fields from `S3ClientConfig` provided by `@aws-sdk/client-s3`, so you override all options in the project.

### Minor Changes

- 9cf2160: API Generator: Add new option `single` to `@CrudGenerator` which allows to enable/disable the single query
- b3e73a5: Add configuration option `basePath` to the DAM settings in `comet-config.json`.

    ```diff
    {
        "dam": {
            ...
    +        "basePath": "foo"
        },
        ...
    }
    ```

- 26dd92a: Add possibility to use service for `convertJwtToUser`
- cbfa595: Add support for searching UUIDs to `searchToMikroOrmQuery`
- 7e97e18: Create a block_index view that contains a flat list of all blocks existing in the project
- 1e39c70: Add `MailerModule` to send mails from API

    See https://docs.comet-dxp.com/docs/features-modules/mailer-module for more information

- c63817a: Add `getUserForLogin` function in `UserService`.

    This allows implementing a different code path for getting the user to login
    and the user shown in the administration panel. Examples are caching the currently logged
    in user or throwing `UnauthorizedException` when not allowed to login.

- 0328fa3: API Generator: Add support for filtering `ID` fields
- 2a9f23d: Support block preview scope for BFF requests

    The current scope will be sent via a monkey patched fetch and interpreted in `previewParams()`.

- 1450882: Add support for `notContains` to `StringFilter`
- 864e6de: Add the possibility to filter users by permission

### Patch Changes

- 5cca3e1: Fix `createFile` in `BlobStorageS3Storage`

    Previously, uploading files to an S3 bucket caused this error:

    > Are you using a Stream of unknown length as the Body of a PutObject request? Consider using Upload instead from @aws-sd k/lib-storage.
    > An error was encountered in a non-retryable streaming request.

- b8817b8: Add `BlocksBlockInputInterface` to the public API
- ebf05cf: Only regenerate warnings for the row that changed in the `WarningEventSubscriber`

    Previously, the warnings were regenerated for all rows of the entity using a lot of memory.

- cf1a829: Remove `video/avi`, `image/psd` and `video/x-m4v` from default accepted mimetypes

    None of this mimetypes had an actual impact:
    - `video/avi` doesn't actually exist
    - `image/psd` doesn't exist / is non-standard
    - `video/x-m4v` is a niche format and the mimetype is not widely used (e.g., Google Chrome and MacOS use `video/mp4`
      instead)

    So removing them shouldn't have any noticeable effects.

- 092e96e: Fix validation error caused by `EmptyDamScope` when uploading a file
- 58a99bb: Fix input validation for missing child blocks
- 7e7a4aa: Fix `title` field not added to types in `createLinkBlock`
- f20ec6c: Make class-validator a peer dependency
- b4d1677: Fix copying a file from one scope to another

    Previously, the media alternatives weren't handled when copying a file (which happens automatically when copying a page from one scope to another). This caused this error:

    > ERROR [ExceptionFilter] DriverException: update "DamMediaAlternative" set "for" = 'eb2a6906-eef9-425c-9d46-1f76275f4ca5', "alternative" = 'eb2a6906-eef9-425c-9d46-1f76275f4ca5' where "id" = '[object Object]' - invalid input syntax for type uuid: "[object Object]"

- b63ecc8: RichTextBlock: add childBlocksInfo for embedded links in order to have them in block index

    This fixes missing dependencies for internal links

## 8.0.0-beta.6

### Major Changes

- ef1c645: Add warnings feature

    The warnings module can be used to display application-wide warnings in the admin. See the [docs](https://docs.comet-dxp.com/docs/features-modules/warning-module) for more information.

- 44915b9: Changed format for `useCurrentUser().allowedContentScopes`
    - Old: `{ [key]: string }[]`
    - New: `{ scope: ContentScope; label: { [key in keyof ContentScope]: string }; }[]`

    To support a smooth transition the `defaultValue` prop of the `ContentScopeProvider` now must also have the same format.

- c5de11c: Change S3 config for BlobStorage

    Now the config has all fields from `S3ClientConfig` provided by `@aws-sdk/client-s3`, so you override all options in the project.

## 8.0.0-beta.5

### Major Changes

- 9c3f72e: Make impersonation usable for non root users.

    If activated, impersonation is only available if the impersonating user
    has as many or fewer permissions and content scopes as the user to impersonate.
    Since this is an expensive calculation the button to impersonate is only
    available in the detail view of the user and has been removed from the list
    view.

    When enabling the `impersonation` permission for non root users the
    permission should also be added to `requiredPermission` for
    `UserPermissionsPage`. This enables the user to select the user to impersonate.
    Nevertheless, without the `userPermissions` permission it's not possible to
    change permission of users.

- e478c6b: Directly pass the entity metadata instead of the repository in `gqlArgsToMikroOrmQuery`

### Minor Changes

- 9cf2160: API Generator: Add new option `single` to `@CrudGenerator` which allows to enable/disable the single query
- 26dd92a: Add possibility to use service for `convertJwtToUser`
- 7e97e18: Create a block_index view that contains a flat list of all blocks existing in the project
- c63817a: Add `getUserForLogin` function in `UserService`.

    This allows implementing a different code path for getting the user to login
    and the user shown in the administration panel. Examples are caching the currently logged
    in user or throwing `UnauthorizedException` when not allowed to login.

### Patch Changes

- b63ecc8: RichTextBlock: add childBlocksInfo for embedded links in order to have them in block index

    This fixes missing dependencies for internal links

## 8.0.0-beta.4

### Major Changes

- b039dcb: Separate `FileUploadsModule` completely from `DamModule`

    Multiple changes were necessary to achieve this:
    - `ScaledImagesCacheService` was moved to `BlobStorageModule`
    - You must now pass the `cacheDirectory` config option to `BlobStorageModule` (instead of `DamModule`)
    - `ImgproxyService` was moved to its own `ImgproxyModule`
    - You must add the `ImgproxyModule` to your `AppModule`
    - In the `DamModule` config, the `maxSrcResolution` option was moved from the `imgproxyConfig` to the `damConfig`

- 412bbf2: Bump `@kubernetes/client-node` peer dependency to v1

    To upgrade, install `@kubernetes/client-node` v1.0.0 or later.

- 0fa9b84: Remove absolute DAM URLs

    Until now, the API returned absolute URLs for DAM assets by default.
    You could optionally get relative URLs by setting the `x-relative-dam-urls` header.
    This regularly caused confusion regarding the handling of DAM URLs in the site and admin.

    Now, the API will always return relative URLs for DAM assets.
    The `x-relative-dam-urls` header is not supported anymore.

    A proxy should be set up in site and admin to proxy the relative /dam URLs to the API.

### Minor Changes

- 0328fa3: API Generator: Add support for filtering `ID` fields

## 8.0.0-beta.3

## 8.0.0-beta.2

### Major Changes

- f904b71: Require Node v22

    The minimum required Node version is now v22.0.0.
    See the migration guide for instructions on how to upgrade your project.

- 56064fc: Remove `node-fetch` in favor of Node's native Fetch API

    Note: **You need a Node version that supports the Fetch API, preferably Node v22.**

- 23f393b: Protect images in the site preview

    The image URLs in the site preview are now generated as preview URLs.
    Authorization is handled via the new `createSitePreviewAuthService`, which validates the site preview cookie.

### Patch Changes

- 092e96e: Fix validation error caused by `EmptyDamScope` when uploading a file

## 8.0.0-beta.1

## 8.0.0-beta.0

### Major Changes

- 04b8692: Add `class-transformer`, `reflect-metadata`, and `rxjs` as peer dependencies

    To upgrade, install the latest versions of the packages in your project.

- 3562a94: Bump MikroORM peer dependency to v6

    Follow the official [migration guide](https://mikro-orm.io/docs/upgrading-v5-to-v6) to upgrade.

- abbe4af: Bump NestJS peer dependency to v11

    Follow the official [migration guide](https://docs.nestjs.com/migration-guide) to upgrade.

- bc5f831: Merge `@comet/blocks-api` into `@comet/cms-api`

    The dedicated `@comet/blocks-api` package was originally introduced to support projects without CMS parts.
    It turned out that this is never the case, so the separation doesn't make sense anymore.
    Therefore, the `@comet/blocks-api` is merged into this package.

    **Breaking changes**
    - The `@comet/blocks-api` package doesn't exist anymore
    - The `getFieldKeys` function has been removed from the public API
    - Multiple exports that were too generic have been renamed
        - `getMostSignificantPreviewImageUrlTemplate` -> `getMostSignificantPreviewImageUrlTemplateFromBlock`
        - `getPreviewImageUrlTemplates` -> `getPreviewImageUrlTemplatesFromBlock`
        - `getSearchText` -> `getSearchTextFromBlock`
        - `inputToData` -> `blockInputToData`
        - `TransformResponse` -> `TransformBlockResponse`
        - `TransformResponseArray` -> `TransformBlockResponseArray`
        - `transformToSave` -> `transformToBlockSave`
        - `transformToSaveIndex` -> `transformToBlockSaveIndex`
        - `TraversableTransformResponse` -> `TraversableTransformBlockResponse`
        - `TraversableTransformResponseArray` -> `TraversableTransformBlockResponseArray`
        - `typesafeMigrationPipe` -> `typeSafeBlockMigrationPipe`

    **How to upgrade**

    To upgrade, perform the following changes:
    1. Uninstall the `@comet/blocks-api` package
    2. Update all your imports from `@comet/blocks-api` to `@comet/cms-api`
    3. Remove usages of `getFieldKeys` (probably none)
    4. Update imports that have been renamed

- e8f4b07: Bump class-validator peer dependency to v0.14.0

    To upgrade, install class-validator v0.14.10 or later.

- 9cb98ee: PageTreeModule: sitePreviewSecret now is mandatory
- a567f60: `createAuthResolver` does not support the `currentUser` config option anymore
- 0d210fe: Replace passport with auth services

    See the migration guide to upgrade.

- 4c48918: Bump `@sentry/node` peer dependency to v8
- 678bb0b: Move API Generator into separate `@comet/api-generator` package

    It can be run with the same `comet-api-generator` command as before.

- 8552e1b: Remove `createUserFromIdToken` from `UserPermissionsUserServiceInterface`

    `createUserFromRequest` (available since Comet v7.6.0) should be used instead.

- 52b0410: Replace nestjs-console with nest-commander

    The [nestjs-console](https://github.com/Pop-Code/nestjs-console) package isn't actively maintained anymore.
    We therefore replace it with [nest-command](https://nest-commander.jaymcdoniel.dev/).

    To upgrade, perform the following steps:
    1. Uninstall `nestjs-console`
    2. Install `nest-commander` and `@types/inquirer`
    3. Update `api/src/console.ts` to use `nest-commander`
    4. Update your commands to the new `nest-commander` syntax

    See the migration guide for more information.

### Patch Changes

- b8817b8: Add `BlocksBlockInputInterface` to the public API
- cf1a829: Remove `video/avi`, `image/psd` and `video/x-m4v` from default accepted mimetypes

    None of this mimetypes had an actual impact:
    - `video/avi` doesn't actually exist
    - `image/psd` doesn't exist / is non-standard
    - `video/x-m4v` is a niche format and the mimetype is not widely used (e.g., Google Chrome and MacOS use `video/mp4`
      instead)

    So removing them shouldn't have any noticeable effects.

- 58a99bb: Fix input validation for missing child blocks
- 7e7a4aa: Fix `title` field not added to types in `createLinkBlock`
- f20ec6c: Make class-validator a peer dependency

## 7.25.3

### Patch Changes

- @comet/blocks-api@7.25.3

## 7.25.2

### Patch Changes

- 98104babc: API Generator: fix nullable input for many-to-many relations
    - @comet/blocks-api@7.25.2

## 7.25.1

### Patch Changes

- @comet/blocks-api@7.25.1

## 7.25.0

### Minor Changes

- b421ed273: Support captions in the `DamVideoBlock`

    The captions can be set uploaded as .vtt files and linked to videos in the DAM.

- c95365d03: Add the possibility to attach captions (.vtt files) to videos in the DAM
- a1a129e00: Allow uploading .vtt files to the DAM

### Patch Changes

- @comet/blocks-api@7.25.0

## 7.24.0

### Minor Changes

- efeff64ab: API Generator: Allow easier extension of generated resolvers and services

    Even though we don't encourage to extend generated resolvers and services, it should still be possible. Our recommendation is to generate a new resolver but there are cases where it makes sense to extend the existing one (e.g. modifying certain functions or reusing existing code).

    Until now, this was hard to do, because every resolver and service declared it's services as private. If you need to use a service from the base resolver, you had to redeclare all services with a different name.

    ```ts
        constructor(
            entityManager: EntityManager,
            @InjectRepository(Product) private readonly repository2: EntityRepository<Product>,
            @InjectRepository(ProductCategory) private readonly productCategoryRepository2: EntityRepository<ProductCategory>,
            @InjectRepository(Manufacturer) private readonly manufacturerRepository2: EntityRepository<Manufacturer>,
            @InjectRepository(FileUpload) private readonly fileUploadRepository2: EntityRepository<FileUpload>,
            @InjectRepository(ProductStatistics) private readonly productStatisticsRepository2: EntityRepository<ProductStatistics>,
            @InjectRepository(ProductColor) private readonly productColorRepository2: EntityRepository<ProductColor>,
            @InjectRepository(ProductToTag) private readonly productToTagRepository2: EntityRepository<ProductToTag>,
            @InjectRepository(ProductTag) private readonly productTagRepository2: EntityRepository<ProductTag>,
            private readonly blocksTransformer2: BlocksTransformerService,
        ) {
            super(
                entityManager,
                repository2,
                productCategoryRepository2,
                manufacturerRepository2,
                fileUploadRepository2,
                productStatisticsRepository2,
                productColorRepository2,
                productToTagRepository2,
                productTagRepository2,
                blocksTransformer2,
            );
        }

    ```

    If you tried to use the same name you got the following error:

    ```
    Class 'CustomProductResolver' incorrectly extends base class 'ProductResolver'.
      Types have separate declarations of a private property 'repository'.ts(2415)
    ```

    Now, the constructor can be omitted and the custom resolver can be simplified to:

    ```ts
    @Resolver(() => Product)
    @RequiredPermission(["products"], { skipScopeCheck: true })
    export class CustomProductResolver extends ProductResolver {
        @Mutation(() => Boolean)
        async publishAllProducts(): Promise<boolean> {
            await this.repository.nativeUpdate({ status: { $ne: ProductStatus.Published } }, { status: ProductStatus.Published });
            return true;
        }
    }
    ```

### Patch Changes

- b6e3f7e3c: Don't replace a file if the new file is identical to the existing one in the DAM

    This previously led to a bug where a file was deleted if it was replaced with the same file.

- 3607c7c22: Extend the browser cache duration for public DAM assets from 1 day to 1 year to reduce the data load for returning users.
- 2310f8553: Prevent socket exhaustion when streaming files and prevent the API from crashing due to stream errors in the `FileUploadsDownloadController`

    We already added this fix to the DAM in the past.

- 2af3d8187: Ignore UUID columns in `searchToMikroOrmQuery` when inferring fields from entity metadata
- 34df51db0: Set cache-control headers for file uploads
    - @comet/blocks-api@7.24.0

## 7.23.0

### Minor Changes

- 80d0c6293: Add new `getFileContent` method to the `FileUploadsService`

    This method allows you to retrieve a file's content as a Buffer.
    This is needed for cases like embedding images in a PDF or attaching files to emails.

### Patch Changes

- 2cdb87ad5: Add error and close handling for partial ranges in file stream
- aac00efa8: Limit image title to 150 characters in `AzureOpenAiContentGenerationService`
- Updated dependencies [201198da3]
    - @comet/blocks-api@7.23.0

## 7.22.0

### Patch Changes

- @comet/blocks-api@7.22.0

## 7.21.1

### Patch Changes

- @comet/blocks-api@7.21.1

## 7.21.0

### Patch Changes

- 06920eb59: Fix: Change GraphQL Type of numberOfDescendants from Float to Int
    - @comet/blocks-api@7.21.0

## 7.20.0

### Minor Changes

- ea26f5d89: Add a nullable column `activatedAt` to `Redirects` table to display the latest activation date of a redirect

### Patch Changes

- 557e311ea: AccessLog: Remove some DAM URLs from log

    Hashed URLs and preview URLs are not useful in the logs, so we remove them.

- 21f95adfe: DAM: Fix headers

    While we fixed a few issues with cache control headers in https://github.com/vivid-planet/comet/pull/2653, there are still a few issues which need to be addressed. The following changes are part of a series of changes which will address the issues:
    - Only store the `content-type` header
    - Prevent imgproxy headers from being passed through to the client
    - Remove redundantly stored `content-type` for Azure storage accounts and S3 buckets

- f3b5b57b7: DAM: Set `cache-control: no-store` for folder download

    Explicitly set `cache-control: no-store` for folder download to prevent caching of the response. Normally this should not be cached by any CDN, because the Request contains a cookie, but it is better to be explicit about it.
    - @comet/blocks-api@7.20.0

## 7.19.0

### Minor Changes

- 91cb37bb9: Add `mimetype` to `DamFileDownloadLinkBlock`

### Patch Changes

- eceaab1a0: Make `import-redirects` console script consider scope when loading the target `PageTreeNode` for a redirect

    Previously, the scope wasn't considered when loading the node.
    This resulted in redirects that targeted a node in a different scope -> these redirects didn't work.
    - @comet/blocks-api@7.19.0

## 7.18.0

### Patch Changes

- @comet/blocks-api@7.18.0

## 7.17.0

### Minor Changes

- a1bf43670: Add support for searching/filtering redirects by target

    Add a custom target URL service to resolve the URLs of custom redirect targets:

    ```ts
    @Injectable({ scope: Scope.REQUEST })
    export class MyRedirectTargetUrlService implements RedirectTargetUrlServiceInterface {
        constructor() {}

        async resolveTargetUrl(target: ExtractBlockData<RedirectsLinkBlock>["attachedBlocks"][number]): Promise<string | undefined> {
            // Your custom logic here
        }
    }
    ```

    ```diff
    RedirectsModule.register({
        imports: [MikroOrmModule.forFeature([News]), PredefinedPagesModule],
        customTargets: { news: NewsLinkBlock },
        Scope: RedirectScope,
    +   TargetUrlService: MyRedirectTargetUrlService,
    }),
    ```

- e1392ae6a: Add `isAnyOf` filter to `StringFilter`, `NumberFilter`, `OneToManyFilter`, and `ManyToManyFilter`

### Patch Changes

- @comet/blocks-api@7.17.0

## 7.16.0

### Minor Changes

- 4137cdb03: File Uploads: Add option to disable the GraphQL field resolvers

    Use this when using file uploads without GraphQL.

    ```ts
    FileUploadsModule.register({
        /* ... */
        download: {
            /* ... */
            createFieldResolvers: false,
        },
    });
    ```

- a2dfcc1ad: Export `UserPermissionsService` and `CurrentUserPermission`

    This allows the usage of `getPermissionsAndContentScopes` if projects want to get all rule-based and admin-based permissions for specific users.

### Patch Changes

- @comet/blocks-api@7.16.0

## 7.15.0

### Patch Changes

- 83b8111d6: Allow `use` tag in SVG again

    `use` can be used to define paths once in a SVG and then integrating them multiple times via anchor links: `<use xlink:href="#path-id" />`. This should not be prohibited.

    It's still not possible to use `use` to reference external files, since we still prohibit `href` and `xlink:href` attributes starting with `http://`, `https://` and `javascript:`.

- e6f9641db: Add fallback values for users created via ID token
    - @comet/blocks-api@7.15.0

## 7.14.0

### Minor Changes

- 99ff0357b: Pass available permissions to `AccessControlService.getPermissionsForUser`
- a84d88cf9: Ignore filters in `@AffectedEntity` check

    When using the `@AffectedEntity` decorator we possibly also want to check entities which are filtered by default. Since we don't know how the entity is handled in the resolver we ignore the filters completely.

- 3c47c089e: Allow passing a language to `generateAltText` and `generateImageTitle`
- bb041f7a7: Add content generation capabilities to `createSeoBlock`

    The SEO block (when created using the `createSeoBlock` factory) now supports automatic generation of:
    - HTML title
    - Meta description
    - Open Graph title
    - Open Graph description

    See the [docs](https://docs.comet-dxp.com/docs/features-modules/content-generation/) for instructions on enabling this feature.

- 7f72e82fc: Add `extractTextContents` method to blocks

    `extractTextContents` can be used to extract plain text from blocks. This functionality is particularly useful for operations such as search indexing or using the content for LLM-based tasks. The option `includeInvisibleContent` can be set to include the content of invisible blocks in the extracted text.

    The method is optional for now, but it is recommended to implement it for all blocks and documents. The default behavior is to return
    - if the state is a string: the string itself
    - otherwise: an empty array

### Patch Changes

- 0233d486b: Export `FileUploadInput`
- 7e7a4aae1: Fix `title` field not added to types in `createLinkBlock`
- Updated dependencies [7e7a4aae1]
    - @comet/blocks-api@7.14.0

## 7.13.0

### Patch Changes

- f49370a9e: Improve SVG validation

    Following tags are banned in SVGs:
    - script
    - \[new\] foreignObject
    - \[new\] use
    - \[new\] image
    - \[new\] animate
    - \[new\] animateMotion
    - \[new\] animateTransform
    - \[new\] set

    Following attributes are banned:
    - Event handlers (`onload`, `onclick`, ...)
    - \[new\] `href` and `xlink:href` (if the value starts with `http://`, `https://` or `javascript:`)
    - @comet/blocks-api@7.13.0

## 7.12.0

### Minor Changes

- 604491df5: Validate filename length for uploads to DAM or FileUploads

    The filename can't exceed 255 characters.

- 575f1a77f: Add `ExceptionFilter` to replace `ExceptionInterceptor`

    The main motivation for this change was that the `ExceptionInterceptor` didn't capture exceptions thrown in guards. This could lead to information leaks, e.g., details about the database schema or the underlying code. This is considered a security risk.

    The `ExceptionFilter` also catches error within guards. The error format remains unchanged.

    Switching from the `ExceptionInterceptor` to the `ExceptionFilter` must be done in the project:

    ```diff
    // main.ts

    - app.useGlobalInterceptors(new ExceptionInterceptor(config.debug));
    + app.useGlobalFilters(new ExceptionFilter(config.debug));
    ```

### Patch Changes

- 64173b513: Fix page tree node slug validation to prevent URL encoded characters
- c66a403d2: Migrate from deprecated `@azure/openai` package to `openai`

    See https://learn.microsoft.com/en-us/azure/ai-services/openai/how-to/migration-javascript for more information.

- 6b4866a12: Pass `x-preview-dam-urls` and `x-relative-dam-urls` headers to `url` field resolver in `FileImagesResolver`
- cf1a829c5: Remove `video/avi`, `image/psd` and `video/x-m4v` from default accepted mimetypes

    None of this mimetypes had an actual impact:
    - `video/avi` doesn't actually exist
    - `image/psd` doesn't exist / is non-standard
    - `video/x-m4v` is a niche format and the mimetype is not widely used (e.g., Google Chrome and MacOS use `video/mp4`
      instead)

    So removing them shouldn't have any noticeable effects.

- cf1a829c5: Add `image/x-icon` to default accepted mimetypes

    Previously, only `image/vnd.microsoft.icon` was supported. That could lead to problems uploading .ico files, since
    `image/vnd.microsoft.icon` and `image/x-icon` are valid mimetypes for this format.

- ff0a037a4: Prevent image uploads from failing if exif data cannot be parsed
    - @comet/blocks-api@7.12.0

## 7.11.0

### Patch Changes

- fb2297b2d: Fix `notEqual` operation for enum filter
- 6778c4e97: Prevent the creation of a second home page
- Updated dependencies [58a99bbdd]
    - @comet/blocks-api@7.11.0

## 7.10.0

### Patch Changes

- 7b2adae8b: API Generator: Don't generate an update input for the single generator
    - @comet/blocks-api@7.10.0

## 7.9.0

### Patch Changes

- @comet/blocks-api@7.9.0

## 7.8.0

### Minor Changes

- 44a54554c: Allow replacing a file with a new one on the file detail page in the DAM
- 45fbc54c1: Rename `User` to `UserPermissionsUser` in GraphQL schema

    This prevents naming collisions if a web wants to use a `User` type.

    Additionally prefix remaining user permissions-specific actions with `UserPermissions`.

- c6d3ac36b: Add support for file replacement on upload in the DAM

    When uploading a file to the DAM with the same filename as an existing file, it's now possible to replace the existing file.
    This is useful when you want to update a file without changing its URL.

### Patch Changes

- bfa5dbac8: Fix schema generation if `FileUpload` object type isn't used

    Previously, the file uploads module always added the `downloadUrl` and `imageUrl` fields to the `FileUpload` object type, even if the type wasn't used in the application.
    This lead to errors when generating the GraphQL schema.

    Now, the fields are only added if the `download` option of the module is used.

    Note: As a consequence, the `finalFormFileUploadFragment` doesn't include the fields anymore.
    To enable downloading file uploads in forms, use the newly added `finalFormFileUploadDownloadableFragment`:

    ```diff
    export const productFormFragment = gql`
        fragment ProductFormFragment on Product {
            priceList {
    -           ...FinalFormFileUpload
    +           ...FinalFormFileUploadDownloadable
            }
        }

    -   ${finalFormFileUploadFragment}
    +   ${finalFormFileUploadDownloadableFragment}
    `;
    ```

- 02a5bdc68: API Generator: Fix generated types for position code
- f20ec6ce5: Make class-validator a peer dependency
- Updated dependencies [f20ec6ce5]
    - @comet/blocks-api@7.8.0

## 7.7.0

### Patch Changes

- af892c106: Prevent the API from crashing because of stream errors when delivering a file
- 253aebbc1: Allow overriding `requestHandler` in `BlobStorageS3Storage`
- af892c106: Prevent socket exhaustion in `BlobStorageS3Storage`

    By default, the S3 client allows a maximum of 50 open sockets.
    A socket is only released once a file is streamed completely.
    Meaning, it can remain open forever if a file stream is interrupted (e.g., when the user leaves the site).
    This could lead to socket exhaustion, preventing further file delivery.

    To resolve this, the following changes were made:
    1. Add a close handler to destroy the stream when the client disconnects
    2. Set a 60-second `requestTimeout` to close unused connections
    - @comet/blocks-api@7.7.0

## 7.6.0

### Minor Changes

- 73c07ea6e: Set content scopes in request object

    This allows accessing the affected content scopes inside a block's transformer service.

    **Example**

    ```ts
    import { Inject, Injectable } from "@nestjs/common";
    import { CONTEXT } from "@nestjs/graphql";

    /* ... */

    @Injectable()
    export class PixelImageBlockTransformerService implements BlockTransformerServiceInterface<PixelImageBlockData, TransformResponse> {
        constructor(
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            @Inject(CONTEXT) private readonly context: any,
        ) {}

        async transformToPlain(block: PixelImageBlockData) {
            // Get the affected content scopes
            const contentScopes = this.context.req.contentScopes;

            // Do something with the content scopes

            /* ... */
        }
    }
    ```

- 671e2b234: Create site preview JWT in the API

    With this change the site preview can be deployed unprotected. Authentication is made via a JWT created in the API and validated in the site. A separate domain for the site preview is still necessary.

    **Note:** This requires the `sitePreviewSecret` option to be configured in the `PageTreeModule`.
    Run `npx @comet/upgrade@latest v7/add-site-preview-secret.ts` in the root of your project to perform the necessary code changes.
    Changes to the deployment setup might still be necessary.

- f8ae0843c: API Generator: Add support for disabling sort/filter using the `@CrudField()` decorator for embeddables
- d535e3207: Improve error message for empty IDs arrays in `@AffectedEntity`
- 44ec9eb3f: Redirects: Add `redirectBySource` query that can be used to query for a single redirect by source
- 3ea66fb38: Add support for user impersonation

    Prerequisites for setups with separate domains for admin and api: `credentials: "include"` must be set in the `createApolloClient` function in the admin.

    Adds an "Impersonation" button to the detail view of a user in the User Permissions admin panel. The impersonation can be exited by clicking the button in the user's info on the top right.

### Patch Changes

- 700ddc340: Fix copy/paste for documents containing a `DamFileDownloadLinkBlock`
- 979d5f455: Improve error message in `Migration20240702123233`

    `Migration20240702123233` adds a valid file extension to every DamFile#name that doesn't have an extension yet.
    Previously, the migration crashed without a helpful error message if the mimetype of a file wasn't in [mime-db](https://www.npmjs.com/package/mime-db).
    Now, the migration throws an error including the problematic mimetype.

- b03f3dfc1: Call `createUserFromRequest` before `createUserFromIdToken`

    The latter is marked as deprecated and should only be used if the
    first one is not defined.

- cc2a11781: Redirects: Improve GraphQL API performance by preloading the page tree to speed up target page lookup

    Also, increase the maximum limit from 100 to 1000.

- 72cf8fd12: Treat `null` and `undefined` scope dimensions the same in `AccessControlService#isAllowed`

    Optional scope dimensions may sometimes be `null` or `undefined` depending on how the scope object is created.
    For instance, when the scope is loaded from the database, the optional dimension will be `null`, but when the scope is coming from GraphQL, the dimension can be `undefined`.
    Due to strict equality comparison, this led to incorrect access control checks in `AccessControlService#isAllowed`.
    This is now prevented by treating `null` and `undefined` dimensions as the same when checking the scope.

- 6b0ecebed: DAM: Fix/set cache-control headers
    - Public endpoints should cache files for 1 day
    - Private endpoints should cache files for 1 year - but only in local caches (not CDN)

- 6f931911c: Avoid duplicate file extension in `createFileUploadInputFromUrl`
- Updated dependencies [9e2b0fac8]
    - @comet/blocks-api@7.6.0

## 7.5.0

### Minor Changes

- f2da11db1: API Generator: Add support for position field

    Add a field named `position` to enable this feature. This field will hold and update the position. This should be an integer number field >= 1. It's also possible to define fields (in CrudGenerator-Decorator) to group position by.

- 5a48ae482: Add file size to `DamFileDownloadLinkBlock`
- 216d93a10: File Uploads: Add image endpoint

    Add support for viewing images in the browser.
    This can be useful for file upload previews, profile pictures etc.
    The image URL can be obtained by querying the `imageUrl` field of the `FileUpload` type.
    A `resizeWidth` argument needs to be provided.

    **Example**

    ```graphql
    query Product($id: ID!) {
        product(id: $id) {
            id
            updatedAt
            priceList {
                id
                imageUrl(resizeWidth: 640)
            }
        }
    }
    ```

### Patch Changes

- @comet/blocks-api@7.5.0

## 7.4.2

### Patch Changes

- @comet/blocks-api@7.4.2

## 7.4.1

### Patch Changes

- @comet/blocks-api@7.4.1

## 7.4.0

### Minor Changes

- f1d9e449b: Support filtering for document types in the `paginatedPageTreeNodes` query

    **Example**

    ```graphql
    query PredefinedPages($scope: PageTreeNodeScopeInput!) {
        paginatedPageTreeNodes(scope: $scope, documentType: "PredefinedPage") {
            nodes {
                id
            }
        }
    }
    ```

- cab7c427a: Add support for downloading previously uploaded files to `FileUploadField`
- bfb8f04e6: Add `VimeoVideoBlock` to support Vimeo videos
- a97019016: File Uploads: Add download endpoint

    The endpoint can be enabled by providing the `download` option in the module config:

    ```ts
    FileUploadsModule.register({
      /* ... */,
      download: {
        secret: "your secret",
      },
    })
    ```

### Patch Changes

- @comet/blocks-api@7.4.0

## 7.3.2

### Patch Changes

- @comet/blocks-api@7.3.2

## 7.3.1

### Patch Changes

- @comet/blocks-api@7.3.1

## 7.3.0

### Patch Changes

- c130adc38: `BuildsService`: Start all jobs that match the scope exactly

    Previously, the first job that matched the scope exactly would be started, and the rest would be ignored. This has been fixed so that all jobs that match the scope exactly are started.
    - @comet/blocks-api@7.3.0

## 7.2.1

### Patch Changes

- c66336963: Fix bug in `DamVideoBlock` that caused the block to crash if no video file was selected

    The block used to crash if no video was selected because the `DamVideoBlockTransformerService` returned an empty object.
    This left the `previewImage` state in the admin `undefined` causing `state2Output` to fail.
    - @comet/blocks-api@7.2.1

## 7.2.0

### Patch Changes

- @comet/blocks-api@7.2.0

## 7.1.0

### Minor Changes

- 19d53c407: Add Sentry module to simplify integration with Sentry.

    ### Usage:

    ```ts
    // main.ts

    app.use(Sentry.Handlers.requestHandler());
    app.use(Sentry.Handlers.tracingHandler());
    app.use(Sentry.Handlers.errorHandler());
    ```

    ```ts
    // app.module.ts

    SentryModule.forRootAsync({
        dsn: "sentry_dsn_url",
        environment: "dev",
        shouldReportException: (exception) => {
            // Custom logic to determine if the exception should be reported
            return true;
        },
    }),
    ```

### Patch Changes

- 87f74d307: Sort the keys in content scopes returned by `UserPermissionsService` alphabetically

    This fixes issues when comparing content scopes after converting them to strings via `JSON.stringify()`.

    This specifically fixes a bug on the UserPermissionsPage:
    When the `availableContentScopes` passed to the `UserPermissionsModule` weren't sorted alphabetically, the allowed scopes wouldn't be displayed correctly in the UI.
    - @comet/blocks-api@7.1.0

## 7.0.0

### Major Changes

- 6ac10edf1: Remove `download` helper

    Use `createFileUploadInputFromUrl` instead.

- 9a1b01669: Remove CDN config from DAM

    It was a bad idea to introduce this in the first place, because `@comet/cms-api` should not be opinionated about how the CDN works.

    Modern applications require all traffic to be routed through a CDN. Cloudflare offers a tunnel, which made the origin-check obsolete, so we introduced a flag to disable the origin check.

    Also changes the behavior of the `FilesService::createFileUrl()`-method which now expects an options-object as second argument.

    ## How to migrate (only required if CDN is used):

    Remove the following env vars from the API

    ```
    DAM_CDN_ENABLED=
    DAM_CDN_DOMAIN=
    DAM_CDN_ORIGIN_HEADER=
    DAM_DISABLE_CDN_ORIGIN_HEADER_CHECK=false
    ```

    If you want to enable the origin check:
    1. Set the following env vars for the API

    ```
    CDN_ORIGIN_CHECK_SECRET="Use value from DAM_CDN_ORIGIN_HEADER to avoid downtime"
    ```

    _environment-variables.ts_

    ```
    @IsOptional()
    @IsString()
    CDN_ORIGIN_CHECK_SECRET: string;
    ```

    _config.ts_

    ```
    cdn: {
        originCheckSecret: envVars.CDN_ORIGIN_CHECK_SECRET,
    },
    ```

    2. Add CdnGuard

    ```
    // if CDN is enabled, make sure all traffic is either coming from the CDN or internal sources
    if (config.cdn.originCheckSecret) {
        app.useGlobalGuards(new CdnGuard({ headerName: "x-cdn-origin-check", headerValue: config.cdn.originCheckSecret }));
    }
    ```

    3. DNS changes might be required. `api.example.com` should point to CDN, CDN should point to internal API domain

- 6ac10edf1: Remove `FileUploadService`

    Use `createFileUploadInputFromUrl` instead of `FileUploadService#createFileUploadInputFromUrl`.

- 0588e212c: Remove `language` field from `User` object
    - Providing the locale is not mandatory for ID-Tokens
    - Does not have a real use case (better rely on the Accept-Language header of the browser to determine the language of the current user)

- 46b86ba5f: `FilesService#createFileDownloadUrl` now expects an options object as second parameter

    ```diff
    - this.filesService.createFileDownloadUrl(file, previewDamUrls)
    + this.filesService.createFileDownloadUrl(file, { previewDamUrls, relativeDamUrls })
    ```

- 0e6debb06: CRUD Generator: Remove `lastUpdatedAt` argument from update mutations
- ebf597120: Make `@nestjs/platform-express` a peer dependency

    Make sure that `@nestjs/platform-express` is installed in the application.

- e15927594: Support "real" dependency injection in `BlockData#transformToPlain`

    Previously we supported poor man's dependency injection using the `TransformDependencies` object in `transformToPlain`.
    This is now replaced by a technique that allows actual dependency injection.

    **Example**

    ```ts
    class NewsLinkBlockData extends BlockData {
        @BlockField({ nullable: true })
        id?: string;

        transformToPlain() {
            // Return service that does the transformation
            return NewsLinkBlockTransformerService;
        }
    }

    type TransformResponse = {
        news?: {
            id: string;
            slug: string;
        };
    };

    @Injectable()
    class NewsLinkBlockTransformerService implements BlockTransformerServiceInterface<NewsLinkBlockData, TransformResponse> {
        // Use dependency injection here
        constructor(@InjectRepository(News) private readonly repository: EntityRepository<News>) {}

        async transformToPlain(block: NewsLinkBlockData, context: BlockContext) {
            if (!block.id) {
                return {};
            }

            const news = await this.repository.findOneOrFail(block.id);

            return {
                news: {
                    id: news.id,
                    slug: news.slug,
                },
            };
        }
    }
    ```

    Adding this new technique results in a few breaking changes:
    - Remove dynamic registration of `BlocksModule`
    - Pass `moduleRef` to `BlocksTransformerMiddlewareFactory` instead of `dependencies`
    - Remove `dependencies` from `BlockData#transformToPlain`

    See the [migration guide](https://docs.comet-dxp.com/docs/migration-guide/migration-from-v6-to-v7) on how to migrate.

- 9bed75638: API Generator: Add new `dedicatedResolverArg` option to `@CrudField` to generate better API for Many-to-one-relations
    - Add foreign id as argument to create mutation
    - Add foreign id as argument to list query

- c3940df58: Replace `additionalMimeTypes` and `overrideAcceptedMimeTypes` in `DamModule#damConfig` with `acceptedMimeTypes`

    You can now add mime types like this:

    ```ts
    DamModule.register({
        damConfig: {
            acceptedMimeTypes: [...damDefaultAcceptedMimetypes, "something-else"],
        },
    });
    ```

    And remove them like this:

    ```ts
    DamModule.register({
        damConfig: {
            acceptedMimeTypes: damDefaultAcceptedMimetypes.filter((mimeType) => mimeType !== "application/zip"),
        },
    });
    ```

    Don't forget to also remove/add the mime types in the admin's `DamConfigProvider`

- 4485d1540: filtersToMikroOrmQuery: Move second argument (`applyFilter` callback) into an options object
- 28322b422: Refactor auth-decorators
    - Remove `@PublicApi()`-decorator
    - Rename `@DisableGlobalGuard()`-decorator to `@DisableCometGuards()`

    The `@DisableCometGuards()`-decorator will only disable the AuthGuard when no `x-include-invisible-content`-header is set.

- c3940df58: Rename `defaultDamAcceptedMimetypes` to `damDefaultAcceptedMimetypes`
- caefa1c5d: Rename `DateFilter` to `DateTimeFilter`

    This leaves room for a future DateFilter that only filters by date, not time.

    **Upgrading**
    1. Change import

    ```diff
    - import { DateFilter } from "@comet/cms-api";
    + import { DateTimeFilter } from "@comet/cms-api";
    ```

    2. Re-run API Generator.

- ebf597120: Remove unused/unnecessary peer dependencies

    Some dependencies were incorrectly marked as peer dependencies.
    If you don't use them in your application, you may remove the following dependencies:
    - Admin: `axios`
    - API: `@aws-sdk/client-s3`, `@azure/storage-blob` and `pg-error-constants`

- 6ac10edf1: Rename "public uploads" to "file uploads"

    The name "public uploads" was not fitting since the uploads can also be used for "private" uploads in the Admin.
    The feature was therefore renamed to "file uploads".

    This requires the following changes:
    - Use `FileUploadsModule` instead of `PublicUploadModule`
    - Use `FileUpload` instead of `PublicUpload`
    - Use `FileUploadsService` instead of `PublicUploadsService`
    - Change the upload URL from `/public-upload/files/upload` to `/file-uploads/upload`

- 17c7f79a2: Secure file uploads upload endpoint by default

    The `/file-uploads/upload` endpoint now requires the `fileUploads` permission by default.

    Use the `upload.public` option to make the endpoint public:

    ```diff
    FileUploadsModule.register({
        /* ... */,
    +   upload: {
    +       public: true,
    +   },
    }),
    ```

- b7560e3a7: Move `YouTubeVideoBlock` to `@cms` packages

    **Migrate**

    ```diff
    - import { YouTubeVideoBlock } from "@comet/blocks-admin";
    + import { YouTubeVideoBlock } from "@comet/cms-admin";
    ```

    ```diff
    - import { YouTubeVideoBlock } from "@comet/blocks-api";
    + import { YouTubeVideoBlock } from "@comet/cms-api";
    ```

- 1d2f54bee: Require `strategyName` in `createStaticCredentialsBasicStrategy`

    The `strategyName` is then used as SystemUser which allows to distinguish between different system users (e.g. activate logging)

- 2497a062f: API Generator: Remove support for `visible` boolean, use `status` enum instead.

    Recommended enum values: Published/Unpublished or Visible/Invisible or Active/Deleted or Active/Archived

    Remove support for update visibility mutation, use existing generic update instead

- fe22985d6: API Generator: Replace graphql-type-json with graphql-scalars for JSON columns

    **Upgrading**
    1. Install graphql-scalars: `npm install graphql-scalars`
    2. Uninstall graphql-type-json: `npm install graphql-type-json`
    3. Update imports:

        ```diff
        - import { GraphQLJSONObject } from "graphql-type-json";
        + import { GraphQLJSONObject } from "graphql-scalars";
        ```

- a58918893: Remove `aspectRatio` from `YouTubeBlock`

    The block's aspect ratio options (4x3, 16x9) proved too inflexible to be of actual use in an application. Therefore, the aspect ratio field was removed. It should be defined in the application instead.

    **Migrate**

    The block requires an aspect ratio in the site. It should be set using the `aspectRatio` prop (default: `16x9`):

    ```diff
     <YouTubeVideoBlock
       data={video}
    +  aspectRatio="9x16"
     />
    ```

- 4485d1540: API Generator: Remove generated service

    The `Service#getFindCondition` method is replaced with the new `gqlArgsToMikroOrmQuery` function, which detects an entity's searchable fields from its metadata.
    Consequently, the generated service isn't needed anymore and will therefore no longer be generated.
    Remove the service from the module after re-running the API Generator.

- 3ea123f68: Increase minimum supported version of `@mikro-orm/core`, `@mikro-orm/migrations`, and `@mikro-orm/postgresql` to v5.8.4
- 769bd72f0: Use the Next.js Preview Mode for the site preview

    The preview is entered by navigating to an API Route in the site, which has to be executed in a secured environment.
    In the API Route the current scope is checked (and possibly stored), then the client is redirected to the preview.

### Minor Changes

- 5e8713488: API Generator: Add support for filtering one-to-many relations by id
- f1d0f023d: API Generator: Add `list` option to `@CrudGenerator()` to allow disabling the list query

    Related DTO classes will still be generated as they might be useful for application code.

- bb04fb863: API Generator: Change default value for input field if property has no initializer

    Previously, the following property of an entity

    ```ts
    @Property({ type: types.date, nullable: true })
    @Field({ nullable: true })
    availableSince?: Date;
    ```

    resulted in the following input being generated:

    ```ts
    @IsNullable()
    @IsDate()
    @Field({ nullable: true })
    availableSince?: Date;
    ```

    This was problematic for two reasons:
    1.  The error message would be misleading when trying to create an entity without providing a value for the property. For example, a valid GraphQL mutation

        ```graphql
        mutation CreateProduct {
            createProduct(input: { title: "A", slug: "A", description: "FOO" }) {
                id
                availableSince
            }
        }
        ```

        would result in the following error:

        ```
        "isDate": "availableSince must be a Date instance"
        ```

    2.  Relying on the initializer as the default value is not obvious and appears somewhat magical.

    To address this, we now use `null` as the default value for nullable properties if no initializer is provided. If an initializer is provided, it is used as the default value.

- 8d920da56: CRUD Generator: Add support for date-only fields
- 36cdd70f1: InternalLinkBlock: add scope to targetPage in output

    This allows for example using the language from scope as url prefix in a multi-language site

- bfa94b74b: API Generator: Generate field resolver for root blocks

    This allows skipping the `@Field` annotation for root blocks in the entity and it doesn't need the field middleware anymore.

- f38ecc186: API Generator: Add support for enum array filter and sort
- 4485d1540: API Generator: Add `search` argument to `OneToManyFilter` and `ManyToManyFilter`

    Performs a search like the `search` argument in the list query.

- b7560e3a7: Add preview image to `YouTubeVideoBlock` and `DamVideoBlock`

    The `YouTubeVideoBlock` and the `DamVideoBlock` now support a preview image out of the box. For customisation the default `VideoPreviewImage` component can be overridden with the optional `renderPreviewImage` method.

    It is recommended to replace the custom implemented video blocks in the projects with the updated `YouTubeVideoBlock` and `DamVideoBlock` from the library.

- 2f0675b83: API Generator: Add support for filtering many-to-many relations by id

### Patch Changes

- 9c8a9a190: API Generator: Add missing type for integer fields in input type
- Updated dependencies [e15927594]
- Updated dependencies [ebf597120]
- Updated dependencies [b7560e3a7]
    - @comet/blocks-api@7.0.0

## 7.0.0-beta.6

### Patch Changes

- @comet/blocks-api@7.0.0-beta.6

## 7.0.0-beta.5

### Patch Changes

- @comet/blocks-api@7.0.0-beta.5

## 7.0.0-beta.4

### Major Changes

- b7560e3a7: Move `YouTubeVideoBlock` to `@cms` packages

    **Migrate**

    ```diff
    - import { YouTubeVideoBlock } from "@comet/blocks-admin";
    + import { YouTubeVideoBlock } from "@comet/cms-admin";
    ```

    ```diff
    - import { YouTubeVideoBlock } from "@comet/blocks-api";
    + import { YouTubeVideoBlock } from "@comet/cms-api";
    ```

- a58918893: Remove `aspectRatio` from `YouTubeBlock`

    The block's aspect ratio options (4x3, 16x9) proved too inflexible to be of actual use in an application. Therefore, the aspect ratio field was removed. It should be defined in the application instead.

    **Migrate**

    The block requires an aspect ratio in the site. It should be set using the `aspectRatio` prop (default: `16x9`):

    ```diff
     <YouTubeVideoBlock
       data={video}
    +  aspectRatio="9x16"
     />
    ```

- 3ea123f68: Increase minimum supported version of `@mikro-orm/core`, `@mikro-orm/migrations`, and `@mikro-orm/postgresql` to v5.8.4

### Minor Changes

- bfa94b74b: API Generator: Generate field resolver for root blocks

    This allows skipping the `@Field` annotation for root blocks in the entity and it doesn't need the field middleware anymore.

- b7560e3a7: Add preview image to `YouTubeVideoBlock` and `DamVideoBlock`

    The `YouTubeVideoBlock` and the `DamVideoBlock` now support a preview image out of the box. For customisation the default `VideoPreviewImage` component can be overridden with the optional `renderPreviewImage` method.

    It is recommended to replace the custom implemented video blocks in the projects with the updated `YouTubeVideoBlock` and `DamVideoBlock` from the library.

### Patch Changes

- Updated dependencies [b7560e3a7]
    - @comet/blocks-api@7.0.0-beta.4

## 7.0.0-beta.3

### Major Changes

- caefa1c5d: Rename `DateFilter` to `DateTimeFilter`

    This leaves room for a future DateFilter that only filters by date, not time.

    **Upgrading**
    1. Change import

    ```diff
    - import { DateFilter } from "@comet/cms-api";
    + import { DateTimeFilter } from "@comet/cms-api";
    ```

    2. Re-run API Generator.

- fe22985d6: API Generator: Replace graphql-type-json with graphql-scalars for JSON columns

    **Upgrading**
    1. Install graphql-scalars: `npm install graphql-scalars`
    2. Uninstall graphql-type-json: `npm install graphql-type-json`
    3. Update imports:

        ```diff
        - import { GraphQLJSONObject } from "graphql-type-json";
        + import { GraphQLJSONObject } from "graphql-scalars";
        ```

### Minor Changes

- 5e8713488: API Generator: Add support for filtering one-to-many relations by id

### Patch Changes

- 9c8a9a190: API Generator: Add missing type for integer fields in input type
    - @comet/blocks-api@7.0.0-beta.3

## 7.0.0-beta.2

### Minor Changes

- 2f0675b83: API Generator: Add support for filtering many-to-many-relations by id

### Patch Changes

- Updated dependencies [87ef5fa36]
    - @comet/blocks-api@7.0.0-beta.2

## 7.0.0-beta.1

### Major Changes

- c3940df58: Replace `additionalMimeTypes` and `overrideAcceptedMimeTypes` in `DamModule#damConfig` with `acceptedMimeTypes`

    You can now add mime types like this:

    ```ts
    DamModule.register({
        damConfig: {
            acceptedMimeTypes: [...damDefaultAcceptedMimetypes, "something-else"],
        },
    });
    ```

    And remove them like this:

    ```ts
    DamModule.register({
        damConfig: {
            acceptedMimeTypes: damDefaultAcceptedMimetypes.filter((mimeType) => mimeType !== "application/zip"),
        },
    });
    ```

    Don't forget to also remove/add the mime types in the admin's `DamConfigProvider`

- c3940df58: Rename `defaultDamAcceptedMimetypes` to `damDefaultAcceptedMimetypes`

### Minor Changes

- f38ecc186: API Generator: Add support for enum array filter and sort

### Patch Changes

- 10424c744: Fix `SvgImageBlock` in site by always loading `fileUrl`

## 7.0.0-beta.0

### Major Changes

- 9a1b01669: Remove CDN config from DAM

    It was a bad idea to introduce this in the first place, because `@comet/cms-api` should not be opinionated about how the CDN works.

    Modern applications require all traffic to be routed through a CDN. Cloudflare offers a tunnel, which made the origin-check obsolete, so we introduced a flag to disable the origin check.

    Also changes the behavior of the `FilesService::createFileUrl()`-method which now expects an options-object as second argument.

    ## How to migrate (only required if CDN is used):

    Remove the following env vars from the API

    ```
    DAM_CDN_ENABLED=
    DAM_CDN_DOMAIN=
    DAM_CDN_ORIGIN_HEADER=
    DAM_DISABLE_CDN_ORIGIN_HEADER_CHECK=false
    ```

    If you want to enable the origin check:
    1. Set the following env vars for the API

    ```
    CDN_ORIGIN_CHECK_SECRET="Use value from DAM_CDN_ORIGIN_HEADER to avoid downtime"
    ```

    _environment-variables.ts_

    ```
    @IsOptional()
    @IsString()
    CDN_ORIGIN_CHECK_SECRET: string;
    ```

    _config.ts_

    ```
    cdn: {
        originCheckSecret: envVars.CDN_ORIGIN_CHECK_SECRET,
    },
    ```

    2. Add CdnGuard

    ```
    // if CDN is enabled, make sure all traffic is either coming from the CDN or internal sources
    if (config.cdn.originCheckSecret) {
        app.useGlobalGuards(new CdnGuard({ headerName: "x-cdn-origin-check", headerValue: config.cdn.originCheckSecret }));
    }
    ```

    3. DNS changes might be required. `api.example.com` should point to CDN, CDN should point to internal API domain

- f74544524: Change language field in User and CurrentUser to locale
- 0588e212c: Remove `locale`-field from `User`-object
    - Providing the locale is not mandatory for ID-Tokens
    - Does not have a real use case (better rely on the Accept-Language header of the browser to determine the language of the current user)

- 46b86ba5f: `FilesService#createFileDownloadUrl` now expects an options object as second parameter

    ```diff
    - this.filesService.createFileDownloadUrl(file, previewDamUrls)
    + this.filesService.createFileDownloadUrl(file, { previewDamUrls, relativeDamUrls })
    ```

- 0e6debb06: CRUD Generator: Remove `lastUpdatedAt` argument from update mutations
- ebf597120: Make `@nestjs/platform-express` a peer dependency

    Make sure that `@nestjs/platform-express` is installed in the application.

- e15927594: Support "real" dependency injection in `BlockData#transformToPlain`

    Previously we supported poor man's dependency injection using the `TransformDependencies` object in `transformToPlain`.
    This is now replaced by a technique that allows actual dependency injection.

    **Example**

    ```ts
    class NewsLinkBlockData extends BlockData {
        @BlockField({ nullable: true })
        id?: string;

        transformToPlain() {
            // Return service that does the transformation
            return NewsLinkBlockTransformerService;
        }
    }

    type TransformResponse = {
        news?: {
            id: string;
            slug: string;
        };
    };

    @Injectable()
    class NewsLinkBlockTransformerService implements BlockTransformerServiceInterface<NewsLinkBlockData, TransformResponse> {
        // Use dependency injection here
        constructor(@InjectRepository(News) private readonly repository: EntityRepository<News>) {}

        async transformToPlain(block: NewsLinkBlockData, context: BlockContext) {
            if (!block.id) {
                return {};
            }

            const news = await this.repository.findOneOrFail(block.id);

            return {
                news: {
                    id: news.id,
                    slug: news.slug,
                },
            };
        }
    }
    ```

    Adding this new technique results in a few breaking changes:
    - Remove dynamic registration of `BlocksModule`
    - Pass `moduleRef` to `BlocksTransformerMiddlewareFactory` instead of `dependencies`
    - Remove `dependencies` from `BlockData#transformToPlain`

    See the [migration guide](https://docs.comet-dxp.com/docs/migration-guide/migration-from-v6-to-v7) on how to migrate.

- 9bed75638: API Generator: Add new `dedicatedResolverArg` option to `@CrudField` to generate better API for Many-to-one-relations
    - Add foreign id as argument to create mutation
    - Add foreign id as argument to list query

- 28322b422: Refactor auth-decorators
    - Remove `@PublicApi()`-decorator
    - Rename `@DisableGlobalGuard()`-decorator to `@DisableCometGuards()`

    The `@DisableCometGuards()`-decorator will only disable the AuthGuard when no `x-include-invisible-content`-header is set.

- ebf597120: Remove unused/unnecessary peer dependencies

    Some dependencies were incorrectly marked as peer dependencies.
    If you don't use them in your application, you may remove the following dependencies:
    - Admin: `axios`
    - API: `@aws-sdk/client-s3`, `@azure/storage-blob` and `pg-error-constants`

- 2497a062f: API Generator: Remove support for `visible` boolean, use `status` enum instead.

    Recommended enum values: Published/Unpublished or Visible/Invisible or Active/Deleted or Active/Archived

    Remove support for update visibility mutation, use existing generic update instead

- 769bd72f0: Uses the Next.JS Preview mode for the site preview

    The preview is entered by navigating to an API-Route in the site, which has to be executed in a secured environment.
    In the API-Routes the current scope is checked (and possibly stored), then the client is redirected to the Preview.

    // TODO Move the following introduction to the migration guide before releasing

    Requires following changes to site:
    - Import `useRouter` from `next/router` (not exported from `@comet/cms-site` anymore)
    - Import `Link` from `next/link` (not exported from `@comet/cms-site` anymore)
    - Remove preview pages (pages in `src/pages/preview/` directory which call `createGetUniversalProps` with preview parameters)
    - Remove `createGetUniversalProps`
        - Just implement `getStaticProps`/`getServerSideProps` (Preview Mode will SSR automatically)
        - Get `previewData` from `context` and use it to configure the GraphQL Client
    - Add `SitePreviewProvider` to `App` (typically in `src/pages/_app.tsx`)
    - Provide a protected environment for the site
        - Make sure that a Authorization-Header is present in this environment
        - Add a Next.JS API-Route for the site preview (eg. `/api/site-preview`)
        - Call `getValidatedSitePreviewParams()` in the API-Route (calls the API which checks the Authorization-Header with the submitted scope)
        - Use the `path`-part of the return value to redirect to the preview

    Requires following changes to admin
    - The `SitesConfig` must provide a `sitePreviewApiUrl`

### Minor Changes

- f1d0f023d: API Generator: Add `list` option to `@CrudGenerator()` to allow disabling the list query

    Related DTO classes will still be generated as they might be useful for application code.

- 36cdd70f1: InternalLinkBlock: add scope to targetPage in output

    This allows for example using the language from scope as url prefix in a multi-language site

- 1d2f54bee: Require `strategyName` in `createStaticCredentialsBasicStrategy`

    The `strategyName` is then used as SystemUser which allows to distinguish between different system users (e.g. activate logging)

### Patch Changes

- Updated dependencies [e15927594]
- Updated dependencies [ebf597120]
    - @comet/blocks-api@7.0.0-beta.0

## 6.17.1

### Patch Changes

- 76ca3bf98: Remove index signature from `ContentScope` interface

    This allows using scope DTOs without index signature in `@ScopedEntity()`.
    - @comet/blocks-api@6.17.1

## 6.17.0

### Minor Changes

- 9ddf65554: Require a file extension when changing the filename in the DAM

    Previously, files in the DAM could be renamed without restrictions.
    Files could have invalid extensions (for their mimetype) or no extension at all.
    This theoretically made the following attack possible:
    1. Creating a dangerous .exe file locally
    2. Renaming it to .jpg locally
    3. Uploading the file as a .jpg
    4. Renaming it to .exe in the DAM
    5. The file is now downloaded as .exe

    Now, filenames must always have an extension that matches their mimetype.
    This is enforced in the admin and API.
    Existing files without an extension are automatically assigned an extension via a DB migration.

- 9ddf65554: Loosen the filename slugification rules

    When uploading a file to the DAM, the filename is automatically slugified.
    Previously, the slugification used pretty strict rules without a good reason.

    Now, the rules were loosened allowing uppercase characters and most special characters.
    Also, slugify now uses the locale `en` instead of `de` for special character replacements.

### Patch Changes

- 5a9c49ab5: CronJobModule: Fix job creation if resulting name exceeds 63 characters
    - @comet/blocks-api@6.17.0

## 6.16.0

### Minor Changes

- 5e830f8d9: Add an [Azure AI Translator](https://azure.microsoft.com/en-us/products/ai-services/ai-translator) implementation of the content translation feature

    To use it, do the following:

    **API:**

    ```diff
    // app.module.ts
    export class AppModule {
        static forRoot(config: Config): DynamicModule {
            return {
                imports: [
                    // ...
    +               AzureAiTranslatorModule.register({
    +                   endpoint: envVars.AZURE_AI_TRANSLATOR_ENDPOINT,
    +                   key: envVars.AZURE_AI_TRANSLATOR_KEY,
    +                   region: envVars.AZURE_AI_TRANSLATOR_REGION,
    +               }),
                ],
    ```

    Users need the `translation` permission to use the translation feature.

    **Admin:**

    Wrap the section where you want to use the content translation with the `AzureAiTranslatorProvider` provider:

    ```tsx
    <AzureAiTranslatorProvider enabled={true}>{/*  ...  */}</AzureAiTranslatorProvider>
    ```

    Note: `AzureAiTranslatorProvider` automatically checks for the `translation` permission. The translation button is only shown for users with this permission.

### Patch Changes

- f7d405dfa: Fix the duplicate filename check in `FilesService#updateByEntity`

    Previously, we checked the existing file name (`entity.name`) for the check instead of the new name (`input.name`). This never resulted in an error.
    - @comet/blocks-api@6.16.0

## 6.15.1

### Patch Changes

- @comet/blocks-api@6.15.1

## 6.15.0

### Patch Changes

- 9b29afd87: Add missing `@RequiredPermission` to `createZip` route
- 0654f7bce: Handle unauthorized and unauthenticated correctly in error dialog

    The error dialog now presents screens according to the current state. Required to work in all conditions:
    - `CurrentUserProvider` must be beneath `MuiThemeProvider` and `IntlProvider` and above `RouterBrowserRouter`
    - `ErrorDialogHandler` must be parallel to `CurrentUserProvider`

- Updated dependencies [c7f5637bd]
    - @comet/blocks-api@6.15.0

## 6.14.1

### Patch Changes

- @comet/blocks-api@6.14.1

## 6.14.0

### Minor Changes

- 73dfb61c9: Add `PhoneLinkBlock` and `EmailLinkBlock`
- dddb03d1b: Add capability to generate alt texts and titles for images in DAM

    You can find instructions for adding this feature to your project [in the docs](https://docs.comet-dxp.com/docs/content-generation/).

- 73dfb61c9: Add `IsPhoneNumber` and `isPhoneNumber` validators to validate phone numbers

### Patch Changes

- b7dbd7a18: Export `DisablePermissionCheck` constant to enable usage in application code
- Updated dependencies [73dfb61c9]
- Updated dependencies [87ef5fa36]
    - @comet/blocks-api@6.14.0

## 6.13.0

### Minor Changes

- 2a5e00bfb: API Generator: Add `list` option to `@CrudGenerator()` to allow disabling the list query

    Related DTO classes will still be generated as they might be useful for application code.

- dcf3f70f4: Add `overrideAcceptedMimeTypes` configuration to DAM

    If set, only the mimetypes specified in `overrideAcceptedMimeTypes` will be accepted.

    You must configure `overrideAcceptedMimeTypes` in the API and the admin interface:

    API:

    ```diff
    // app.module.ts

    DamModule.register({
        damConfig: {
            // ...
    +       overrideAcceptedMimeTypes: ["image/png"],
            // ...
        },
        // ...
    }),
    ```

    Admin:

    ```diff
    // App.tsx

    <DamConfigProvider
        value={{
            // ...
    +       overrideAcceptedMimeTypes: ["image/png"],
        }}
    >
    ```

- 07a7291fe: Adjust `searchToMikroOrmQuery` function to reduce the amount of irrelevant results

    This is done by using a combination of AND- and OR-queries. For example, a search of `red shirt` won't give all products containing `red` OR `shirt` but rather returns all products that have the words `red` AND `shirt` in some column. The words don't have to be in the same column.

### Patch Changes

- 5bbb2ee76: API Generator: Don't add `skipScopeCheck` when the entity has a `@ScopedEntity()` decorator
- ebdd108f0: API Generator: Fix imports in generated code for more than one level deep relations
- b925f940f: API Generator: Support relation with primary key type `int` (in addition to `integer`)
    - @comet/blocks-api@6.13.0

## 6.12.0

### Minor Changes

- 3ee8c7a33: Add a `DamFileDownloadLinkBlock` that can be used to download a file or open it in a new tab

    Also, add new `/dam/files/download/:hash/:fileId/:filename` endpoint for downloading assets.

- 0597b1e0a: Add `DisablePermissionCheck` constant for use in `@RequiredPermission` decorator

    You can disable authorization for a resolver or operation by adding the decorator `@RequiredPermission(DisablePermissionCheck)`

### Patch Changes

- 67176820c: API CrudSingleGenerator: Run `transformToBlockData()` for block fields on create
- b158e6a2c: ChangesCheckerConsole: Start exactly matching job or all partially matching jobs

    Previously, the first job with a partially matching content scope was started.
    Doing so could lead to problems when multiple jobs with overlapping content scopes exist.
    For instance, jobs with the scopes `{ domain: "main", language: "de" }` and `{ domain: "main", language: "en" }` both partially match a change in `{ domain: "main", language: "de" }`.
    To fix this, we either start a single job if the content scope matches exactly or start all jobs with partially matching content scopes.
    - @comet/blocks-api@6.12.0

## 6.11.0

### Minor Changes

- 0db10a5f8: Add a console script to import redirects from a csv file

    You can use the script like this: `npm run console import-redirects file-to-import.csv`

    The CSV file must look like this:

    ```csv
    source;target;target_type;comment;scope_domain
    /test-source;/test-target;internal;Internal Example;main
    /test-source-external;https://www.comet-dxp.com/;external;External Example;secondary
    ```

### Patch Changes

- Updated dependencies [93a84b651]
    - @comet/blocks-api@6.11.0

## 6.10.0

### Minor Changes

- 536fdb85a: Add `createUserFromIdToken` to `UserService`-interface

    This allows to override the default implementation of creating the User-Object from the JWT when logging in via `createAuthProxyJwtStrategy`

- f528bc340: CronJobModule: Show logs for job run

### Patch Changes

- d340cabc2: DAM: Fix the duplicate name check when updating a file

    Previously, there were two bugs:
    1. In the `EditFile` form, the `folderId` wasn't passed to the mutation
    2. In `FilesService#updateByEntity`, the duplicate check was always done against the root folder if no `folderId` was passed

    This caused an error when saving a file in any folder if there was another file with the same name in the root folder.
    And it was theoretically possible to create two files with the same name in one folder (though this was still prevented by admin-side validation).

- 584d14d86: Only return duplicates within the same scope in the `FilesResolver#duplicates` field resolver

    As a side effect `FilesService#findAllByHash` now accepts an optional scope parameter.
    - @comet/blocks-api@6.10.0

## 6.9.0

### Minor Changes

- 94ac6b729: API Generator: Fix generated API for many-to-many-relations with custom relation entity

### Patch Changes

- Updated dependencies [8be9565d1]
    - @comet/blocks-api@6.9.0

## 6.8.0

### Minor Changes

- d6ca50a52: Enhanced the access log functionality to now skip logging for field resolvers in GraphQL context. This change improves the readability and relevance of our logs by reducing unnecessary entries.
- ebdbabc21: Extend `searchToMikroOrmQuery` function to support quoted search strings.

    Quotes searches can be done with single (`'...'`) or double quotation marks (`"..."`).

### Patch Changes

- 35efa037b: API-Generator: Remove unnecessary await for delete mutation
- d3a06fcaf: Prevent block-meta.json write in read-only file systems
- a696ec7b9: Handle DAM scope correctly in the `findCopiesOfFileInScope` query and the `importDamFileByDownload` mutation

    Previously, these endpoints would cause errors if no DAM scoping was used.

- Updated dependencies [be8664c75]
- Updated dependencies [90c6f192e]
- Updated dependencies [90c6f192e]
    - @comet/blocks-api@6.8.0

## 6.7.0

### Minor Changes

- 645f19df9: Add `nullable` param to `@AffectedEntity` to support id args that can be `null` or `undefined`
- a0506e103: API Generator: Support validator decorators for input generation

### Patch Changes

- 645f19df9: Fix mutations `moveDamFiles`, `copyFilesToScope`, `archiveDamFiles` and `restoreDamFiles` by adding `@AffectedEntity` to enable scope checks
- 8315f10cb: Fix order of `@RequiredPermission()` decorators

    Decorators defined on handlers should be considered before decorators defined on classes.

- 6eeaaa223: The CometAuthGuards now only creates the `CurrentUser` just on a request-basis and skips when called in a fieldResolver (e.g. when `fieldResolverEnhancers` contains `guards`).
    - @comet/blocks-api@6.7.0

## 6.6.2

### Patch Changes

- @comet/blocks-api@6.6.2

## 6.6.1

### Patch Changes

- 890795fda: Fix calculation of `totalCount` in `DependenciesService#getDependents`
    - @comet/blocks-api@6.6.1

## 6.6.0

### Minor Changes

- 6160119fe: Provide a `User`-interface that allows module augmentation and hence storing additional data.
- 38df2b4de: Add `userToLog`-option to AccessLogModule

### Patch Changes

- Updated dependencies [e880929d8]
    - @comet/blocks-api@6.6.0

## 6.5.0

### Minor Changes

- 2f64daa9b: Add `title` field to link block

    Perform the following steps to use it in an application:
    1. API: Use the new `createLinkBlock` factory to create the LinkBlock:

        ```ts
        import { createLinkBlock } from "@comet/cms-api";

        // ...

        const LinkBlock = createLinkBlock({
            supportedBlocks: { internal: InternalLinkBlock, external: ExternalLinkBlock, news: NewsLinkBlock },
        });
        ```

    2. Site: Pass the `title` prop to LinkBlock's child blocks:

    ```diff
    const supportedBlocks: SupportedBlocks = {
    -   internal: ({ children, ...props }) => <InternalLinkBlock data={props}>{children}</InternalLinkBlock>,
    +   internal: ({ children, title, ...props }) => <InternalLinkBlock data={props} title={title}>{children}</InternalLinkBlock>,
        // ...
    };
    ```

### Patch Changes

- Updated dependencies [2f64daa9b]
    - @comet/blocks-api@6.5.0

## 6.4.0

### Minor Changes

- 9ff9d9840: Support using a service in `@ScopedEntity()` decorator

    This can be useful when an entity's scope cannot be derived directly from the passed entity.
    For example, a `Page` document's scope is derived by the `PageTreeNode` the document is attached to, but there is no database relation between the two entities.

    For page tree document types you can use the provided `PageTreeNodeDocumentEntityScopeService`.

- 955182b09: Make permission-check for field-resolvers optional
- 322da3831: Add `@EntityInfo()` decorator

    Adding `@EntityInfo()` to an entity is necessary to correctly display dependencies in the admin application.
    You can find more information in [the docs](https://docs.comet-dxp.com/docs/dependencies/).

- 1910551c7: Log the correct user IP even if the app is behind a proxy

    The package [request-ip](https://www.npmjs.com/package/request-ip) is now used to get the actual user IP even if the app runs behind a proxy. Previously, the proxy's IP was logged.

- 2d1b9467a: createImageLinkBlock: Allow overriding name

    This allows using two different `ImageLink` blocks in one application.

    Perform the following steps to override the name:
    1. API: Add the name as second argument in the `createImageLinkBlock` factory:

        ```diff
        const MyCustomImageLinkBlock = createImageLinkBlock(
            { link: InternalLinkBlock },
        +   "MyCustomImageLink"
        );
        ```

    2. Admin: Set the `name` option in the `createImageLinkBlock` factory:

        ```diff
        const MyCustomImageLinkBlock = createImageLinkBlock({
            link: InternalLinkBlock,
        +   name: "MyCustomImageLink"
        });
        ```

### Patch Changes

- 8568153d8: API Generator: Add missing `ObjectQuery` import
- 1910551c7: Remove user name from access log

    We decided to remove the user name because of privacy concerns.

- bfc1a4614: API Generator: Correctly support default value for date fields
- b478a8b71: Don't fail in ChangesCheckerInterceptor because of stricter content scope check
- Updated dependencies [0efae68ff]
    - @comet/blocks-api@6.4.0

## 6.3.0

### Minor Changes

- fc1b16fe: Allow overriding the block context in `BlocksTransformerService#transformToPlain`

### Patch Changes

- e2e2114b: Fix parsing of `contentScopeAnnotation` in `KubernetesService#getContentScope`
    - @comet/blocks-api@6.3.0

## 6.2.1

### Patch Changes

- f1457306: Ignore user permissions when using system user

    The `UserPermissionsGuard` didn't allow requests when using a system user (e.g., basic authorization during site build).
    - @comet/blocks-api@6.2.1

## 6.2.0

### Minor Changes

- beeea1dd: Remove `availablePermissions`-option in `UserPermissionsModule`

    Simply remove the `Permission` interface module augmentation and the `availablePermissions`-option from the application.

- 151e1218: Support multiple `@AffectedEntity()`-decorators for a single function

### Patch Changes

- 04afb3ee: Fix attached document deletion when deleting a page tree node
- ad153c99: Always use preview DAM URLs in the admin application

    This fixes a bug where the PDF preview in the DAM wouldn't work because the file couldn't be included in an iFrame on the admin domain.

    We already intended to use preview URLs everywhere in [v5.3.0](https://github.com/vivid-planet/comet/releases/tag/v5.3.0#:~:text=Always%20use%20the%20/preview%20file%20URLs%20in%20the%20admin%20application). However, the `x-preview-dam-urls` header wasn't passed correctly to the `createFileUrl()` method everywhere. As a result, preview URLs were only used in blocks but not in the DAM. Now, the DAM uses preview URLs as well.

- Updated dependencies [75865caa]
    - @comet/blocks-api@6.2.0

## 6.1.0

### Minor Changes

- 7ea43eb3: Make the `UserService`-option of the `UserPermissionsModule` optional.

    The service is still necessary though for the Administration-Panel.

- 86cd5c63: Allow a callback for the `availableContentScopes`-option of the `UserPermissionsModule`

    Please be aware that when using this possibility to make sure to cache the
    response properly as this is called for every request to the API.

- 737ab3b9: Allow returning multiple content scopes in `ScopedEntity`-decorator
- f416510b: Remove `CurrentUserLoader` and `CurrentUserInterface`

    Overriding the the current user in the application isn't supported anymore when using the new `UserPermissionsModule`, which provides the current user DTO itself.

### Patch Changes

- ef84331f: Fix type of @RequiredPermission to accept a non-array string for a single permission
- 8e158f8d: Add missing `@RequiredPermission()` decorator to `FileLicensesResolver`
- 50184410: API Generator: Add missing `scope` argument and filter to `<entity>BySlug` query
- 1f6c58e8: API Generator: support GraphQLJSONObject input for fields that are not a InputType class
    - @comet/blocks-api@6.1.0

## 6.0.0

### Major Changes

- d20f59c0: Enhance CronJob module
    - Show latest job run on `CronJobsPage`
    - Add option to manually trigger cron jobs to `CronJobsPage`
    - Add subpage to `CronJobsPage` that shows all job runs

    Warning: Only include this module if all your users should be able to trigger cron jobs manually or you have sufficient access control in place.

    Includes the following breaking changes:
    - Rename `JobStatus` to `KubernetesJobStatus` to avoid naming conflicts
    - Rename `BuildRuntime` to `JobRuntime`

- b3ceaef1: Replace ContentScopeModule with UserPermissionsModule

    Breaking changes:
    - ContentScope-Module has been removed
    - canAccessScope has been moved to AccessControlService and refactored into isAllowed
    - contentScopes- and permissions-fields have been added to CurrentUser-Object
    - role- and rights-fields has been removed from CurrentUser-Object
    - AllowForRole-decorator has been removed
    - Rename decorator SubjectEntity to AffectedEntity
    - Add RequiredPermission-decorator and make it mandatory when using UserPermissionsModule

    Upgrade-Guide: tbd

### Patch Changes

- @comet/blocks-api@6.0.0

## 5.6.0

### Patch Changes

- Updated dependencies [fd10b801]
    - @comet/blocks-api@5.6.0

## 5.5.0

### Minor Changes

- bb2c76d8: Deprecate `FileUploadInterface` interface

    Use `FileUploadInput` instead.

- bb2c76d8: Deprecate `download` helper

    The helper is primarily used to create a `FileUploadInput` (previously `FileUploadInterface`) input for `FilesService#upload` while creating fixtures.
    However, the name of the helper is too generic to be part of the package's public API.
    Instead, use the newly added `FileUploadService#createFileUploadInputFromUrl`.

    **Example:**

    ```ts
    @Injectable()
    class ImageFixtureService {
        constructor(
            private readonly filesService: FilesService,
            private readonly fileUploadService: FileUploadService,
        ) {}

        async generateImage(url: string): Promise<FileInterface> {
            const upload = await this.fileUploadService.createFileUploadInputFromUrl(url);
            return this.filesService.upload(upload, {});
        }
    }
    ```

### Patch Changes

- @comet/blocks-api@5.5.0

## 5.4.0

### Minor Changes

- e146d8bb: Support the import of files from external DAMs

    To connect an external DAM, implement a component with the necessary logic (asset picker, upload functionality, ...). Pass this component to the `DamPage` via the `additionalToolbarItems` prop.

    ```tsx
    <DamPage
        // ...
        additionalToolbarItems={<ImportFromExternalDam />}
    />
    ```

    You can find an [example](demo/admin/src/dam/ImportFromUnsplash.tsx) in the demo project.

- 27bf643b: Add `PublicUploadsService` to public API

    The service can be used to programmatically create public uploads, such as when creating fixtures.

- df5c959c: Remove license types `MICRO` and `SUBSCRIPTION`

    The `LicenseType` enum no longer contains the values `MICRO` and `SUBSCRIPTION`. The database migration will automatically update all licenses of type `MICRO` or `SUBSCRIPTION` to `RIGHTS_MANAGED`.

### Patch Changes

- 60f5208e: Fix encoding of special characters in names of uploaded files

    For example:

    Previously:
    - `€.jpg` -> `a.jpg`
    - `ä.jpg` -> `ai.jpg`

    Now:
    - `€.jpg` -> `euro.jpg`
    - `ä.jpg` -> `ae.jpg`
    - @comet/blocks-api@5.4.0

## 5.3.0

### Minor Changes

- 570fdbc8: CRUD Generator: Add support for `ArrayType` fields in generated input
- 8d0e3ee1: CRUD Generator: Add support for enum arrays in input

### Patch Changes

- dfb3c840: CRUD Generator: Correctly support `type: "text"` fields in filter and sort
- c883d351: Consider filtered mimetypes when calculating the position of a DAM item in `DamItemsService`'s `getDamItemPosition()`

    Previously, the mimetypes were ignored, sometimes resulting in an incorrect position.

- Updated dependencies [920f2b85]
    - @comet/blocks-api@5.3.0

## 5.2.0

### Minor Changes

- bbc0a0a5: Add access logging to log information about the request to standard output. The log contains information about the requester and the request itself. This can be useful for fulfilling legal requirements regarding data integrity or for forensics.

    There are two ways to integrate logging into an application:

    **First option: Use the default implementation**

    ```ts
    imports: [
        ...
        AccessLogModule,
        ...
    ]
    ```

    **Second option: Configure logging**

    Use the `shouldLogRequest` to prevent logging for specific requests. For instance, one may filter requests for system users.

    ```ts
    imports: [
        ...
        AccessLogModule.forRoot({
            shouldLogRequest: ({user, req}) => {
                // do something
                return true; //or false
            },
        }),
        ...
    ]
    ```

    More information can be found in the documentation under 'Authentication > Access Logging'.

### Patch Changes

- 1a170b9b: API Generator: Use correct type for `where` when `getFindCondition` service method is not used
- 6b240a01: CRUD Generator: Correctly support `type: "text"` fields in input
    - @comet/blocks-api@5.2.0

## 5.1.0

### Patch Changes

- @comet/blocks-api@5.1.0

## 5.0.0

### Major Changes

- 9d3e8555: Add scoping to the DAM

    The DAM scoping can be enabled optionally. You can still use the DAM without scoping.

    To enable DAM scoping, you must

    In the API:
    - Create a DAM folder entity using `createFolderEntity({ Scope: DamScope });`
    - Create a DAM file entity using `createFileEntity({ Scope: DamScope, Folder: DamFolder });`
    - Pass the `Scope` DTO and the `File` and `Folder` entities when intializing the `DamModule`

    In the Admin:
    - Set `scopeParts` in the `DamConfigProvider` (e.g. `<DamConfigProvider value={{ scopeParts: ["domain"] }}>`)
    - Render the content scope indicator in the `DamPage`
        ```tsx
        <DamPage renderContentScopeIndicator={(scope) => <ContentScopeIndicator scope={scope} />} />
        ```

    You can access the current DAM scope in the Admin using the `useDamScope()` hook.

    See the [Demo project](https://github.com/vivid-planet/comet/pull/976) for an example on how to enable DAM scoping.

- 9d3e8555: Remove `File` entity export

    Depending on your use case, you may either use the file entity created by `createFileEntity()` in the application code, or the `FileInterface` export instead.

- 9d3e8555: Remove `Folder` entity export

    Depending on your use case, you may either use the folder entity created by `createFolderEntity()` in the application code, or the `FolderInterface` export instead.

- c19c9271: Rename the DAM entity classes to match their commonly used aliases (`File` -> `DamFile`, `Folder` -> `DamFolder`)

- 9d3e8555: Change `FilesService.upload()` method signature

    The method now accepts an options object with a `scope` field as second argument.

    **Before**

    ```ts
    await filesService.upload(file, folderId);
    ```

    **After**

    ```ts
    await filesService.upload(file, { folderId, scope });
    ```

- c91906d2: Move the `DiscoverService` from the `BlocksModule` to the new `DependenciesModule`

    The `discoverRootBlocks()` method now also returns the `graphqlObjectType` of an entity. Furthermore, a `discoverTargetEntities()` method was added that returns information about all potential dependency targets.

- c91906d2: Rename `BlockIndexService` to `DependenciesService` and move it from the `BlocksModule` to the new `DependenciesModule`.

    Following changes were made to the `DependenciesService`:
    - A stale-while-revalidate approach for refreshing the view was added to `refreshViews()`. If you need the view to be updated unconditionally, you must call the method with the new `force: true` option.
    - `getDependents()` and `getDependencies()` were added to fetch the dependents or dependencies of an entity instance from the view.

- dc130d16: Remove deprecated `SkipBuildInterceptor`

    The `SkipBuildInterceptor` was never intended to be part of the public API. If you want to skip a build for an operation, use the `@SkipBuild()` decorator instead.

- c91906d2: The `PageTreeModule` now requires the passed `PageTreeNode` entity to be named "PageTreeNode"
- API CRUD Generator:
    - a987e17c: Support relations in entities

### Minor Changes

- f2aa78c8: Improve undefined/null handling for update mutations
    - Add `@IsUndefinable()` and `@IsNull()` validators intended to be used in input types (similar, but more specific than `@IsOptional()` from `class-validator`)
    - Add custom `PartialType` intended to be used for update input types (similar to `@nestjs/mapped-types` but uses `@IsUndefinable()` instead of `@IsOptional()`)

- 9875e7d4: Support automatically importing DAM files into another scope when copying documents from one scope to another
- 8ed96981: Support copy/pasting DAM files across server instances by downloading the copied file
- 6b9787e6: Offer possibility to opt-out of creating a redirect when changing the slug of a page (previously, a redirect was always created)
- c49472c3: Add `calculateHashForFile()` method to `FilesService`
- 3a6dab1c: `searchToMikroOrmQuery()` now splits search string by spaces for a better search experience
- 621c9bd2: Extend configuration options for `createAuthProxyJwtStrategy()`. It's now possible to override the strategy and strategy options.
- c91906d2: Add `DependenciesResolverFactory` and `DependentsResolverFactory` to easily add field resolvers for the `dependencies` or `dependents` of an entity

    You can use the factories as follows:

    ```ts
    @Module({
        // ...
        providers: [ExampleResolver, DependenciesResolverFactory.create(Example), DependentsResolverFactory.create(Example)],
        // ...
    })
    export class ExampleModule {}
    ```

- c6e47a3f: Add `updatedAt` timestamp to `PageTreeNode`

    Adds an `updatedAt` timestamp to the`PageTreeNode` that is inferred from the attached documents. This timestamp can be used to sort the PageTree. One common use case is the `LatestContentUpdatesDashboardWidget`, which can now be limited to the current content scope.

    Note: The `updatedAt` timestamp is set to the current time when the migration is executed. You will need to write an additional migration if you want the timestamp to reflect the `updatedAt` timestamp of the active attached document.

- API CRUD Generator:
    - f2aa78c8: Update API CRUD Generator to allow partial update in update mutations:
        - passing `null` for a field means: set this field to null (e.g. a relation or a Date)
        - passing `undefined` for a field means: do not change this field (keep the previous value)

    - 6acd2d0a: Support default values

        Usage: Set a default value in the entity and it will be used as default in the generated input type. `null` for relations is also supported by setting the default value in the entity to `undefined`.

    - 1278e6d9: Generation of create/update/delete mutations is now optional

        Setting create/update/delete boolean of `@CrudGenerator()` decorator to false will skip the generation of these mutations

    - 17165e96: Support IDs of type string and integer (previously only UUID was supported)
    - 31c4779e: Add support for nested json and embedded properties

### Patch Changes

- 564f66d3: Allow `:`, `?`, `=` and `&` in redirect source paths
- b8e040ca: API Generator: Add support for TypeScript paths (e.g., `@src/`) by using the project's TSConfig
- 1a95f4cc: Add `@SkipBuild()` decorator to mutations without content changes
- c1502d14: Ignore field resolvers in `ChangesCheckerInterceptor`
- 11ec1bbf: Fix GQL Type for `damItemListPosition` query (before Float, now Int)
- 49e85432: Expiration of JWT will be checked now. If you use this strategy, please make sure that the JWT will be refreshed (e.g. set refresh in Auth-Proxy or use updated charts).
- 1cae2388: The `updatePageTreeNode` query no longer requires an `attachedDocument` argument
- cf49f3b9: `searchToMikroOrmQuery()` now ignores leading and trailing spaces. This fixes a bug where all rows were matched if there was a space before or after the search string.
- API CRUD Generator:
- 9f11ac1d: Support number fields (additional to DecimalType) in filter and sort generation
- da73c0c3: Prevent duplicate imports in generated files
- ed13b68d: Enums don't need to be exported from the entity file anymore
- b8e040ca: Add support for TypeScript paths (e.g., `@src/`) by using the project's TSConfig
- Updated dependencies [c10a86c6]
- Updated dependencies [c91906d2]
    - @comet/blocks-api@5.0.0

## 4.7.0

### Patch Changes

- @comet/blocks-api@4.7.0

## 4.6.0

### Patch Changes

- f6f7d4a4: Prevent slug change of home page in `updateNode()` and `updateNodeSlug()` of `PageTreeService`
    - @comet/blocks-api@4.6.0

## 4.5.0

### Patch Changes

- @comet/blocks-api@4.5.0

## 4.4.3

### Patch Changes

- @comet/blocks-api@4.4.3

## 4.4.2

### Patch Changes

- 896265c1: Fix improper validation of input when creating/updating page tree nodes or redirects
- cd07c107: Prevent the fileUrl from being exposed in the Site via the PixelImageBlock
    - @comet/blocks-api@4.4.2

## 4.4.1

### Patch Changes

- @comet/blocks-api@4.4.1

## 4.4.0

### Minor Changes

- d4960b05: Add loop toggle to YouTubeVideo block

### Patch Changes

- 53ce0682: get file stats from uploaded file in filestorage
- 11583624: Add content validation for SVG files to prevent the upload of SVGs containing JavaScript
- Updated dependencies [d4960b05]
    - @comet/blocks-api@4.4.0

## 4.3.0

### Minor Changes

- afc7a6b6: Add human readable label for publisher (cron jobs and jobs)
- b4264f18: Make changes checker scope-aware

### Patch Changes

- 44fbe3f9: add stream end when create files from buffer in filestorage
- 92f23a46: Change propagationPolicy for deleting jobs from default to Background

    Currently we use the default propagationPolicy for deleting jobs. This results in pods from jobs being deleted in k8s but not on OpenShift. With the value fixed to "Background", the jobs should get deleted on every system.
    Foreground would be blocking, so we use Background to be non blocking.
    - @comet/blocks-api@4.3.0

## 4.2.0

### Minor Changes

- 0fdb1b33: Add new extractGraphqlFields helper function that extracts requested fields from GraphQLResolveInfo

    Usage example:

    ```
    async products(@Info() info: GraphQLResolveInfo): Promise<PaginatedProducts> {
        const fields = extractGraphqlFields(info, { root: "nodes" });
        const options: FindOptions<Product, any> = { };
        if (fields.includes("category")) options.populate = ["category"];
        //alternative if graphql structure completely matches entities: options.populate = fields;
        const [entities, totalCount] = await this.repository.findAndCount({}, options);
    ```

### Patch Changes

- @comet/blocks-api@4.2.0

## 4.1.0

### Minor Changes

- 51466b1a: Add support for enum types to API CRUD Generator

### Patch Changes

- 51466b1a: Fix page tree node visibility update
    - @comet/blocks-api@4.1.0
