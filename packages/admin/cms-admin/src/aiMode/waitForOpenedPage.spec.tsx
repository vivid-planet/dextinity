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

type OpenPage = "grid" | "loadingForm" | "form" | "pageWithoutTools";

// The grid opens a form that registers its toolset only once its query has loaded, like the form of a DAM file.
function Pages() {
    const [openPage, setOpenPage] = useState<OpenPage>("grid");
    const [title, setTitle] = useState("");

    return (
        <>
            <Toolset id="navigation" toolNames={["open_admin_page"]} />
            {openPage === "grid" && <Toolset id="grid" toolNames={["get_grid_rows", "open_form"]} />}
            {openPage === "form" && <Toolset id="form" toolNames={["get_form_state", "set_form_values"]} context={{ title }} />}
            {(["loadingForm", "form", "pageWithoutTools"] as const).map((page) => (
                <button key={page} onClick={() => setOpenPage(page)}>
                    {page}
                </button>
            ))}
            <button onClick={() => setTitle((value) => `${value}a`)}>Type</button>
        </>
    );
}

let store: AiModeToolsetsStore;

function CaptureStore({ children }: PropsWithChildren) {
    store = useAiModeToolsetsStore();
    return <>{children}</>;
}

function createPathnameStore() {
    let pathname = "/grid";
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
            return () => listeners.delete(listener);
        },
    };
}

function renderPages() {
    render(
        <AiModeToolsetsProvider>
            <CaptureStore>
                <Pages />
            </CaptureStore>
        </AiModeToolsetsProvider>,
    );
    const pathname = createPathnameStore();
    return { pathname, waitForOpenedPage: createWaitForOpenedPage({ store, pathname, timeoutMs }) };
}

function click(name: string) {
    fireEvent.click(screen.getByRole("button", { name }));
}

const isFormOpen = ({ toolsets }: { toolsets: Array<{ id: string }> }) => toolsets.some(({ id }) => id === "form");

describe("waitForOpenedPage", () => {
    afterEach(() => {
        cleanup();
        vi.useRealTimers();
    });

    it("resolves once the page is open, with the tools it added and those of the previous page that are gone", async () => {
        const { waitForOpenedPage } = renderPages();
        const onResolved = vi.fn();

        click("loadingForm");
        const result = waitForOpenedPage({ result: "Opened the form.", isOpen: isFormOpen }).then(onResolved);
        await act(async () => undefined);
        expect(onResolved).not.toHaveBeenCalled();

        click("form");
        await result;

        expect(onResolved).toHaveBeenCalledWith(
            "Opened the form. These tools are available now: get_form_state, set_form_values. " +
                "The tools of the page that was open before are gone, so don't call them: get_grid_rows, open_form.",
        );
    });

    it("resolves right away when the page is open before the handler waits for it", async () => {
        const { waitForOpenedPage } = renderPages();

        click("form");

        expect(await waitForOpenedPage({ result: "Opened the form.", isOpen: isFormOpen })).toMatch(
            /^Opened the form\. These tools are available now/,
        );
    });

    it("says that the tools stay the same when the opened page has the tools of the previous one", async () => {
        const { waitForOpenedPage } = renderPages();

        expect(await waitForOpenedPage({ result: "Opened the folder.", isOpen: () => true })).toBe("Opened the folder. The tools stay the same.");
    });

    it("resolves after the timeout with a note on why the page may not be open", async () => {
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
        const { waitForOpenedPage } = renderPages();

        click("pageWithoutTools");
        const result = waitForOpenedPage({ result: "Opened the form.", isOpen: isFormOpen });
        vi.advanceTimersByTime(timeoutMs);

        expect(await result).toBe(
            "Opened the form. The admin didn't show it within 10 seconds. The page may offer no tools of its own, still be loading, " +
                "or a dialog may be open, e.g. one that asks the user whether to discard unsaved changes. " +
                "The tools of the page that was open before are gone, so don't call them: get_grid_rows, open_form.",
        );
    });

    it("with a quiet period, resolves once the pathname changed and no toolset changed for that long", async () => {
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
        const { pathname, waitForOpenedPage } = renderPages();
        const onResolved = vi.fn();
        void waitForOpenedPage({ result: "Opened the page.", isOpen: (state) => state.pathname !== "/grid", quietPeriodMs: 1000 }).then(onResolved);

        vi.advanceTimersByTime(2000);
        await act(async () => undefined);
        expect(onResolved).not.toHaveBeenCalled();

        pathname.set("/form");
        click("form");
        vi.advanceTimersByTime(600);
        click("Type");
        vi.advanceTimersByTime(600);
        await act(async () => undefined);
        expect(onResolved).not.toHaveBeenCalled();

        vi.advanceTimersByTime(400);
        await act(async () => undefined);
        expect(onResolved).toHaveBeenCalledWith(expect.stringMatching(/^Opened the page\. These tools are available now: get_form_state/));
    });

    it("with a quiet period, resolves for a page without tools of its own", async () => {
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
        const { pathname, waitForOpenedPage } = renderPages();

        const result = waitForOpenedPage({ result: "Opened the page.", isOpen: (state) => state.pathname !== "/grid", quietPeriodMs: 1000 });
        pathname.set("/dashboard");
        click("pageWithoutTools");
        vi.advanceTimersByTime(1000);

        expect(await result).toBe(
            "Opened the page. The tools of the page that was open before are gone, so don't call them: get_grid_rows, open_form.",
        );
    });
});
