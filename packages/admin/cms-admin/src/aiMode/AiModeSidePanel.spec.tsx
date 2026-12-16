import { RouterMemoryRouter } from "@dextinity/admin";
import { act, type ReactNode, useState } from "react";
import { IntlProvider } from "react-intl";
import { useLocation, useNavigate } from "react-router";
import { cleanup, fireEvent, render, screen } from "test-utils";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { CurrentUserContext, type CurrentUserInterface } from "../userPermissions/hooks/currentUser";
import { AiModeHeaderItem } from "./AiModeHeaderItem";
import { AiModeProvider } from "./AiModeProvider";
import { AiModeSidePanel } from "./AiModeSidePanel";
import { type AiModeTool, AiModeToolset, useAiModeToolset } from "./AiModeToolsets";

const scriptSrc = "https://ai-hub.test/ai-hub-chat.mjs";

const currentUser = {
    id: "user-1",
    name: "Editor",
    email: "editor@example.com",
    impersonated: false,
    authenticatedUser: null,
    permissions: [],
    allowedContentScopes: [],
} as CurrentUserInterface;

const bridge = {
    registerMcpServers: vi.fn(),
    registerHostTools: vi.fn(),
    setContext: vi.fn(),
};

const topMenuPath = "/main/en/pages/pagetree/top-menu";

function OpenTopMenuButton() {
    const navigate = useNavigate();
    return <button onClick={() => navigate(topMenuPath)}>Open top menu</button>;
}

function createTool(name: string, handler: AiModeTool["handler"] = () => name): AiModeTool {
    return { name, description: `The tool ${name}`, inputSchema: { type: "object", properties: {} }, handler };
}

function OpenablePage() {
    const [isOpen, setIsOpen] = useState(false);
    const [title, setTitle] = useState("Home");

    return (
        <>
            {isOpen && <Page title={title} />}
            <button onClick={() => setIsOpen((value) => !value)}>Toggle page</button>
            <button onClick={() => setTitle("About us")}>Rename page</button>
        </>
    );
}

function Page({ title }: { title: string }) {
    useAiModeToolset({
        id: "page",
        description: "A page",
        context: { title },
        tools: [
            createTool("edit_page", (args, { clearTextSelection }) => {
                clearTextSelection();
                return `Edited ${title}`;
            }),
        ],
    });
    return null;
}

let finishSlowTools: () => void = () => undefined;

// Waits like the conversions of a block edit, which can query the API.
const waitForFinish = () =>
    new Promise<void>((resolve) => {
        finishSlowTools = resolve;
    });

function SlowPage() {
    const [isOpen, setIsOpen] = useState(true);

    return (
        <>
            {isOpen && <SlowPageToolset />}
            <button onClick={() => setIsOpen(false)}>Close slow page</button>
        </>
    );
}

function SlowPageToolset() {
    useAiModeToolset({
        id: "slowPage",
        description: "A slow page",
        tools: [
            createTool("edit_slow_page", async () => {
                await waitForFinish();
                return "Applied 1 change";
            }),
            {
                ...createTool("open_slow_page_form", async () => {
                    await waitForFinish();
                    return "Opened the form";
                }),
                readOnlyHint: true,
            },
        ],
    });
    return null;
}

// Opens a form that registers its toolset only once its query has loaded.
function GridWithForm() {
    const [openPage, setOpenPage] = useState<"grid" | "loadingForm" | "form">("grid");

    return (
        <>
            {openPage === "grid" && <GridToolset openForm={() => setOpenPage("loadingForm")} />}
            {openPage === "form" && <FormToolset />}
            <button onClick={() => setOpenPage("form")}>Finish loading the form</button>
        </>
    );
}

function GridToolset({ openForm }: { openForm: () => void }) {
    useAiModeToolset({
        id: "grid",
        description: "A grid",
        tools: [
            {
                ...createTool("open_form", (args, { waitForOpenedPage }) => {
                    openForm();
                    return waitForOpenedPage({ result: "Opened the form.", isOpen: ({ toolsets }) => toolsets.some(({ id }) => id === "form") });
                }),
                readOnlyHint: true,
            },
        ],
    });
    return null;
}

function FormToolset() {
    useAiModeToolset({ id: "form", description: "A form", tools: [createTool("set_form_values")] });
    return null;
}

function ArticleForms() {
    const [id, setId] = useState("a");

    return (
        <>
            <ArticleFormToolset id={id} />
            <button onClick={() => setId("b")}>Open article b</button>
        </>
    );
}

function ArticleFormToolset({ id }: { id: string }) {
    useAiModeToolset({
        id: "articleForm",
        description: "The form of an article",
        targetId: id,
        tools: [createTool("set_article_values", () => `Changed article ${id}`)],
    });
    return null;
}

// Registers its toolset in the commit that navigates to the top menu, like a page whose data is cached.
function TopMenuToolset() {
    const { pathname } = useLocation();
    useAiModeToolset(pathname === topMenuPath ? { id: "topMenu", description: "The top menu", tools: [createTool("edit_top_menu")] } : null);
    return null;
}

function getRegisteredTools() {
    return bridge.registerHostTools.mock.lastCall?.[0] as Array<{
        name: string;
        inputSchema: Record<string, unknown>;
        handler: (args: Record<string, unknown>) => unknown;
    }>;
}

function renderSidePanel({
    beforeSidePanel,
    locale = "en",
    withPageTreeToolset = true,
}: {
    beforeSidePanel?: ReactNode;
    locale?: string;
    withPageTreeToolset?: boolean;
} = {}) {
    const content = (
        <>
            {beforeSidePanel}
            <AiModeSidePanel />
            <OpenTopMenuButton />
            <OpenablePage />
        </>
    );

    return render(
        <IntlProvider locale={locale}>
            <RouterMemoryRouter initialEntries={["/main/en/pages/pagetree/main-navigation"]}>
                <CurrentUserContext.Provider value={{ currentUser, isAllowed: () => true }}>
                    <AiModeProvider
                        webComponentScriptSrc={scriptSrc}
                        widgetId="widget-1"
                        aiHubProxyUrl="https://admin.test/api/ai-hub"
                        mcpServerUrl="https://admin.test/api/mcp"
                    >
                        {withPageTreeToolset ? (
                            <AiModeToolset id="pageTree" description="The page tree" tools={[createTool("open_page_tree_node")]}>
                                {content}
                            </AiModeToolset>
                        ) : (
                            content
                        )}
                    </AiModeProvider>
                </CurrentUserContext.Provider>
            </RouterMemoryRouter>
        </IntlProvider>,
    );
}

function changeConversation(conversationId: string | null) {
    document
        .querySelector("ai-hub-chat")
        ?.dispatchEvent(new CustomEvent("chat_conversation_changed", { bubbles: true, composed: true, detail: { properties: { conversationId } } }));
}

function selectInTextField(value: string, { start, end }: { start: number; end: number }) {
    const input = document.createElement("input");
    input.value = value;
    document.body.appendChild(input);
    input.focus();
    input.setSelectionRange(start, end);
    document.dispatchEvent(new Event("selectionchange"));
    return input;
}

describe("AiModeSidePanel", () => {
    beforeAll(() => {
        // Stands in for the web component, which the AI Hub script would define.
        customElements.define(
            "ai-hub-chat",
            class extends HTMLElement {
                bridge = bridge;
            },
        );
    });

    beforeEach(() => {
        vi.clearAllMocks();
        localStorage.setItem("ai-mode-open", "true");
        // Marks the script as loaded, so that `ScriptLoader` renders the chat right away.
        const script = document.createElement("script");
        script.id = scriptSrc;
        script.dataset.loaded = "true";
        document.body.appendChild(script);
    });

    afterEach(() => {
        cleanup();
        localStorage.clear();
        sessionStorage.clear();
        document.getElementById(scriptSrc)?.remove();
        vi.useRealTimers();
    });

    it("points the chat at the AI Hub proxy of the API, with the widget and the current user", () => {
        const { container } = renderSidePanel();

        const chat = container.querySelector("ai-hub-chat");
        expect(chat).toHaveAttribute("api-url", "https://admin.test/api/ai-hub");
        expect(chat).toHaveAttribute("widget-id", "widget-1");
        expect(chat).toHaveAttribute("user-id", "user-1");
        expect(chat).not.toHaveAttribute("api-key");
    });

    it("passes the language of the admin without its region, the only form the chat knows", () => {
        const { container } = renderSidePanel({ locale: "de-AT" });

        expect(container.querySelector("ai-hub-chat")).toHaveAttribute("language", "de");
    });

    it("opens the conversation of the user again that the chat had open before a reload", () => {
        renderSidePanel();
        changeConversation("conversation-1");
        cleanup();

        const { container } = renderSidePanel();

        expect(container.querySelector("ai-hub-chat")).toHaveAttribute("initial-conversation-id", "conversation-1");
    });

    it("starts a new conversation when the chat started over before the reload", () => {
        renderSidePanel();
        changeConversation("conversation-1");
        changeConversation(null);
        cleanup();

        const { container } = renderSidePanel();

        expect(container.querySelector("ai-hub-chat")).not.toHaveAttribute("initial-conversation-id");
    });

    it("doesn't open the conversation of another user", () => {
        sessionStorage.setItem("dextinity.aiMode.conversation", JSON.stringify({ userId: "user-2", conversationId: "conversation-1" }));

        const { container } = renderSidePanel();

        expect(container.querySelector("ai-hub-chat")).not.toHaveAttribute("initial-conversation-id");
    });

    it("starts a new conversation once the user closes the chat with the switch", () => {
        const { container } = renderSidePanel({ beforeSidePanel: <AiModeHeaderItem /> });
        changeConversation("conversation-1");
        const aiModeSwitch = screen.getByRole("switch", { name: "AI Companion" });

        fireEvent.click(aiModeSwitch);
        fireEvent.click(aiModeSwitch);

        expect(container.querySelector("ai-hub-chat")).not.toHaveAttribute("initial-conversation-id");
    });

    it("doesn't store a conversation that the chat reports while it closes", () => {
        const { container } = renderSidePanel({ beforeSidePanel: <AiModeHeaderItem /> });
        const aiModeSwitch = screen.getByRole("switch", { name: "AI Companion" });
        const chat = container.querySelector("ai-hub-chat");

        fireEvent.click(aiModeSwitch);
        chat?.dispatchEvent(
            new CustomEvent("chat_conversation_changed", {
                bubbles: true,
                composed: true,
                detail: { properties: { conversationId: "conversation-1" } },
            }),
        );
        fireEvent.click(aiModeSwitch);

        expect(container.querySelector("ai-hub-chat")).not.toHaveAttribute("initial-conversation-id");
    });

    it("stores a conversation that the chat reports while it closes on a page without a toolset", () => {
        const { container } = renderSidePanel({ withPageTreeToolset: false });
        fireEvent.click(screen.getByRole("button", { name: "Toggle page" }));
        const chat = container.querySelector("ai-hub-chat");

        fireEvent.click(screen.getByRole("button", { name: "Toggle page" }));
        chat?.dispatchEvent(
            new CustomEvent("chat_conversation_changed", {
                bubbles: true,
                composed: true,
                detail: { properties: { conversationId: "conversation-1" } },
            }),
        );
        fireEvent.click(screen.getByRole("button", { name: "Toggle page" }));

        expect(container.querySelector("ai-hub-chat")).toHaveAttribute("initial-conversation-id", "conversation-1");
    });

    it("registers the MCP server of the API and the host tools once, and pushes the new location on navigation", () => {
        renderSidePanel();

        expect(bridge.registerMcpServers).toHaveBeenCalledExactlyOnceWith([{ url: "https://admin.test/api/mcp" }]);
        expect(bridge.registerHostTools).toHaveBeenCalledTimes(1);
        expect(getRegisteredTools().map(({ name }) => name)).toEqual(["open_page_tree_node"]);

        fireEvent.click(screen.getByRole("button", { name: "Open top menu" }));

        expect(bridge.registerMcpServers).toHaveBeenCalledTimes(1);
        expect(bridge.registerHostTools).toHaveBeenCalledTimes(1);
        expect(bridge.setContext).toHaveBeenLastCalledWith(expect.objectContaining({ pathname: topMenuPath }));
    });

    it("registers the tools of every mounted toolset again when a toolset mounts or unmounts", () => {
        renderSidePanel();

        fireEvent.click(screen.getByRole("button", { name: "Toggle page" }));

        expect(bridge.registerHostTools).toHaveBeenCalledTimes(2);
        expect(getRegisteredTools().map(({ name }) => name)).toEqual(["open_page_tree_node", "edit_page"]);

        fireEvent.click(screen.getByRole("button", { name: "Toggle page" }));

        expect(bridge.registerHostTools).toHaveBeenCalledTimes(3);
        expect(getRegisteredTools().map(({ name }) => name)).toEqual(["open_page_tree_node"]);
    });

    it("registers the tools of a toolset that mounts in the same commit as a navigation", () => {
        renderSidePanel({ beforeSidePanel: <TopMenuToolset /> });

        fireEvent.click(screen.getByRole("button", { name: "Open top menu" }));

        expect(getRegisteredTools().map(({ name }) => name)).toEqual(["open_page_tree_node", "edit_top_menu"]);
    });

    it("calls the handler of the page's latest render, and doesn't register the tools again for it", async () => {
        renderSidePanel();
        fireEvent.click(screen.getByRole("button", { name: "Toggle page" }));
        const editPage = getRegisteredTools().find(({ name }) => name === "edit_page");

        fireEvent.click(screen.getByRole("button", { name: "Rename page" }));

        expect(bridge.registerHostTools).toHaveBeenCalledTimes(2);
        expect(await editPage?.handler({})).toBe("Edited About us");
    });

    it("answers a tool that opens a page once the chat has the page's tools", async () => {
        renderSidePanel({ beforeSidePanel: <GridWithForm /> });
        const onResult = vi.fn();

        const result = getRegisteredTools()
            .find(({ name }) => name === "open_form")
            ?.handler({});
        void Promise.resolve(result).then(onResult);
        await act(async () => undefined);
        expect(onResult).not.toHaveBeenCalled();

        fireEvent.click(screen.getByRole("button", { name: "Finish loading the form" }));

        expect(await result).toBe(
            "Opened the form. These tools are available now: set_form_values. The tools of the page that was open before are gone, so don't call them: open_form.",
        );
        expect(getRegisteredTools().map(({ name }) => name)).toEqual(["open_page_tree_node", "set_form_values"]);
    });

    it("answers a call of a tool whose page is gone instead of failing", async () => {
        renderSidePanel();
        fireEvent.click(screen.getByRole("button", { name: "Toggle page" }));
        const editPage = getRegisteredTools().find(({ name }) => name === "edit_page");

        fireEvent.click(screen.getByRole("button", { name: "Toggle page" }));

        expect(await editPage?.handler({})).toBe("edit_page isn't available on the page that is open in the admin anymore.");
    });

    it("binds a call of a tool that isn't read-only to the entity it was made for", async () => {
        renderSidePanel({ beforeSidePanel: <ArticleForms /> });
        const setArticleValues = getRegisteredTools().find(({ name }) => name === "set_article_values");
        expect(setArticleValues?.inputSchema).toMatchObject({ properties: { targetId: { const: "a" } }, required: ["targetId"] });

        fireEvent.click(screen.getByRole("button", { name: "Open article b" }));

        expect(await setArticleValues?.handler({ targetId: "a" })).toBe(
            `set_article_values didn't run: the call was for the targetId "a", but the admin now shows the targetId "b". Read the state of what is open in the admin again before you retry.`,
        );
        expect(await setArticleValues?.handler({ targetId: "b" })).toBe("Changed article b");
    });

    it("reports the changes of a tool as lost when its page closes while the call runs", async () => {
        renderSidePanel({ beforeSidePanel: <SlowPage /> });
        const editSlowPage = getRegisteredTools().find(({ name }) => name === "edit_slow_page");

        const result = editSlowPage?.handler({});
        fireEvent.click(screen.getByRole("button", { name: "Close slow page" }));
        finishSlowTools();

        expect(await result).toMatch(/^The page of edit_slow_page was closed while the call ran/);
    });

    it("returns the result of a read-only tool whose page closes while the call runs", async () => {
        renderSidePanel({ beforeSidePanel: <SlowPage /> });
        const openSlowPageForm = getRegisteredTools().find(({ name }) => name === "open_slow_page_form");

        const result = openSlowPageForm?.handler({});
        fireEvent.click(screen.getByRole("button", { name: "Close slow page" }));
        finishSlowTools();

        expect(await result).toBe("Opened the form");
    });

    it("returns the result of a tool whose page stays open", async () => {
        renderSidePanel({ beforeSidePanel: <SlowPage /> });
        const editSlowPage = getRegisteredTools().find(({ name }) => name === "edit_slow_page");

        const result = editSlowPage?.handler({});
        finishSlowTools();

        expect(await result).toBe("Applied 1 change");
    });

    it("pushes the mounted toolsets with their context and the names of their tools", () => {
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
        renderSidePanel();

        fireEvent.click(screen.getByRole("button", { name: "Toggle page" }));
        vi.runAllTimers();

        expect(bridge.setContext).toHaveBeenLastCalledWith(
            expect.objectContaining({
                toolsets: [
                    { id: "pageTree", description: "The page tree", context: undefined, tools: ["open_page_tree_node"] },
                    { id: "page", description: "A page", context: { title: "Home" }, tools: ["edit_page"] },
                ],
            }),
        );
    });

    it("lets a tool forget the selected text", async () => {
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
        renderSidePanel();
        fireEvent.click(screen.getByRole("button", { name: "Toggle page" }));
        const input = selectInTextField("Welcome to our website", { start: 11, end: 22 });
        vi.runAllTimers();

        await getRegisteredTools()
            .find(({ name }) => name === "edit_page")
            ?.handler({});
        vi.runAllTimers();

        expect(bridge.setContext).toHaveBeenLastCalledWith(expect.objectContaining({ selection: null }));
        input.remove();
    });

    it("pushes the text the user selects in the admin", () => {
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
        renderSidePanel();
        expect(bridge.setContext).toHaveBeenLastCalledWith(expect.objectContaining({ selection: null }));

        const input = selectInTextField("Welcome to our website", { start: 11, end: 22 });
        vi.runAllTimers();

        expect(bridge.setContext).toHaveBeenLastCalledWith(expect.objectContaining({ selection: { text: "our website", isTruncated: false } }));
        input.remove();
    });

    it("forgets the selected text on navigation", () => {
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
        renderSidePanel();
        const input = selectInTextField("Welcome to our website", { start: 11, end: 22 });
        vi.runAllTimers();

        fireEvent.click(screen.getByRole("button", { name: "Open top menu" }));
        vi.runAllTimers();

        expect(bridge.setContext).toHaveBeenLastCalledWith(expect.objectContaining({ selection: null }));
        input.remove();
    });

    it("renders nothing without an AiModeProvider", () => {
        const { container } = render(<AiModeSidePanel />);

        expect(container).toBeEmptyDOMElement();
    });

    it("tells the user that the chat couldn't be loaded when its script fails", () => {
        document.getElementById(scriptSrc)?.remove();
        renderSidePanel();

        const script = document.getElementById(scriptSrc);
        if (!script) {
            throw new Error("The side panel added no script for the chat");
        }
        fireEvent.error(script);

        expect(screen.getByRole("alert")).toHaveTextContent("The chat couldn't be loaded.");
        expect(document.querySelector("ai-hub-chat")).toBeNull();
    });
});
