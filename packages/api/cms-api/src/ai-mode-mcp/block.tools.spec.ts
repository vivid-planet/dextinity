import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createMcpTestApp } from "./__tests__/ai-mode-mcp-test-app.js";

let mcpTestApp: Awaited<ReturnType<typeof createMcpTestApp>>;

beforeAll(async () => {
    mcpTestApp = await createMcpTestApp();
});

afterAll(async () => {
    await mcpTestApp?.close();
});

describe("BlockTools", () => {
    it("lists the root blocks of the project's entities and the blocks they nest", async () => {
        const { text, isError } = await mcpTestApp.callTool("list_available_blocks", {});

        expect(isError).toBe(false);
        expect(JSON.parse(text)).toEqual(["PageContent", "RichText"]);
    });

    it.each([
        ["list_available_blocks", {}],
        ["get_block_schema", { name: "RichText" }],
    ])("answers %s for a user without the pageTree permission", async (name, args) => {
        const { isError } = await mcpTestApp.callTool(name, args, "editorWithoutPageTree");

        expect(isError).toBe(false);
    });

    it("answers an unknown block name with the reason", async () => {
        const { text, isError } = await mcpTestApp.callTool("get_block_schema", { name: "Unknown" });

        expect(isError).toBe(true);
        expect(text).toBe('Unknown block "Unknown". Use the list_available_blocks tool to get the available block names.');
    });

    it("finds a block's schema regardless of the case of its name", async () => {
        const { text, isError } = await mcpTestApp.callTool("get_block_schema", { name: "richtext" });

        expect(isError).toBe(false);
        expect(JSON.parse(text)).toMatchObject({ name: "RichText" });
    });
});
