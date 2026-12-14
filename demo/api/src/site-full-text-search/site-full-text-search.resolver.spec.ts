import { type ContentScope, EntityInfoFullTextObject, type RequestContextInterface } from "@dextinity/cms-api";
import type { EntityManager } from "@mikro-orm/postgresql";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SiteFullTextSearchResolver } from "./site-full-text-search.resolver";

describe("SiteFullTextSearchResolver", () => {
    const scope: ContentScope = { domain: "main", language: "en" };
    const publicRequestContext = { includeInvisiblePages: undefined } as unknown as RequestContextInterface;
    const previewRequestContext = { includeInvisiblePages: ["unpublished"] } as unknown as RequestContextInterface;

    let findAndCount: ReturnType<typeof vi.fn>;
    let resolver: SiteFullTextSearchResolver;

    beforeEach(() => {
        findAndCount = vi.fn().mockResolvedValue([[], 0]);
        resolver = new SiteFullTextSearchResolver({ findAndCount } as unknown as EntityManager);
    });

    const getWhere = () => findAndCount.mock.calls[0][1];

    it("only searches entities the site can link to", async () => {
        await resolver.siteFullTextSearch("news", scope, 0, 10, publicRequestContext);

        expect(findAndCount).toHaveBeenCalledWith(EntityInfoFullTextObject, expect.anything(), expect.anything());
        expect(getWhere().entityName).toEqual({ $in: ["PageTreeNode", "News"] });
    });

    it("only searches the requested scope", async () => {
        await resolver.siteFullTextSearch("news", scope, 0, 10, publicRequestContext);

        expect(getWhere().scopes).toEqual({ $contains: [{ domain: "main", language: "en" }] });
    });

    it("only finds visible content outside of the preview", async () => {
        await resolver.siteFullTextSearch("news", scope, 0, 10, publicRequestContext);

        expect(getWhere().entityInfo).toEqual({ visible: true });
    });

    it("also finds invisible content in the preview", async () => {
        await resolver.siteFullTextSearch("news", scope, 0, 10, previewRequestContext);

        expect(getWhere()).not.toHaveProperty("entityInfo");
    });

    it("returns the entity info of the matches", async () => {
        const entityInfo = { id: "1", entityName: "News", name: "News 1", secondaryInformation: "news-1", visible: true };
        findAndCount.mockResolvedValue([[{ entityInfo }], 1]);

        const result = await resolver.siteFullTextSearch("news", scope, 0, 10, publicRequestContext);

        expect(result.nodes).toEqual([entityInfo]);
        expect(result.totalCount).toBe(1);
    });
});
