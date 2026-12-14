import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { adminUrl, createMcpTestApp } from "./__tests__/ai-mode-mcp-test-app.js";

let mcpTestApp: Awaited<ReturnType<typeof createMcpTestApp>>;

beforeAll(async () => {
    mcpTestApp = await createMcpTestApp();
});

afterAll(async () => {
    await mcpTestApp?.close();
});

describe("MCP server of the AI Mode", () => {
    it("refuses a system user, whom the permission check lets through", async () => {
        const { text, isError } = await mcpTestApp.callTool("list_available_blocks", {}, "system");

        expect(isError).toBe(true);
        expect(text).toBe("The MCP server answers only a user signed in to the admin.");
    });
});

describe("MCP server of the AI Mode of a project without DAM and page tree", () => {
    let mcpTestAppWithoutFeatures: Awaited<ReturnType<typeof createMcpTestApp>>;

    beforeAll(async () => {
        mcpTestAppWithoutFeatures = await createMcpTestApp({ options: { dam: undefined, pageTree: undefined } });
    });

    afterAll(async () => {
        await mcpTestAppWithoutFeatures?.close();
    });

    it("offers only the block tools", async () => {
        const tools = await mcpTestAppWithoutFeatures.listTools();

        expect(tools.map(({ name }) => name).sort()).toEqual(["get_block_schema", "list_available_blocks"]);
    });
});

// The in-memory client skips the route, its guards, and the checks of the request's origin.
describe("HTTP endpoint of the AI Mode's MCP server", () => {
    async function listTools(headers: Record<string, string>) {
        return fetch(mcpTestApp.endpoint, {
            method: "POST",
            headers: {
                "content-type": "application/json",
                accept: "application/json, text/event-stream",
                "mcp-protocol-version": "2025-11-25",
                "x-test-user": "editor",
                ...headers,
            },
            body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
        });
    }

    it("answers the chat in the admin", async () => {
        const response = await listTools({ origin: adminUrl });

        expect(response.status).toBe(200);
        expect(await response.text()).toContain('"name":"get_dam_file"');
    });

    it("refuses a page of another site", async () => {
        const response = await listTools({ origin: "https://other.example.com" });

        expect(response.status).toBe(403);
    });

    it("refuses a user without the aiMode permission", async () => {
        const response = await listTools({ origin: adminUrl, "x-test-user": "editorWithoutAiMode" });

        expect(response.status).toBe(403);
    });

    it("ends the stream for the server's own messages without an error, because the server sends none", async () => {
        const response = await fetch(mcpTestApp.endpoint, { headers: { accept: "text/event-stream", origin: adminUrl, "x-test-user": "editor" } });

        expect(response.status).toBe(204);
        expect(response.body).toBeNull();
    });

    it("refuses the stream to a user without the aiMode permission", async () => {
        const response = await fetch(mcpTestApp.endpoint, {
            headers: { accept: "text/event-stream", origin: adminUrl, "x-test-user": "editorWithoutAiMode" },
        });

        expect(response.status).toBe(403);
    });
});
