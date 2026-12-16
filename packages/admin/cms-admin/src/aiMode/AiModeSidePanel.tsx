import { Alert, MasterLayoutContext, useWindowSize } from "@dextinity/admin";
import { Collapse, useMediaQuery, useTheme } from "@mui/material";
import { styled } from "@mui/material/styles";
import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { useLocation } from "react-router";

import { useContentScope } from "../contentScope/Provider";
import { useCurrentUser } from "../userPermissions/hooks/currentUser";
import type { BridgeElement } from "./aiHubBridge";
import { getStoredConversationId, storeConversationId } from "./aiModeConversationStorage";
import { useAiMode, useAiModeChatConfig } from "./AiModeProvider";
import { type AiModeTool, useAiModeToolsetsStore } from "./AiModeToolsets";
import { ScriptLoader } from "./ScriptLoader";
import { useTextSelectionStore } from "./textSelection";
import { createWaitForOpenedPage } from "./waitForOpenedPage";

const desktopWidth = 400;

const contextPushDebounceMs = 300;

// Long enough for a page to load its data, e.g. a form its query, and for the user to decide about unsaved changes.
const openedPageTimeoutMs = 10_000;

function createPathnameStore(initialPathname: string) {
    let pathname = initialPathname;
    const listeners = new Set<() => void>();

    return {
        get: () => pathname,
        set: (newPathname: string) => {
            pathname = newPathname;
            for (const listener of listeners) {
                listener();
            }
        },
        subscribe: (listener: () => void) => {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
    };
}

/**
 * The chat of the AI Mode, the side panel of the `MasterLayout`: `<MasterLayout sidePanelComponent={AiModeSidePanel} />`.
 * On desktop, the content narrows while the chat is open. On mobile, the chat covers the content.
 * Renders nothing while the AI Mode is off, see `AiModeProvider`.
 *
 * @experimental
 */
export function AiModeSidePanel() {
    const chatConfig = useAiModeChatConfig();

    return chatConfig ? <AiModeChatSidePanel {...chatConfig} /> : null;
}

function AiModeChatSidePanel({
    webComponentScriptSrc,
    widgetId,
    aiHubProxyUrl,
    mcpServerUrl,
}: {
    webComponentScriptSrc: string;
    widgetId: string;
    aiHubProxyUrl: string;
    mcpServerUrl: string;
}) {
    const { isOpen, isAvailable } = useAiMode();
    const { headerHeight } = useContext(MasterLayoutContext);
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down("md"));
    const windowSize = useWindowSize();
    const intl = useIntl();
    const location = useLocation();
    const { scope } = useContentScope();
    const user = useCurrentUser();

    const bridgeRef = useRef<BridgeElement | null>(null);
    const toolsetsStore = useAiModeToolsetsStore();
    const textSelectionStore = useTextSelectionStore();
    // The handlers of the tools outlive the render they were registered in, so they read the pathname from a store.
    const [pathnameStore] = useState(() => createPathnameStore(location.pathname));

    useEffect(() => {
        pathnameStore.set(location.pathname);
    }, [pathnameStore, location.pathname]);

    const pushContext = useCallback(() => {
        bridgeRef.current?.bridge?.setContext({
            scope,
            pathname: location.pathname,
            toolsets: toolsetsStore.getToolsets().map(({ id, description, context, tools = [] }) => ({
                id,
                description,
                context,
                tools: tools.map(({ name }) => name),
            })),
            selection: textSelectionStore.getCurrent(),
        });
    }, [scope, location.pathname, toolsetsStore, textSelectionStore]);

    // Read via a ref so that registerBridge, the ref callback of the chat, doesn't change on navigation. A new ref
    // callback makes React detach and reattach the ref, which would register the MCP server and the tools again.
    // The subscription to the toolsets reads it via the ref too: subscribing again on navigation would miss a toolset
    // that a page registers in the same commit, because React runs every effect's cleanup before the new effects.
    const pushContextRef = useRef(pushContext);
    pushContextRef.current = pushContext;

    const registeredToolsSignatureRef = useRef<string | null>(null);

    // The chat stays mounted until the side panel has finished closing, and closing with the switch has already forgotten
    // the conversation, which a late change of the chat mustn't store again. A page without a toolset closes the side
    // panel too, but keeps the conversation for the return to a page with one.
    const isSwitchedOffRef = useRef(false);
    isSwitchedOffRef.current = !isOpen && isAvailable;

    // Each call replaces the tools the chat had, so it gets the tools of every mounted toolset. Only a change the agent
    // sees registers them again: the handlers are looked up when a tool is called.
    const registerHostTools = useCallback(() => {
        const bridge = bridgeRef.current?.bridge;
        if (!bridge) {
            return;
        }

        const definitions = toolsetsStore
            .getTools()
            .map(({ handler: _handler, ...definition }) =>
                bindToTarget(definition, toolsetsStore.getToolRegistration(definition.name)?.toolset.targetId),
            );
        const signature = JSON.stringify(definitions);
        if (signature === registeredToolsSignatureRef.current) {
            return;
        }
        registeredToolsSignatureRef.current = signature;

        bridge.registerHostTools(
            definitions.map((definition) => ({
                ...definition,
                handler: async (args) => {
                    const registration = toolsetsStore.getToolRegistration(definition.name);
                    if (!registration) {
                        return `${definition.name} isn't available on the page that is open in the admin anymore.`;
                    }
                    const { targetId, ...toolArgs } = args;
                    if (!registration.tool.readOnlyHint && targetId !== registration.toolset.targetId) {
                        return `${definition.name} didn't run: the call was for ${describeTarget(targetId)}, but the admin now shows ${describeTarget(registration.toolset.targetId)}. Read the state of what is open in the admin again before you retry.`;
                    }
                    const result = await registration.tool.handler(toolArgs, {
                        clearTextSelection: textSelectionStore.clear,
                        waitForOpenedPage: createWaitForOpenedPage({ store: toolsetsStore, pathname: pathnameStore, timeoutMs: openedPageTimeoutMs }),
                    });
                    // A read-only tool may close its page on purpose, e.g. one that opens a form, and its result stays true.
                    if (!registration.tool.readOnlyHint && !registration.isMounted()) {
                        return `The page of ${definition.name} was closed while the call ran, so the unsaved changes it made were lost with the page. Check which page is open in the admin and read its state again before you retry.`;
                    }
                    return result;
                },
            })),
        );
    }, [toolsetsStore, textSelectionStore, pathnameStore]);

    const registerBridge = useCallback(
        (element: BridgeElement) => {
            bridgeRef.current = element;
            // A new chat has no host tools, so it needs no registration until a toolset offers some.
            registeredToolsSignatureRef.current = JSON.stringify([]);

            const handleConversationChanged = (event: Event) => {
                if (isSwitchedOffRef.current) {
                    return;
                }
                const { conversationId } = (event as ConversationChangedEvent).detail.properties;
                storeConversationId(user.id, conversationId);
            };
            element.addEventListener("chat_conversation_changed", handleConversationChanged);

            if (element.bridge) {
                element.bridge.registerMcpServers([{ url: mcpServerUrl }]);
                registerHostTools();
                pushContextRef.current();
            }

            return () => {
                element.removeEventListener("chat_conversation_changed", handleConversationChanged);
                bridgeRef.current = null;
            };
        },
        [registerHostTools, mcpServerUrl, user.id],
    );

    // The selection belongs to the page it was made on. Navigating while the chat has focus changes no selection the
    // store would see, e.g. with open_page_tree_node, so it is forgotten here. Before the push below, which runs on the same navigation.
    useEffect(() => {
        textSelectionStore.clear();
    }, [textSelectionStore, location.pathname]);

    // Re-push on navigation.
    useEffect(() => {
        pushContext();
    }, [pushContext]);

    // Re-push (debounced) when a toolset or the selection changes — a toolset's context can change with every keystroke,
    // and dragging a selection changes it on every mouse move.
    useEffect(() => {
        let timeout: number | undefined;
        const schedulePush = () => {
            window.clearTimeout(timeout);
            timeout = window.setTimeout(() => pushContextRef.current(), contextPushDebounceMs);
        };
        const unsubscribeToolsets = toolsetsStore.subscribe(() => {
            // Right away rather than debounced, so that the agent doesn't call a tool of a page that is gone.
            registerHostTools();
            schedulePush();
        });
        const unsubscribeTextSelection = textSelectionStore.subscribe(schedulePush);

        return () => {
            unsubscribeToolsets();
            unsubscribeTextSelection();
            window.clearTimeout(timeout);
        };
    }, [toolsetsStore, textSelectionStore, registerHostTools]);

    const chatHeight = windowSize.height - headerHeight;

    // Unmounted once closed. The same Collapse on every screen size, so that crossing the breakpoint keeps the chat. On desktop, it takes its width in the layout, which narrows the content along
    // with the animation. On mobile, it covers the content: anchored to the right edge, its growing width slides the chat in.
    return (
        <PanelCollapse in={isOpen} orientation="horizontal" mountOnEnter unmountOnExit sx={{ top: headerHeight, height: chatHeight }}>
            <Panel>
                <ScriptLoader
                    src={webComponentScriptSrc}
                    errorFallback={
                        <ErrorAlert severity="error">
                            <FormattedMessage
                                id="dextinity.aiMode.chatLoadError"
                                defaultMessage="The chat couldn't be loaded. Switch it off and on again to retry."
                            />
                        </ErrorAlert>
                    }
                >
                    <ai-hub-chat
                        ref={registerBridge}
                        api-url={aiHubProxyUrl}
                        widget-id={widgetId}
                        // Only a hint: the AI Hub proxy replaces it with the ID of the user the request was authenticated as.
                        user-id={user.id}
                        // The chat reads it only when it mounts, so a reload or a navigation keeps the conversation.
                        initial-conversation-id={getStoredConversationId(user.id)}
                        // The chat knows only languages without a region, e.g. "en" rather than "en-US".
                        language={new Intl.Locale(intl.locale).language}
                        width={isMobile ? windowSize.width : desktopWidth}
                        height={chatHeight}
                        integration-location="Dextinity CMS"
                    />
                </ScriptLoader>
            </Panel>
        </PanelCollapse>
    );
}

type ConversationChangedEvent = CustomEvent<{ properties: { conversationId: string | null } }>;

const PanelCollapse = styled(Collapse)(({ theme }) => ({
    position: "fixed",
    right: 0,
    boxShadow: theme.shadows[4],
    zIndex: theme.zIndex.drawer - 10,

    [theme.breakpoints.up("md")]: {
        // Sticky, so that the chat stays below the header while the page scrolls.
        position: "sticky",
        boxShadow: "none",
        zIndex: "auto",
    },
}));

const Panel = styled("aside")(({ theme }) => ({
    boxSizing: "border-box",
    width: "100vw",
    height: "100%",
    overflow: "hidden",
    backgroundColor: theme.palette.common.white,

    [theme.breakpoints.up("md")]: {
        width: desktopWidth,
        borderLeft: `1px solid ${theme.palette.divider}`,
    },

    "& ai-hub-chat": {
        display: "block",
        width: "100%",
        height: "100%",
    },
}));

const ErrorAlert = styled(Alert)(({ theme }) => ({
    margin: theme.spacing(2),
}));

type HostToolDefinition = Omit<AiModeTool, "handler">;

/**
 * The chat asks the user to approve a call of a tool that isn't read-only before it runs, and the tool has the same name for every
 * entity, e.g. `set_news_form_values`. So the call takes the `targetId` of the toolset it was made for, and is refused if the user
 * has opened another entity in the meantime.
 */
function bindToTarget(definition: HostToolDefinition, targetId: string | undefined): HostToolDefinition {
    if (definition.readOnlyHint || targetId === undefined) {
        return definition;
    }
    const { properties, required } = definition.inputSchema as { properties?: Record<string, unknown>; required?: string[] };
    return {
        ...definition,
        inputSchema: {
            ...definition.inputSchema,
            properties: {
                ...properties,
                targetId: {
                    type: "string",
                    const: targetId,
                    description: "What the call changes. The call is refused if the admin shows something else when it runs.",
                },
            },
            required: [...(required ?? []), "targetId"],
        },
    };
}

function describeTarget(targetId: unknown) {
    return targetId === undefined ? "no targetId" : `the targetId ${JSON.stringify(targetId)}`;
}
