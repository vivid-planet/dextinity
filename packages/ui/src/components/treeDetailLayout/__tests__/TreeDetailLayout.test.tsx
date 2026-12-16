import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TreeDetailLayout } from "../TreeDetailLayout";

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

function stubNarrowLayout() {
    vi.stubGlobal(
        "ResizeObserver",
        class {
            constructor(private readonly callback: ResizeObserverCallback) {}
            observe() {
                this.callback([{ contentRect: { width: 390 } } as ResizeObserverEntry], this as unknown as ResizeObserver);
            }
            disconnect() {}
        },
    );
}

describe("TreeDetailLayout", () => {
    it("renders each region as its contract part, with the detail as a named complementary region", () => {
        const { container } = render(
            <TreeDetailLayout header="Header" toolbar="Toolbar" detail="Detail" detailLabel="Open positions">
                Tree
            </TreeDetailLayout>,
        );

        const root = container.firstElementChild as HTMLElement;
        expect(root.className).toContain("dextinityTreeDetailLayout");
        expect(root.dataset.toolbar).toBe("");
        expect(screen.getByText("Header").className).toContain("dextinityTreeDetailLayout__header");
        expect(screen.getByText("Toolbar").className).toContain("dextinityTreeDetailLayout__toolbar");
        expect(screen.getByText("Tree").className).toContain("dextinityTreeDetailLayout__tree");
        const detail = screen.getByRole("complementary", { name: "Open positions" });
        expect(detail.className).toContain("dextinityTreeDetailLayout__detail");
        expect(detail.textContent).toBe("Detail");
    });

    it("leaves out the toolbar part and its data attribute without a toolbar", () => {
        const { container } = render(
            <TreeDetailLayout header="Header" detail="Detail">
                Tree
            </TreeDetailLayout>,
        );

        const root = container.firstElementChild as HTMLElement;
        expect(root.hasAttribute("data-toolbar")).toBe(false);
        expect(root.querySelector(".dextinityTreeDetailLayout__toolbar")).toBeNull();
    });

    it("puts the toolbar and the tree in a glass card by default, and in none with surface none", () => {
        const { container, rerender } = render(
            <TreeDetailLayout header="Header" toolbar="Toolbar" detail="Detail">
                Tree
            </TreeDetailLayout>,
        );
        const root = container.firstElementChild as HTMLElement;
        const main = screen.getByText("Toolbar").parentElement as HTMLElement;
        expect(main.className).toContain("dextinityTreeDetailLayout__main");
        expect(main.contains(screen.getByText("Tree"))).toBe(true);
        expect(root.dataset.surface).toBe("glass");

        rerender(
            <TreeDetailLayout header="Header" toolbar="Toolbar" detail="Detail" surface="none">
                Tree
            </TreeDetailLayout>,
        );
        expect(root.dataset.surface).toBe("none");
    });

    it("names the detail's bottom sheet with its label when no detailLabel is given", async () => {
        stubNarrowLayout();
        render(
            <TreeDetailLayout header="Header" detail="Detail" detailOpen onDetailOpenChange={() => {}} labels={{ detail: "Page details" }}>
                Tree
            </TreeDetailLayout>,
        );

        expect((await screen.findByRole("dialog", { name: "Page details" })).textContent).toContain("Detail");
    });
});
