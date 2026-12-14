import { createContext, type PropsWithChildren, useContext, useEffect, useRef, useState } from "react";

type McpToolCallListener = (toolName: string) => void;

type McpToolCallsStore = {
    notifyToolCallFinished: McpToolCallListener;
    subscribe: (listener: McpToolCallListener) => () => void;
};

function createMcpToolCallsStore(): McpToolCallsStore {
    const listeners = new Set<McpToolCallListener>();

    return {
        notifyToolCallFinished: (toolName) => {
            for (const listener of listeners) {
                listener(toolName);
            }
        },
        subscribe: (listener) => {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
    };
}

const McpToolCallsContext = createContext<McpToolCallsStore>(createMcpToolCallsStore());

export function McpToolCallsProvider({ children }: PropsWithChildren) {
    const [store] = useState(createMcpToolCallsStore);

    return <McpToolCallsContext.Provider value={store}>{children}</McpToolCallsContext.Provider>;
}

export function useMcpToolCallsStore() {
    return useContext(McpToolCallsContext);
}

/**
 * Calls the listener with the name of every tool of the MCP server that the agent called and that has finished, e.g.
 * to refetch what the tool changed.
 */
export function useAiModeMcpToolCallFinished(listener: McpToolCallListener) {
    const store = useMcpToolCallsStore();
    const listenerRef = useRef(listener);
    listenerRef.current = listener;

    useEffect(() => store.subscribe((toolName) => listenerRef.current(toolName)), [store]);
}

/**
 * Observes the calls of the MCP server's tools that the chat makes. The chat calls them from the browser with `fetch`
 * and tells the host nothing about them, so `fetch` is wrapped. Returns a function that stops observing.
 */
export function observeMcpToolCalls({ mcpServerUrl, onToolCallFinished }: { mcpServerUrl: string; onToolCallFinished: McpToolCallListener }) {
    const originalFetch = window.fetch;
    const mcpServerHref = new URL(mcpServerUrl, window.location.href).href;
    let isObserving = true;

    const observingFetch: typeof window.fetch = async (input, init) => {
        const toolNames = isObserving ? getCalledToolNames({ input, init, mcpServerHref }) : [];
        const response = await originalFetch.call(window, input, init);
        if (toolNames.length > 0) {
            // The answer may be a stream of server-sent events, which ends only once the tool has run.
            void response
                .clone()
                .text()
                .then(
                    () => {
                        if (isObserving) {
                            for (const toolName of toolNames) {
                                onToolCallFinished(toolName);
                            }
                        }
                    },
                    () => undefined,
                );
        }
        return response;
    };

    window.fetch = observingFetch;

    return () => {
        isObserving = false;
        // Another wrapper installed after this one still calls it, which then only passes the request on.
        if (window.fetch === observingFetch) {
            window.fetch = originalFetch;
        }
    };
}

function getCalledToolNames({ input, init, mcpServerHref }: { input: RequestInfo | URL; init?: RequestInit; mcpServerHref: string }): string[] {
    const url = input instanceof Request ? input.url : new URL(input, window.location.href).href;
    if (url !== mcpServerHref || typeof init?.body !== "string") {
        return [];
    }

    const messages = parseJsonRpcMessages(init.body);
    return messages.flatMap((message) => (isToolCall(message) ? [message.params.name] : []));
}

function parseJsonRpcMessages(body: string): unknown[] {
    try {
        const parsed: unknown = JSON.parse(body);
        return Array.isArray(parsed) ? parsed : [parsed];
    } catch {
        return [];
    }
}

function isToolCall(message: unknown): message is { method: "tools/call"; params: { name: string } } {
    if (typeof message !== "object" || message === null || !("method" in message) || message.method !== "tools/call") {
        return false;
    }
    const params = "params" in message ? message.params : undefined;
    return typeof params === "object" && params !== null && "name" in params && typeof params.name === "string";
}
