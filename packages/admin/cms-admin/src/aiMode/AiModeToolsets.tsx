import { createContext, type PropsWithChildren, useContext, useEffect, useState, useSyncExternalStore } from "react";

/**
 * What the chat hands every tool call besides its arguments, for what the chat owns rather than the page.
 *
 * @experimental
 */
export type AiModeToolHelpers = {
    clearTextSelection: () => void;
    /**
     * For a tool that opens another page or view, so that the agent gets its result only once it can use the tools there.
     * Resolves with `result`, the tools the page added, and the tools of the previous page that are gone, once `isOpen`
     * returns true, or after a timeout with a note on why the page may not show its tools.
     */
    waitForOpenedPage: (options: AiModeWaitForOpenedPageOptions) => Promise<string>;
};

/** @experimental */
export type AiModeOpenedPageState = {
    /** The mounted toolsets, outermost first. */
    toolsets: AiModeToolsetOptions[];
    pathname: string;
};

/** @experimental */
export type AiModeWaitForOpenedPageOptions = {
    /** What the tool did, e.g. "Opened the form of the row 1." */
    result: string;
    /** Whether the admin shows what the tool opened, e.g. whether the toolset of the opened form is mounted. Checked whenever a toolset or the pathname changes. */
    isOpen: (state: AiModeOpenedPageState) => boolean;
    /**
     * For a page the tool knows nothing of, e.g. any page of the menu: once `isOpen` returns true, the call also waits until
     * no toolset has changed for this long, so that the page's toolsets have registered.
     */
    quietPeriodMs?: number;
};

/**
 * A tool the agent calls, as the host tools of the AI Hub's chat describe it.
 *
 * @experimental
 */
export type AiModeTool = {
    /** Unique among the tools of all mounted toolsets, in snake case. */
    name: string;
    description: string;
    /** The JSON schema of the arguments. */
    inputSchema: Record<string, unknown>;
    /** Whether the tool only reads. The chat asks the user to approve every call of a tool that isn't read-only. */
    readOnlyHint?: boolean;
    metadata?: Record<string, string>;
    handler: (args: Record<string, unknown>, helpers: AiModeToolHelpers) => Promise<unknown> | unknown;
};

/** @experimental */
export type AiModeToolsetOptions = {
    /** Names the toolset in the context pushed to the agent, e.g. "pageTree". */
    id: string;
    /** Tells the agent what the user is looking at. */
    description: string;
    /** Pushed to the agent whenever it changes, so it should stay small. Pull larger state with a tool instead. */
    context?: Record<string, unknown>;
    /** The tool names must be unique across all toolsets that are mounted at the same time. */
    tools?: AiModeTool[];
    /**
     * Identifies what the toolset's tools change, e.g. the entity of a form. Every call of a tool that isn't read-only then takes it
     * as the argument `targetId`, and is refused if the toolset has another one when the call runs, e.g. because the user opened
     * another entity while the chat waited for the approval of the call.
     */
    targetId?: string;
};

type Registration = {
    depth: number;
    order: number;
    toolset: AiModeToolsetOptions;
    signature: string;
};

/** @experimental */
export type AiModeToolsetsStore = {
    /** The mounted toolsets, outermost first. */
    getToolsets: () => AiModeToolsetOptions[];
    /**
     * The tools of the mounted toolsets, outermost toolset first. A tool whose name an outer toolset already uses is left out.
     * Their handlers may be stale: call a tool through `getTool`.
     */
    getTools: () => AiModeTool[];
    /** The tool of a mounted toolset, with the handler of the latest render. */
    getTool: (name: string) => AiModeTool | undefined;
    /**
     * Like `getTool`, with whether the toolset that has the tool is still mounted, e.g. after an async handler: a page
     * that closes while one of its tools runs takes the changes the tool made to its state with it.
     */
    getToolRegistration: (name: string) => { tool: AiModeTool; toolset: AiModeToolsetOptions; isMounted: () => boolean } | undefined;
    register: (token: symbol, depth: number, toolset: AiModeToolsetOptions) => void;
    unregister: (token: symbol) => void;
    /** Notifies when a toolset mounts or unmounts, or its description, context, or tool definitions change. */
    subscribe: (listener: () => void) => () => void;
};

// The handlers are left out: a page creates them anew on every render, and only what the agent sees counts as a change.
function getSignature(depth: number, { id, description, context, tools = [], targetId }: AiModeToolsetOptions) {
    return JSON.stringify({ depth, id, description, context, tools: tools.map(getToolDefinition), targetId });
}

function getToolDefinition({ handler: _handler, ...definition }: AiModeTool) {
    return definition;
}

function createAiModeToolsetsStore(): AiModeToolsetsStore {
    const registrations = new Map<symbol, Registration>();
    const listeners = new Set<() => void>();
    let nextOrder = 0;
    let toolsets: AiModeToolsetOptions[] = [];
    let tokensByToolset = new Map<AiModeToolsetOptions, symbol>();
    let tools: AiModeTool[] = [];

    const updateToolsets = () => {
        const sortedRegistrations = [...registrations.entries()].sort(
            ([, first], [, second]) => first.depth - second.depth || first.order - second.order,
        );
        toolsets = sortedRegistrations.map(([, { toolset }]) => toolset);
        tokensByToolset = new Map(sortedRegistrations.map(([token, { toolset }]) => [toolset, token]));
    };

    const updateTools = () => {
        const toolsByName = new Map<string, AiModeTool>();
        for (const toolset of toolsets) {
            for (const tool of toolset.tools ?? []) {
                if (toolsByName.has(tool.name)) {
                    // The chat would register it as "<name>_2", a name that no tool description mentions.
                    console.error(
                        `The AI Mode toolset "${toolset.id}" has a tool "${tool.name}", which an outer toolset already has. It is left out.`,
                    );
                    continue;
                }
                toolsByName.set(tool.name, tool);
            }
        }
        tools = [...toolsByName.values()];
    };

    const getToolRegistration = (name: string) => {
        for (const toolset of toolsets) {
            const tool = toolset.tools?.find((candidate) => candidate.name === name);
            if (tool) {
                const token = tokensByToolset.get(toolset);
                return { tool, toolset, isMounted: () => token !== undefined && registrations.has(token) };
            }
        }
        return undefined;
    };

    const notify = () => {
        updateTools();
        for (const listener of listeners) {
            listener();
        }
    };

    return {
        getToolsets: () => toolsets,
        getTools: () => tools,
        getTool: (name) => getToolRegistration(name)?.tool,
        getToolRegistration: (name) => getToolRegistration(name),
        register: (token, depth, toolset) => {
            const previous = registrations.get(token);
            const signature = getSignature(depth, toolset);
            registrations.set(token, { depth, order: previous?.order ?? nextOrder++, toolset, signature });
            updateToolsets();

            if (previous?.signature !== signature) {
                notify();
            }
        },
        unregister: (token) => {
            if (!registrations.delete(token)) {
                return;
            }
            updateToolsets();
            notify();
        },
        subscribe: (listener) => {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
    };
}

const AiModeToolsetsContext = createContext<AiModeToolsetsStore>(createAiModeToolsetsStore());

const AiModeToolsetDepthContext = createContext(0);

/** @experimental */
export function AiModeToolsetsProvider({ children }: PropsWithChildren) {
    const [store] = useState(createAiModeToolsetsStore);

    return <AiModeToolsetsContext.Provider value={store}>{children}</AiModeToolsetsContext.Provider>;
}

/** @experimental */
export function useAiModeToolsetsStore() {
    return useContext(AiModeToolsetsContext);
}

/** @experimental */
export function useHasAiModeToolsets() {
    const store = useAiModeToolsetsStore();

    return useSyncExternalStore(store.subscribe, () => store.getToolsets().length > 0);
}

/**
 * Registers what the agent sees and can do while the calling component is mounted. Pass null for nothing, e.g. while
 * loading. Use `AiModeToolset` instead for a toolset that contains other toolsets, so that they are ordered below it.
 *
 * @experimental
 */
export function useAiModeToolset(toolset: AiModeToolsetOptions | null) {
    const store = useAiModeToolsetsStore();
    const depth = useContext(AiModeToolsetDepthContext);
    const [token] = useState(() => Symbol());

    // Runs after every render, so that the store always holds the latest handlers. The store notifies only on a change
    // the agent sees, so a page needn't memoize its toolset.
    useEffect(() => {
        if (toolset) {
            store.register(token, depth, toolset);
        } else {
            store.unregister(token);
        }
    });

    useEffect(() => {
        return () => {
            store.unregister(token);
        };
    }, [store, token]);
}

/** @experimental */
export function AiModeToolset({ children, ...toolset }: PropsWithChildren<AiModeToolsetOptions>) {
    const depth = useContext(AiModeToolsetDepthContext);
    useAiModeToolset(toolset);

    return <AiModeToolsetDepthContext.Provider value={depth + 1}>{children}</AiModeToolsetDepthContext.Provider>;
}
