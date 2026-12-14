import { act, type PropsWithChildren, useState } from "react";
import { cleanup, fireEvent, render, screen } from "test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import { type AiModeTool, AiModeToolsetsProvider, type AiModeToolsetsStore, useAiModeToolset, useAiModeToolsetsStore } from "./AiModeToolsets";
import { createWaitForOpenedPage } from "./waitForOpenedPage";

const timeoutMs = 10_000;

function createTool(name: string): AiModeTool {
    return { name, description: `The tool ${name}`, inputSchema: { type: "object", properties: {} }, handler: () => name };
}

function Toolset({ id, toolNames, context }: { id: string; toolNames: string[]; context?: Record<string, unknown> }) {
    useAiModeToolset({ id, description: id, context, tools: toolNames.map(createTool) });
    return null;
}

type OpenPage = "grid" | "loadingForm" | "form" | "formWithoutTools";

// The grid opens a form that registers its toolset only once its query has loaded, like the form of a DAM file.
function Pages() {
    const [openPage, setOpenPage] = useState<OpenPage>("grid");

    return (
        <>
            <Toolset id="navigation" toolNames={["open_admin_page"]} context={{ openPage }} />
            {openPage === "grid" && <Toolset id="grid" toolNames={["get_grid_rows", "open_form"]} />}
            {openPage === "form" && <Toolset id="form" toolNames={["get_form_state", "set_form_values"]} />}
            {openPage === "formWithoutTools" && <Toolset id="form" toolNames={[]} />}
            {(["loadingForm", "form", "formWithoutTools"] as const).map((page) => (
                <button key={page} onClick={() => setOpenPage(page)}>
                    {page}
                </button>
            ))}
        </>
    );
}

let store: AiModeToolsetsStore;

function CaptureStore({ children }: PropsWithChildren) {
    store = useAiModeToolsetsStore();
    return <>{children}</>;
}

function renderPages() {
    render(
        <AiModeToolsetsProvider>
            <CaptureStore>
                <Pages />
            </CaptureStore>
        </AiModeToolsetsProvider>,
    );
}

function open(page: OpenPage) {
    fireEvent.click(screen.getByRole("button", { name: page }));
}

describe("waitForOpenedPage", () => {
    afterEach(() => {
        cleanup();
        vi.useRealTimers();
    });

    it("resolves once the opened page registers its tools, with the tools the agent gained and lost", async () => {
        renderPages();
        const waitForOpenedPage = createWaitForOpenedPage(store, { timeoutMs });
        const onResolved = vi.fn();

        open("loadingForm");
        const result = waitForOpenedPage({ result: "Opened the form." }).then(onResolved);
        await act(async () => undefined);
        expect(onResolved).not.toHaveBeenCalled();

        open("form");
        await result;

        expect(onResolved).toHaveBeenCalledWith(
            "Opened the form. These tools are available now: get_form_state, set_form_values. " +
                "The tools of the page that was open before are gone, so don't call them: get_grid_rows, open_form.",
        );
    });

    it("resolves right away when the page registered its tools before the handler waits for it", async () => {
        renderPages();
        const waitForOpenedPage = createWaitForOpenedPage(store, { timeoutMs });

        open("form");

        expect(await waitForOpenedPage({ result: "Opened the form." })).toMatch(/^Opened the form\. These tools are available now/);
    });

    it("rejects with what the agent can do instead when no page registers tools in time", async () => {
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
        renderPages();
        const waitForOpenedPage = createWaitForOpenedPage(store, { timeoutMs });

        open("formWithoutTools");
        const result = waitForOpenedPage({ result: "Opened the form." });
        vi.advanceTimersByTime(timeoutMs);

        await expect(result).rejects.toThrow(
            "Opened the form. But the page didn't register its tools within 10 seconds: it may still be loading, offer no tools to the AI Mode, " +
                "or the user decided to stay on a page with unsaved changes. The tools of the page that was open before are gone, so don't call them: get_grid_rows, open_form.",
        );
    });

    it("waits until isOpen returns true, for a page that keeps its toolset", async () => {
        renderPages();
        const waitForOpenedPage = createWaitForOpenedPage(store, { timeoutMs });

        const result = waitForOpenedPage({
            result: "Opened the form.",
            isOpen: (toolsets) => toolsets.some(({ id, context }) => id === "navigation" && context?.openPage === "form"),
        });
        open("form");

        expect(await result).toMatch(/^Opened the form\./);
    });
});
