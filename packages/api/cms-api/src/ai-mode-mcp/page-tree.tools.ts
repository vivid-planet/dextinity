import { BadRequestException, Inject, Injectable, NotFoundException, type Type, UseFilters, UseGuards } from "@nestjs/common";
import { Tool } from "@nestjs/mcp";
import { z } from "zod";

import { CorePermission } from "../common/enum/core-permission.enum.js";
import type { PageTreeNodeBaseCreateInput, PageTreeNodeBaseUpdateInput } from "../page-tree/dto/page-tree-node.input.js";
import { PageTreeSlugAvailability } from "../page-tree/dto/page-tree-slug-availability.enum.js";
import { PAGE_TREE_CONFIG } from "../page-tree/page-tree.constants.js";
import type { PageTreeConfig } from "../page-tree/page-tree.module.js";
import { type PageTreeReadApi, PageTreeService } from "../page-tree/page-tree.service.js";
import { type PageTreeNodeInterface, PageTreeNodeVisibility } from "../page-tree/types.js";
import { contentScopesAreEqual } from "../user-permissions/content-scopes-are-equal.js";
import { AffectedEntity } from "../user-permissions/decorators/affected-entity.decorator.js";
import { RequiredPermission } from "../user-permissions/decorators/required-permission.decorator.js";
import type { ContentScope } from "../user-permissions/interfaces/content-scope.interface.js";
import { McpNotFoundFilter } from "./mcp-not-found.filter.js";
import { McpRefusalReasonFilter } from "./mcp-refusal-reason.filter.js";
import { McpSignedInUserGuard } from "./mcp-signed-in-user.guard.js";
import { validateMcpInput } from "./validate-mcp-input.js";

export interface PageTreeToolsOptions {
    PageTreeNode: Type<PageTreeNodeInterface>;
    /** The inputs of the page tree's create and update mutations, which the tools validate their input with. */
    PageTreeNodeCreateInput: Type<PageTreeNodeBaseCreateInput>;
    PageTreeNodeUpdateInput: Type<PageTreeNodeBaseUpdateInput>;
    /** The schema of the page tree's scope, which the agent passes to list the nodes of a scope. */
    scopeSchema: z.ZodType;
    /** The schema of the page tree's categories, e.g. `z.enum(PageTreeNodeCategory)`. */
    categorySchema: z.ZodType;
    /** The category a node at the root is added to unless the agent names one. */
    defaultCategory: string;
    /** The document types a node can be created with. The first one is the default. */
    documentTypes: [string, ...string[]];
    /**
     * Fields of the project's page tree node the agent reads and sets as well, e.g.
     * `{ userGroup: z.enum(UserGroup).default(UserGroup.all).describe("The users the node is shown to") }`. A created
     * node gets a field's default, an updated one keeps the value of a field left out.
     */
    additionalFields?: Record<string, z.ZodType>;
}

const refusedScopeReason = "You may not read the page tree of this scope.";
const refusedChangeReason = "You may not change the page tree of this scope.";

function slugNotAvailableError(slug: string, slugAvailability: PageTreeSlugAvailability): BadRequestException {
    return new BadRequestException(
        `The slug "${slug}" is ${slugAvailability.toLowerCase()}. Use check_slug_availability to find one that is available.`,
    );
}

function optionalForUpdate(schema: z.ZodType): z.ZodType {
    const schemaWithoutDefault = schema instanceof z.ZodDefault ? (schema.unwrap() as z.ZodType) : schema;
    return schema.description ? schemaWithoutDefault.optional().describe(schema.description) : schemaWithoutDefault.optional();
}

export function createPageTreeTools({
    PageTreeNode,
    PageTreeNodeCreateInput,
    PageTreeNodeUpdateInput,
    scopeSchema,
    categorySchema,
    defaultCategory,
    documentTypes,
    additionalFields = {},
}: PageTreeToolsOptions): Type<unknown> {
    const additionalFieldNames = Object.keys(additionalFields);

    const listPageTreeNodesParameters = z.object({
        scope: scopeSchema,
        category: categorySchema.optional().describe("Only return the nodes of this category"),
        documentType: z.string().optional().describe('Only return the nodes of this document type, e.g. "Page" or "Link"'),
        limit: z.number().int().min(1).max(500).default(100).describe("Max number of nodes to return, at most 500"),
        offset: z.number().int().min(0).default(0).describe("Offset for pagination"),
    });

    type ListPageTreeNodesParameters = Omit<z.infer<typeof listPageTreeNodesParameters>, "scope" | "category"> & {
        scope: ContentScope;
        category?: string;
    };

    const pageTreeNodeIdSchema = z.uuid().describe("The page tree node ID");
    const slugSchema = z.string().describe('URL slug of the node, unique among its siblings, e.g. "about-us"');

    const getPageTreeNodeParameters = z.object({
        id: pageTreeNodeIdSchema,
    });

    const getPageTreeNodeByPathParameters = z.object({
        scope: scopeSchema,
        path: z.string().describe('The URL path, e.g. "/about" or "/products/widget"'),
    });

    type GetPageTreeNodeByPathParameters = Omit<z.infer<typeof getPageTreeNodeByPathParameters>, "scope"> & { scope: ContentScope };

    const checkSlugAvailabilityParameters = z.object({
        scope: scopeSchema,
        parentId: z.uuid().optional().describe("ID of the parent node, left out for a node at the root of the page tree"),
        slug: slugSchema,
    });

    type CheckSlugAvailabilityParameters = Omit<z.infer<typeof checkSlugAvailabilityParameters>, "scope"> & { scope: ContentScope };

    const createPageTreeNodeParameters = z.object({
        scope: scopeSchema,
        category: categorySchema
            .optional()
            .describe(
                `The page tree a node at the root is added to, "${defaultCategory}" if left out. A child node is added to the page tree of its parent.`,
            ),
        name: z.string().describe("Name of the node, shown in the menus of the site"),
        slug: slugSchema,
        documentType: z.enum(documentTypes).default(documentTypes[0]).describe("Type of the document the node shows"),
        parentId: z.uuid().optional().describe("ID of the parent node, left out for a node at the root of the page tree"),
        pos: z.number().int().min(1).optional().describe("Position among its siblings, starting at 1, left out to add the node as the last one"),
        hideInMenu: z.boolean().optional().describe("Whether the node is hidden in the menus of the site"),
        ...additionalFields,
    });

    type CreatePageTreeNodeParameters = Omit<z.infer<typeof createPageTreeNodeParameters>, "scope" | "category"> & {
        scope: ContentScope;
        category?: string;
    };

    const updatePageTreeNodeParameters = z.object({
        id: pageTreeNodeIdSchema,
        name: z.string().optional().describe("New name of the node, left out to keep it"),
        slug: slugSchema.optional().describe("New slug of the node, left out to keep it"),
        hideInMenu: z.boolean().optional().describe("Whether the node is hidden in the menus of the site, left out to keep it"),
        ...Object.fromEntries(Object.entries(additionalFields).map(([name, schema]) => [name, optionalForUpdate(schema)])),
        createAutomaticRedirectsOnSlugChange: z
            .boolean()
            .default(true)
            .describe("Whether a changed slug adds redirects from the old paths of the node and its descendants"),
    });

    type UpdatePageTreeNodeParameters = z.infer<typeof updatePageTreeNodeParameters> & Record<string, unknown>;

    const updatePageTreeNodeVisibilityParameters = z.object({
        id: pageTreeNodeIdSchema,
        visibility: z.enum(PageTreeNodeVisibility).describe("Published shows the node on the site, Unpublished hides it, Archived also locks it"),
    });

    // The chat shows the user only the arguments of a call to approve, and an ID doesn't tell which node is deleted.
    const deletePageTreeNodeParameters = z.object({
        id: pageTreeNodeIdSchema,
        name: z.string().describe("The current name of the node, which the user sees when approving the deletion"),
        path: z.string().describe('The current path of the node, e.g. "/products/widget", which the user sees when approving the deletion'),
    });

    @Injectable()
    @RequiredPermission(CorePermission.pageTree)
    @UseGuards(McpSignedInUserGuard)
    class PageTreeTools {
        constructor(
            private readonly pageTreeService: PageTreeService,
            @Inject(PAGE_TREE_CONFIG) private readonly pageTreeConfig: PageTreeConfig,
        ) {}

        @Tool({
            name: "list_page_tree_nodes",
            description: `List the page tree nodes of a scope.
Returns per node its id, name, slug, path, visibility (Published, Unpublished or Archived), document type, parent id, category, and whether it is hidden in the menu, plus the total count.
With a category or a document type, only the matching nodes are returned: a totalCount of 0 means that none match, not that the page tree or the category is empty.
Use get_page_tree_node with a returned id for the node's children and attached document.`,
            inputSchema: listPageTreeNodesParameters,
            annotations: { readOnlyHint: true },
        })
        @UseFilters(new McpRefusalReasonFilter(refusedScopeReason))
        async listPageTreeNodes({ scope, category, documentType, limit, offset }: ListPageTreeNodesParameters) {
            const readApi = this.createReadApi();
            await readApi.preloadNodes(scope);
            const nodes = await readApi.getNodes({ scope, category, documentType, offset, limit });
            const totalCount = await readApi.getNodesCount({ scope, category, documentType });

            return { nodes: await Promise.all(nodes.map((node) => this.toNode(readApi, node))), totalCount };
        }

        @Tool({
            name: "get_page_tree_node",
            description: `Get a page tree node by ID, with its path, its parent nodes, its child nodes, and the ID of its attached document ("documentId").
To read the attached document, pass its "documentId" to the tool for the node's document type, e.g. get_page for a node of document type "Page".`,
            inputSchema: getPageTreeNodeParameters,
            annotations: { readOnlyHint: true },
        })
        @AffectedEntity(PageTreeNode)
        @UseFilters(new McpNotFoundFilter("page tree node"))
        async getPageTreeNode({ id }: z.infer<typeof getPageTreeNodeParameters>) {
            const readApi = this.createReadApi();
            const node = await readApi.getNode(id);
            if (!node) {
                throw new NotFoundException(`There is no page tree node ${id}.`);
            }

            return this.toNodeWithRelations(readApi, node);
        }

        @Tool({
            name: "get_page_tree_node_by_path",
            description: `Get the page tree node at a URL path of a scope, with the same details as get_page_tree_node.`,
            inputSchema: getPageTreeNodeByPathParameters,
            annotations: { readOnlyHint: true },
        })
        @UseFilters(new McpRefusalReasonFilter(refusedScopeReason))
        async getPageTreeNodeByPath({ scope, path }: GetPageTreeNodeByPathParameters) {
            const readApi = this.createReadApi();
            const node = await readApi.getNodeByPath(path, { scope });
            if (!node) {
                throw new NotFoundException(`There is no page tree node at ${path} in this scope.`);
            }

            return this.toNodeWithRelations(readApi, node);
        }

        @Tool({
            name: "check_slug_availability",
            description: `Check whether a slug can be used for a new page tree node under a parent node.
Answers "Available", "Taken" when a published or unpublished node already has the path, or "Reserved" when the path is reserved for the site or the slug is "home" anywhere but at the root.`,
            inputSchema: checkSlugAvailabilityParameters,
            annotations: { readOnlyHint: true },
        })
        @UseFilters(new McpRefusalReasonFilter(refusedChangeReason))
        async checkSlugAvailability({ scope, parentId, slug }: CheckSlugAvailabilityParameters) {
            if (parentId) {
                await this.getParentNodeInScope(parentId, scope);
            }

            return { availability: await this.pageTreeService.getSlugAvailability({ scope, parentId: parentId ?? null, slug }) };
        }

        @Tool({
            name: "create_page_tree_node",
            description: `Create a page tree node. It is created unpublished, except a node with the slug "home" at the root; use update_page_tree_node_visibility to publish it.
Use check_slug_availability first to find a slug that isn't taken.
The node has no document yet: save its first content with the tool for its document type, e.g. save_page for a node of document type "Page".`,
            inputSchema: createPageTreeNodeParameters,
            annotations: { readOnlyHint: false },
        })
        @UseFilters(new McpRefusalReasonFilter(refusedChangeReason))
        async createPageTreeNode({ scope, category: rootCategory = defaultCategory, documentType, ...parameters }: CreatePageTreeNodeParameters) {
            const parentNode = parameters.parentId ? await this.getParentNodeInScope(parameters.parentId, scope) : undefined;
            if (parentNode?.visibility === PageTreeNodeVisibility.Archived) {
                throw new BadRequestException("An archived page tree node can't get child nodes.");
            }
            // The admin shows each category as a tree of its own, which would miss a child of another category than its parent.
            const category = parentNode?.category ?? rootCategory;

            const input = await validateMcpInput({ ...parameters, attachedDocument: { type: documentType } }, PageTreeNodeCreateInput);
            const slugAvailability = await this.pageTreeService.getSlugAvailability({ scope, parentId: input.parentId ?? null, slug: input.slug });
            if (slugAvailability !== PageTreeSlugAvailability.Available) {
                throw slugNotAvailableError(input.slug, slugAvailability);
            }

            const node = await this.pageTreeService.createNode(input, category, scope);
            if (input.pos !== undefined) {
                await this.pageTreeService.updateNodePosition(node.id, { parentId: node.parentId, pos: input.pos });
            }

            return this.toChangedNode(node.id);
        }

        @Tool({
            name: "update_page_tree_node",
            description: `Change the name, slug, menu visibility${additionalFieldNames.map((name) => ` or ${name}`).join("")} of a page tree node. Fields left out keep their value.
A changed slug changes the paths of the node and its descendants; by default, redirects from the old paths are added. The slug of the node "home" can't be changed.`,
            inputSchema: updatePageTreeNodeParameters,
            annotations: { readOnlyHint: false },
        })
        @AffectedEntity(PageTreeNode)
        @UseFilters(new McpNotFoundFilter("page tree node"))
        async updatePageTreeNode({ id, ...parameters }: UpdatePageTreeNodeParameters) {
            const node = await this.getNode(id);
            if (node.visibility === PageTreeNodeVisibility.Archived) {
                throw new BadRequestException(`The page tree node ${id} is archived and can't be changed. Publish or unpublish it first.`);
            }
            if (node.slug === "home" && parameters.slug !== undefined && parameters.slug !== "home") {
                throw new BadRequestException('The slug of the page tree node "home" can\'t be changed.');
            }

            const input = await validateMcpInput(
                {
                    name: parameters.name ?? node.name,
                    slug: parameters.slug ?? node.slug,
                    hideInMenu: parameters.hideInMenu ?? node.hideInMenu,
                    ...Object.fromEntries(
                        additionalFieldNames.map((name) => [
                            name,
                            parameters[name] === undefined ? (node as unknown as Record<string, unknown>)[name] : parameters[name],
                        ]),
                    ),
                    createAutomaticRedirectsOnSlugChange: parameters.createAutomaticRedirectsOnSlugChange,
                },
                PageTreeNodeUpdateInput,
            );
            if (input.slug !== node.slug) {
                const slugAvailability = await this.pageTreeService.getSlugAvailability({
                    scope: node.scope as ContentScope,
                    parentId: node.parentId ?? null,
                    slug: input.slug,
                });
                if (slugAvailability !== PageTreeSlugAvailability.Available) {
                    throw slugNotAvailableError(input.slug, slugAvailability);
                }
            }

            await this.pageTreeService.updateNode(id, input);

            return this.toChangedNode(id);
        }

        @Tool({
            name: "update_page_tree_node_visibility",
            description: `Publish, unpublish, archive or restore a page tree node.
An archived node and its document can't be changed until it is published or unpublished again; if its slug was taken in the meantime, a number is added to it. The node "home" stays published.`,
            inputSchema: updatePageTreeNodeVisibilityParameters,
            annotations: { readOnlyHint: false },
        })
        @AffectedEntity(PageTreeNode)
        @UseFilters(new McpNotFoundFilter("page tree node"))
        async updatePageTreeNodeVisibility({ id, visibility }: z.infer<typeof updatePageTreeNodeVisibilityParameters>) {
            // Not refused for an archived node, as the updatePageTreeNodeVisibility mutation doesn't: this is how it is restored.
            const node = await this.getNode(id);
            if (node.slug === "home" && visibility !== PageTreeNodeVisibility.Published) {
                throw new BadRequestException('The page tree node "home" must stay published.');
            }

            await this.pageTreeService.updateNodeVisibility(id, visibility);

            return this.toChangedNode(id);
        }

        @Tool({
            name: "delete_page_tree_node",
            description: `Delete a page tree node for good, together with all its descendants and the documents attached to them. This can't be undone; to take a node off the site and keep it, archive it with update_page_tree_node_visibility instead.
Pass the node's current name and path as get_page_tree_node returns them, so that the user sees which node is deleted. A call whose name or path doesn't match the node is refused.
The node "home" can't be deleted.`,
            inputSchema: deletePageTreeNodeParameters,
            annotations: { readOnlyHint: false, destructiveHint: true },
        })
        @AffectedEntity(PageTreeNode)
        @UseFilters(new McpNotFoundFilter("page tree node"))
        async deletePageTreeNode({ id, name, path }: z.infer<typeof deletePageTreeNodeParameters>) {
            const readApi = this.createReadApi();
            const node = await readApi.getNodeOrFail(id);
            const nodePath = await readApi.nodePath(node);
            if (name !== node.name || path !== nodePath) {
                throw new BadRequestException(
                    `The page tree node ${id} is "${node.name}" at ${nodePath}, not "${name}" at ${path}. Make sure it is the node to delete, and pass its current name and path.`,
                );
            }
            if (!this.pageTreeConfig.allowPageDelete) {
                throw new BadRequestException(
                    "Deleting page tree nodes is turned off; archive the node with update_page_tree_node_visibility instead.",
                );
            }
            if (node.slug === "home") {
                throw new BadRequestException('The page tree node "home" can\'t be deleted.');
            }

            if (!(await this.pageTreeService.delete(node))) {
                throw new BadRequestException(`The page tree node ${id} couldn't be deleted.`);
            }

            return { deleted: id };
        }

        // `@AffectedEntity` has found the node and checked its scope.
        private async getNode(id: string): Promise<PageTreeNodeInterface> {
            return this.createReadApi().getNodeOrFail(id);
        }

        // Not a permission check, which `@RequiredPermission` makes for the scope. `PageTreeService` refuses a parent of
        // another scope too, but not an unknown one, and its message would reveal that the node exists in another scope.
        private async getParentNodeInScope(id: string, scope: ContentScope): Promise<PageTreeNodeInterface> {
            const node = await this.createReadApi().getNode(id);
            if (!node || !contentScopesAreEqual(node.scope, scope)) {
                throw new NotFoundException(`There is no page tree node ${id} in this scope.`);
            }
            return node;
        }

        private async toChangedNode(id: string) {
            const readApi = this.createReadApi();
            return this.toNode(readApi, await readApi.getNodeOrFail(id));
        }

        // The agent works on the admin's page tree, which shows unpublished and archived nodes too.
        private createReadApi(): PageTreeReadApi {
            return this.pageTreeService.createReadApi({ visibility: "all" });
        }

        private async toNode(readApi: PageTreeReadApi, node: PageTreeNodeInterface) {
            return {
                id: node.id,
                name: node.name,
                slug: node.slug,
                path: await readApi.nodePath(node),
                visibility: node.visibility,
                documentType: node.documentType,
                parentId: node.parentId,
                category: node.category,
                hideInMenu: node.hideInMenu,
                ...Object.fromEntries(additionalFieldNames.map((name) => [name, (node as unknown as Record<string, unknown>)[name]])),
            };
        }

        private async toNodeWithRelations(readApi: PageTreeReadApi, node: PageTreeNodeInterface) {
            const document = await this.pageTreeService.getActiveAttachedDocument(node.id, node.documentType);

            return {
                ...(await this.toNode(readApi, node)),
                scope: node.scope,
                documentId: document?.documentId ?? null,
                parentNodes: (await readApi.parentNodes(node)).map(({ id, name, slug }) => ({ id, name, slug })),
                childNodes: await Promise.all((await readApi.getChildNodes(node)).map((childNode) => this.toNode(readApi, childNode))),
            };
        }
    }

    return PageTreeTools;
}
