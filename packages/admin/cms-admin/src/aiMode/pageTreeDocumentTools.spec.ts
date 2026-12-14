import { describe, expect, it, vi } from "vitest";

import type { BlockContext } from "../blocks/context/BlockContext";
import { createBlocksBlock } from "../blocks/factories/createBlocksBlock";
import { createBlockSkeleton } from "../blocks/helpers/createBlockSkeleton";
import { BlockCategory, type BlockInterface } from "../blocks/types";
import type { AiModeEditableBlocks } from "./blockEditTool";
import { type AiModePageTreeDocumentState, createPageTreeDocumentTools } from "./pageTreeDocumentTools";
import { createTestToolHelpers } from "./testToolHelpers";

const state: AiModePageTreeDocumentState = {
    pageTreeNodeId: "1",
    documentType: "Page",
    documentId: "2",
    path: "/about-us",
    activeRootBlock: "content",
    hasChanges: true,
};

const createTextBlock = (name: string) =>
    ({
        ...createBlockSkeleton(),
        name,
        displayName: name,
        category: BlockCategory.TextAndContent,
        defaultValues: () => ({ text: "" }),
        output2State: async (output: Record<string, unknown>) => ({ text: output.text }),
    }) as unknown as BlockInterface;

const ContentBlock = createBlocksBlock({
    name: "PageContent",
    supportedBlocks: { richtext: createTextBlock("RichText"), heading: createTextBlock("Heading") },
});

const SeoBlock = {
    ...createBlockSkeleton(),
    name: "Seo",
    displayName: "SEO",
    category: BlockCategory.Other,
    defaultValues: () => ({ metaDescription: "" }),
    output2State: async (output: Record<string, unknown>) => ({ metaDescription: output.metaDescription }),
} as unknown as BlockInterface;

const contentBlock = (key: string, type = "richtext") => ({ key, type, visible: true, selected: false, slideIn: false, props: { text: key } });

function createEditableBlocks(blocks: Array<ReturnType<typeof contentBlock>> = []) {
    let states: Record<string, unknown> = { content: { blocks }, seo: { metaDescription: "Old" } };
    const editableBlocks: AiModeEditableBlocks = {
        roots: [
            { name: "content", block: ContentBlock, schemaBlockName: "PageContent" },
            { name: "seo", block: SeoBlock, schemaBlockName: "Seo" },
        ],
        blockContext: {} as BlockContext,
        getStates: () => states,
        updateStates: vi.fn((changedStates) => {
            states = { ...states, ...changedStates };
        }),
    };
    return {
        editableBlocks,
        getKeys: () => (states.content as { blocks: Array<{ key: string }> }).blocks.map(({ key }) => key),
        getStates: () => states,
    };
}

function getPageTool(name: string, { editableBlocks = createEditableBlocks().editableBlocks }: { editableBlocks?: AiModeEditableBlocks } = {}) {
    const clearTextSelection = vi.fn();
    const tool = createPageTreeDocumentTools({
        state,
        getDocumentSummary: () => ({ content: { blocks: [] } }),
        editableBlocks,
    }).find((candidate) => candidate.name === name);
    if (!tool) {
        throw new Error(`No page tool "${name}"`);
    }
    return {
        tool,
        call: (args: Record<string, unknown>) => tool.handler(args, createTestToolHelpers({ clearTextSelection })),
        clearTextSelection,
    };
}

it("keeps every description within 4096 characters, the limit for a tool description", () => {
    for (const tool of createPageTreeDocumentTools({
        state,
        getDocumentSummary: () => ({}),
        editableBlocks: createEditableBlocks().editableBlocks,
    })) {
        expect(tool.description.length, tool.name).toBeLessThanOrEqual(4096);
    }
});

describe("get_page_state", () => {
    it("returns the metadata and the summary of the open page", () => {
        const { call } = getPageTool("get_page_state");

        expect(call({})).toEqual({ ...state, document: { content: { blocks: [] } } });
    });
});

it("names the tools and the content after the document type", () => {
    const tools = createPageTreeDocumentTools({
        state: { ...state, documentType: "PredefinedPage" },
        getDocumentSummary: () => ({}),
        editableBlocks: createEditableBlocks().editableBlocks,
    });

    expect(tools.map(({ name }) => name)).toEqual(["get_predefined_page_state", "edit_predefined_page_blocks"]);
    expect(tools[1].description).toContain("Change any block of the predefined page currently open in the editor");
});

it("describes the requests the block editing tool is for as those of a page, unless the editor passes its own", () => {
    const createEditTool = (useCaseExamples?: string) =>
        createPageTreeDocumentTools({
            state,
            getDocumentSummary: () => ({}),
            editableBlocks: createEditableBlocks().editableBlocks,
            useCaseExamples,
        })[1];

    expect(createEditTool().description).toContain("add or remove a section, or reorder blocks.");
    expect(createEditTool("to change the URL it links to").description).toContain("rearranged — e.g. to change the URL it links to.");
    expect(createEditTool("to change the URL it links to").description).not.toContain("add or remove a section");
});

describe("edit_page_blocks", () => {
    it("is not read-only, so the chat asks the user to approve every call", () => {
        const { tool } = getPageTool("edit_page_blocks");

        expect(tool.readOnlyHint).toBe(false);
    });

    it("tells the agent where the schema lookup starts for each root", () => {
        const { tool } = getPageTool("edit_page_blocks");

        expect(tool.description).toContain("The routes start with 'content', the 'PageContent' block, 'seo', the 'Seo' block.");
    });

    it("applies the operations to the page's root blocks in one update and counts the changes", async () => {
        const { editableBlocks, getKeys, getStates } = createEditableBlocks([contentBlock("a"), contentBlock("b", "heading")]);
        const { call } = getPageTool("edit_page_blocks", { editableBlocks });

        const result = await call({
            operations: [
                { operation: "remove", route: "content/a" },
                { operation: "move", route: "content/b", index: 0 },
                { operation: "update", route: "seo", props: { metaDescription: "New" } },
            ],
        });

        expect(getKeys()).toEqual(["b"]);
        expect(getStates().seo).toEqual({ metaDescription: "New" });
        expect(editableBlocks.updateStates).toHaveBeenCalledTimes(1);
        expect(result).toMatchObject({ message: expect.stringMatching(/^Applied 2 changes to the page\. /) });
    });

    it("forgets the selected text once the change is applied, because the agent replaced it", async () => {
        const { editableBlocks } = createEditableBlocks([contentBlock("a")]);
        const { call, clearTextSelection } = getPageTool("edit_page_blocks", { editableBlocks });

        await call({ operations: [{ operation: "hide", route: "content/a" }] });

        expect(clearTextSelection).toHaveBeenCalledTimes(1);
    });

    it("keeps the selected text when nothing changed", async () => {
        const { editableBlocks } = createEditableBlocks([contentBlock("a")]);
        const { call, clearTextSelection } = getPageTool("edit_page_blocks", { editableBlocks });

        await call({ operations: [{ operation: "move", route: "content/a", index: 0 }] });

        expect(editableBlocks.updateStates).not.toHaveBeenCalled();
        expect(clearTextSelection).not.toHaveBeenCalled();
    });

    it("refuses an operation that lacks what it needs, before the page is changed", async () => {
        const { editableBlocks } = createEditableBlocks([contentBlock("a")]);
        const { call } = getPageTool("edit_page_blocks", { editableBlocks });

        await expect(async () => call({ operations: [{ operation: "update", props: {} }] })).rejects.toThrow(
            'Operation 1 ("update") needs a "route", the route of the block to act on, as get_page_state reports it.',
        );
        expect(editableBlocks.updateStates).not.toHaveBeenCalled();
    });
});
