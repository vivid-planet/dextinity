import { PGlite } from "@electric-sql/pglite";
import { ReflectMetadataProvider } from "@mikro-orm/decorators/legacy";
import { defineConfig, EntityCaseNamingStrategy, MikroORM } from "@mikro-orm/postgresql";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { EntityInfoObject } from "../entity-info/entity-info.object.js";
import type { CurrentUser } from "../user-permissions/dto/current-user.js";
import type { ContentScope } from "../user-permissions/interfaces/content-scope.interface.js";
import type { Permission } from "../user-permissions/user-permissions.types.js";
import { EntityInfoFullTextObject } from "./entities/entity-info-full-text.object.js";
import { FullTextSearchResolver } from "./full-text-search.resolver.js";
import type { FullTextSearchService } from "./full-text-search.service.js";
import { FullTextSnippetService } from "./full-text-snippet.service.js";

const rows = [
    { id: "main-page", type: "Page", text: "contact", requiredPermission: ["pageTree"], scopes: [{ domain: "main", language: "en" }] },
    { id: "main-de-page", type: "Page", text: "contact", requiredPermission: ["pageTree"], scopes: [{ domain: "main", language: "de" }] },
    { id: "secondary-page", type: "Page", text: "contact", requiredPermission: ["pageTree"], scopes: [{ domain: "secondary", language: "en" }] },
    { id: "main-news", type: "News", text: "contact", requiredPermission: ["news"], scopes: [{ domain: "main", language: "en" }] },
    { id: "shared", type: "Shared", text: "contact", requiredPermission: ["shared"], scopes: [{ domain: "main", language: null }] },
    { id: "product", type: "Product", text: "contact", requiredPermission: ["products"], scopes: null },
    { id: "main-file", type: "DamFile", text: "contact", requiredPermission: ["dam"], scopes: [{ domain: "main" }] },
    { id: "shared-file", type: "DamFile", text: "contact", requiredPermission: ["dam"], scopes: [{ domain: "main" }, { domain: "secondary" }] },
    { id: "Media", type: "Product", text: "Video blocks, image blocks and more blocks", requiredPermission: ["products"], scopes: null },
    { id: "Video", type: "Product", text: "Play blocks", requiredPermission: ["products"], scopes: null },
    { id: "Video blocks guide", type: "Product", text: "How to", requiredPermission: ["products"], scopes: null },
    { id: "Video blocks", type: "Product", text: "Overview", requiredPermission: ["products"], scopes: null },
];

const user: CurrentUser = {
    id: "b26d86a7-32bb-4c84-ab9d-d167dddd40ff",
    name: "User",
    email: "user@example.com",
    permissions: [
        { permission: "fullTextSearch", contentScopes: [{ domain: "main", language: "en" }] },
        { permission: "pageTree", contentScopes: [{ domain: "main", language: "en" }] },
        { permission: "products" as Permission, contentScopes: [{ domain: "*", language: "*" }] },
        { permission: "news" as Permission, contentScopes: [{ domain: "main", language: "*" }] },
    ],
};

const secondaryUser: CurrentUser = {
    ...user,
    permissions: [
        { permission: "fullTextSearch", contentScopes: [{ domain: "secondary", language: "en" }] },
        { permission: "products" as Permission, contentScopes: [{ domain: "secondary", language: "en" }] },
    ],
};

describe("FullTextSearchResolver", () => {
    let database: PGlite;
    let orm: MikroORM;
    let resolver: FullTextSearchResolver;

    beforeAll(async () => {
        database = new PGlite();
        await database.exec(`
            CREATE TABLE "EntityInfoFullText" ("id" text, "entityName" text, "type" text, "fullText" tsvector, "requiredPermission" text[], "scopes" jsonb);
            CREATE TABLE "EntityInfo" ("id" text, "entityName" text, "name" text, "secondaryInformation" text, "visible" boolean, "requiredPermission" text[]);
        `);
        for (const { id, type, text, requiredPermission, scopes } of rows) {
            await database.query(`INSERT INTO "EntityInfoFullText" VALUES ($1, 'Entity', $2, to_tsvector('simple', $1 || ' ' || $3), $4, $5)`, [
                id,
                type,
                text,
                requiredPermission,
                scopes && JSON.stringify(scopes),
            ]);
            await database.query(`INSERT INTO "EntityInfo" VALUES ($1, 'Entity', $1, NULL, true, $2)`, [id, requiredPermission]);
        }

        orm = await MikroORM.init(
            defineConfig({
                metadataProvider: ReflectMetadataProvider,
                dbName: "test-db",
                allowGlobalContext: true,
                namingStrategy: EntityCaseNamingStrategy,
                entities: [EntityInfoFullTextObject, EntityInfoObject],
            }),
        );
        // Runs the queries built by MikroORM in PostgreSQL (compiled to WebAssembly)
        const connection = orm.em.getConnection();
        connection.execute = (async (sql: string, params: unknown[] = [], method: "all" | "get" | "run" = "all") => {
            const result = await database.query(connection.getPlatform().formatQuery(sql, params));
            return method === "get" ? result.rows[0] : result.rows;
        }) as typeof connection.execute;
        resolver = new FullTextSearchResolver(orm.em, new FullTextSnippetService(orm.em), {} as FullTextSearchService);
    }, 30000);

    afterAll(async () => {
        await orm.close();
        await database.close();
    });

    function search(search: string, scope?: ContentScope, types?: string[], currentUser = user) {
        return resolver.myFullTextSearch({ search, scope, types, offset: 0, limit: 25 }, currentUser, { previewDamUrls: false });
    }

    async function findIds(scope?: ContentScope, currentUser = user) {
        const result = await search("contact", scope, undefined, currentUser);
        return result.nodes.map(({ id }) => id).sort();
    }

    it("doesn't find entities of a scope the user has no permission for", async () => {
        expect(await findIds({ domain: "secondary", language: "en" })).toEqual(["product"]);
    });

    it("finds entities of a scope the user has the permission for", async () => {
        expect(await findIds({ domain: "main", language: "en" })).toEqual(["main-news", "main-page", "product"]);
    });

    it("doesn't find entities of other scopes when searching with a partial scope", async () => {
        expect(await findIds({ domain: "main" })).toEqual(["main-news", "main-page", "product"]);
    });

    it("only finds entities of the scopes the user has the permission for when searching without a scope", async () => {
        expect(await findIds()).toEqual(["main-news", "main-page", "product"]);
        expect(await findIds({})).toEqual(["main-news", "main-page", "product"]);
    });

    it("finds entities without a scope when the user has the permission only in another scope", async () => {
        expect(await findIds({ domain: "main", language: "en" }, secondaryUser)).toEqual(["product"]);
    });

    it("checks the dimensions a content scope with a wildcard leaves out", async () => {
        const languageWildcardUser: CurrentUser = { ...user, permissions: [{ permission: "pageTree", contentScopes: [{ language: "*" }] }] };

        expect(await findIds(undefined, languageWildcardUser)).toEqual([]);
    });

    it("treats a missing dimension in the content scope like null", async () => {
        const sharedUser: CurrentUser = { ...user, permissions: [{ permission: "shared" as Permission, contentScopes: [{ domain: "main" }] }] };

        expect(await findIds(undefined, sharedUser)).toEqual(["shared"]);
    });

    it("finds entities whose scope has fewer dimensions than the requested scope", async () => {
        const damUser: CurrentUser = { ...user, permissions: [{ permission: "dam", contentScopes: [{ domain: "main", language: "en" }] }] };

        expect(await findIds({ domain: "main", language: "en" }, damUser)).toEqual(["main-file", "shared-file"]);
        expect(await findIds({ domain: "secondary", language: "en" }, damUser)).toEqual(["shared-file"]);
        expect(await findIds({ domain: "other", language: "en" }, damUser)).toEqual([]);
    });

    it("counts the results per type", async () => {
        const result = await search("contact", { domain: "main", language: "en" });

        expect(result.types).toEqual([
            { type: "News", count: 1 },
            { type: "Page", count: 1 },
            { type: "Product", count: 1 },
        ]);
        expect(result.totalCount).toBe(3);
    });

    it("returns only results of the given types, but counts the results of all types", async () => {
        const result = await search("contact", undefined, ["Product"]);

        expect(result.nodes.map(({ id }) => id)).toEqual(["product"]);
        expect(result.totalCount).toBe(1);
        expect(result.types).toEqual([
            { type: "News", count: 1 },
            { type: "Page", count: 1 },
            { type: "Product", count: 1 },
        ]);
    });

    it("orders by exact name, all terms in the name, some terms in the name, then content matches", async () => {
        const result = await search("video blocks");

        expect(result.nodes.map(({ name }) => name)).toEqual(["Video blocks", "Video blocks guide", "Video", "Media"]);
    });

    it("marks any of the terms in the names", async () => {
        const result = await search("video blocks");

        expect(result.nodes.map(({ name, nameHighlights }) => nameHighlights.map(({ start, end }) => name.slice(start, end)))).toEqual([
            ["Video", "blocks"],
            ["Video", "blocks"],
            ["Video"],
            [],
        ]);
    });
});
