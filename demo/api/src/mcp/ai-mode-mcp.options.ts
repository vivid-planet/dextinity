import { fileURLToPath } from "node:url";

import type { AiModeMcpModuleOptions } from "@dextinity/cms-api";
import { DamFile } from "@src/dam/entities/dam-file.entity.js";
import { PagesModule } from "@src/documents/pages/pages.module.js";
import { PageTreeNodeCreateInput, PageTreeNodeUpdateInput } from "@src/page-tree/dto/page-tree-node.input.js";
import { PageTreeNode } from "@src/page-tree/entities/page-tree-node.entity.js";
import { PageTreeNodeCategory } from "@src/page-tree/page-tree-node-category.js";
import { UserGroup } from "@src/user-groups/user-group.js";
import { z } from "zod";

import { PageTools } from "./page.tools.js";

const domainSchema = z.string().describe('Domain, e.g. "main"');

/** The AI Mode's MCP server for Demo's page tree, DAM and pages. */
export function createAiModeMcpModuleOptions({ adminUrl }: { adminUrl: string }): AiModeMcpModuleOptions {
    return {
        adminUrl,
        blockMetaPath: fileURLToPath(new URL("../../block-meta.json", import.meta.url)),
        dam: { File: DamFile, scopeSchema: z.strictObject({ domain: domainSchema }).describe("Scope of the DAM") },
        pageTree: {
            PageTreeNode,
            PageTreeNodeCreateInput,
            PageTreeNodeUpdateInput,
            scopeSchema: z
                .strictObject({
                    domain: domainSchema,
                    language: z.string().describe('Language, e.g. "en"'),
                })
                .describe("Content scope of the page tree"),
            categorySchema: z.enum(PageTreeNodeCategory),
            defaultCategory: PageTreeNodeCategory.mainNavigation,
            documentTypes: ["Page", "Link", "PredefinedPage"],
            additionalFields: { userGroup: z.enum(UserGroup).default(UserGroup.all).describe("The users the node is shown to") },
        },
        // For the PagesService the page tools save pages with.
        imports: [PagesModule],
        tools: [PageTools],
    };
}
