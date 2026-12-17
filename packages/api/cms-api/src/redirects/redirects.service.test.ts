import type { EntityManager } from "@mikro-orm/postgresql";
import { describe, expect, it, vi } from "vitest";

import { transformToBlockSave } from "../blocks/block.js";
import { createOneOfBlock } from "../blocks/factories/createOneOfBlock.js";
import { InternalLinkBlock } from "../page-tree/blocks/internal-link.block.js";
import type { PageTreeService } from "../page-tree/page-tree.service.js";
import type { PageTreeNodeInterface } from "../page-tree/types.js";
import type { RedirectsLinkBlock } from "./redirects.module.js";
import { RedirectsService } from "./redirects.service.js";
import { RedirectsExternalLinkBlock } from "./redirects-external-link.block.js";

vi.mock("./entities/resolve-redirect-entity.js", () => ({ resolveRedirectEntity: () => class Redirect {} }));

const linkBlock = createOneOfBlock(
    { supportedBlocks: { internal: InternalLinkBlock, external: RedirectsExternalLinkBlock }, allowEmpty: false },
    "RedirectsServiceTestLink",
) as unknown as RedirectsLinkBlock;

describe("RedirectsService", () => {
    describe("createAutomaticRedirects", () => {
        it("should save a complete internal link target", async () => {
            const node = { id: "b1b1b1b1-0000-4000-8000-000000000001" } as PageTreeNodeInterface;
            const pageTreeService = {
                createReadApi: () => ({ nodePath: async () => "/old-path", getChildNodes: async () => [] }),
            } as unknown as PageTreeService;
            const create = vi.fn((_entity: unknown, data: unknown) => data);
            const entityManager = { create, persist: () => ({ flush: async () => undefined }) } as unknown as EntityManager;

            await new RedirectsService(pageTreeService, linkBlock, entityManager).createAutomaticRedirects(node);

            const [, redirect] = create.mock.lastCall ?? [];
            const target = transformToBlockSave((redirect as { target: Parameters<typeof transformToBlockSave>[0] }).target);
            expect(target).toMatchObject({
                activeType: "internal",
                attachedBlocks: [{ type: "internal", props: { targetPageId: node.id, targetPageAnchor: null } }],
            });
        });
    });
});
