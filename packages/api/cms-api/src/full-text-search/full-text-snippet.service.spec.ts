import { PGlite } from "@electric-sql/pglite";
import { Entity, PrimaryKey, Property, ReflectMetadataProvider } from "@mikro-orm/decorators/legacy";
import { BaseEntity, defineConfig, EntityCaseNamingStrategy, FullTextType, MikroORM } from "@mikro-orm/postgresql";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { BlockDataInterface } from "../blocks/block.js";
import { RootBlockType } from "../blocks/root-block-type.js";
import { CBlock } from "../blocks/search/test/blocks/A/CBlock.js";
import { EntityInfo } from "../entity-info/entity-info.decorator.js";
import { AttachedDocument } from "../page-tree/entities/attached-document.entity.js";
import { FullTextSnippetService } from "./full-text-snippet.service.js";

@Entity({ tableName: "Page" })
class Page extends BaseEntity {
    @PrimaryKey({ type: "uuid" })
    id!: string;

    @Property({ type: new RootBlockType(CBlock) })
    content!: BlockDataInterface;
}

@EntityInfo<Product>({ name: "title", fullText: "fullText" })
@Entity({ tableName: "Product" })
class Product extends BaseEntity {
    @PrimaryKey({ type: "uuid" })
    id!: string;

    @Property()
    title!: string;

    @Property()
    description!: string;

    @Property<Product>({ type: new FullTextType(), nullable: true, onUpdate: (product) => ({ A: product.title, D: product.description }) })
    fullText?: string;
}

const productId = "5b5b6a52-0c0a-4b0e-9a8c-8a7f8e1b1c01";
const pageId = "5b5b6a52-0c0a-4b0e-9a8c-8a7f8e1b1c02";
const pageTreeNodeId = "5b5b6a52-0c0a-4b0e-9a8c-8a7f8e1b1c03";

function row({ id, entityName, type, name }: { id: string; entityName: string; type: string; name: string }) {
    return { id, entityName, type, name, visible: true };
}

describe("FullTextSnippetService", () => {
    let database: PGlite;
    let orm: MikroORM;
    let service: FullTextSnippetService;

    beforeAll(async () => {
        database = new PGlite();
        await database.exec(`
            CREATE TABLE "Product" ("id" uuid, "title" text, "description" text, "fullText" tsvector);
            CREATE TABLE "Page" ("id" uuid, "content" jsonb);
            CREATE TABLE "PageTreeNodeDocument" ("id" uuid, "pageTreeNodeId" uuid, "type" text, "documentId" uuid);
        `);

        orm = await MikroORM.init(
            defineConfig({
                metadataProvider: ReflectMetadataProvider,
                dbName: "test-db",
                allowGlobalContext: true,
                namingStrategy: EntityCaseNamingStrategy,
                entities: [Product, Page, AttachedDocument],
            }),
        );
        // Runs the queries built by MikroORM in PostgreSQL (compiled to WebAssembly)
        const connection = orm.em.getConnection();
        connection.execute = (async (sql: string, params: unknown[] = [], method: "all" | "get" | "run" = "all") => {
            const result = await database.query(connection.getPlatform().formatQuery(sql, params));
            return method === "get" ? result.rows[0] : result.rows;
        }) as typeof connection.execute;

        const content = new RootBlockType(CBlock).convertToDatabaseValue(
            CBlock.blockInputFactory({ titleC: "Play the video blocks guide" }).transformToBlockData(),
        );
        await database.query(`INSERT INTO "Product" VALUES ($1, 'Cap', 'Absorbent cotton fabric', NULL)`, [productId]);
        await database.query(`INSERT INTO "Page" VALUES ($1, $2)`, [pageId, content]);
        await database.query(`INSERT INTO "PageTreeNodeDocument" VALUES (gen_random_uuid(), $1, 'Page', $2)`, [pageTreeNodeId, pageId]);

        service = new FullTextSnippetService(orm.em);
    }, 30000);

    afterAll(async () => {
        await orm.close();
        await database.close();
    });

    it("loads the text of an entity with the callback of its full-text property", async () => {
        const [result] = await service.addHighlights([row({ id: productId, entityName: "Product", type: "Product", name: "Cap" })], "cotton");

        expect(result.snippet?.text).toBe("Absorbent cotton fabric");
        expect(result.snippet?.highlights.map(({ start, end }) => result.snippet?.text.slice(start, end))).toEqual(["cotton"]);
    });

    it("loads the text of the document attached to a page tree node", async () => {
        const [result] = await service.addHighlights([row({ id: pageTreeNodeId, entityName: "PageTreeNode", type: "Page", name: "Home" })], "video");

        expect(result.snippet?.text).toBe("Play the video blocks guide");
        expect(result.snippet?.highlights.map(({ start, end }) => result.snippet?.text.slice(start, end))).toEqual(["video"]);
    });
});
