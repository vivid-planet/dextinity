import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { observeMcpToolCalls } from "./mcpToolCalls";

const mcpServerUrl = "/api/mcp";

function toolCallBody(name: string) {
    return JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: {} } });
}

describe("observeMcpToolCalls", () => {
    const originalFetch = window.fetch;
    let finishResponse: () => void;
    let fetchMock: typeof window.fetch;

    beforeEach(() => {
        fetchMock = vi.fn<typeof window.fetch>(
            async () =>
                new Response(
                    new ReadableStream({
                        start(controller) {
                            controller.enqueue(new TextEncoder().encode("event: message\n"));
                            finishResponse = () => controller.close();
                        },
                    }),
                ),
        );
        window.fetch = fetchMock;
    });

    afterEach(() => {
        window.fetch = originalFetch;
    });

    it("reports a tool call to the MCP server once its answer has ended", async () => {
        const onToolCallFinished = vi.fn();
        const stopObserving = observeMcpToolCalls({ mcpServerUrl, onToolCallFinished });

        const response = await window.fetch(new URL(mcpServerUrl, window.location.href), {
            method: "POST",
            body: toolCallBody("delete_page_tree_node"),
        });
        expect(onToolCallFinished).not.toHaveBeenCalled();

        finishResponse();
        await response.text();
        await vi.waitFor(() => expect(onToolCallFinished).toHaveBeenCalledWith("delete_page_tree_node"));
        stopObserving();
    });

    it.each([
        ["to another URL", "/api/graphql", toolCallBody("delete_page_tree_node")],
        ["that calls no tool", mcpServerUrl, JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" })],
    ])("ignores a request %s", async (_, url, body) => {
        const onToolCallFinished = vi.fn();
        const stopObserving = observeMcpToolCalls({ mcpServerUrl, onToolCallFinished });

        const response = await window.fetch(url, { method: "POST", body });
        finishResponse();
        await response.text();
        await new Promise((resolve) => setTimeout(resolve));

        expect(onToolCallFinished).not.toHaveBeenCalled();
        stopObserving();
    });

    it("restores fetch once it stops observing", () => {
        const stopObserving = observeMcpToolCalls({ mcpServerUrl, onToolCallFinished: vi.fn() });
        expect(window.fetch).not.toBe(fetchMock);

        stopObserving();

        expect(window.fetch).toBe(fetchMock);
    });
});
