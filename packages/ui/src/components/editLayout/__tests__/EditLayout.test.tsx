import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, describe, expect, it } from "vitest";

import { EditLayout } from "../EditLayout";

afterEach(cleanup);

function rootOf(container: HTMLElement) {
    return container.firstElementChild as HTMLElement;
}

describe("EditLayout", () => {
    it("emits the variant and the narrow pane, with their defaults when unset", () => {
        const { container } = render(<EditLayout header="Header">Fields</EditLayout>);

        const root = rootOf(container);
        expect(root.className).toContain("dextinityEditLayout");
        expect([root.dataset.variant, root.dataset.pane]).toStrictEqual(["form", "editor"]);
        expect(screen.getByText("Header").className).toContain("dextinityEditLayout__header");
        expect(screen.getByText("Fields").className).toContain("dextinityEditLayout__editor");
    });

    it("renders the preview before the editor for a page, with the pane switch", () => {
        const { container } = render(
            <EditLayout variant="page" header="Header" preview="Preview" paneSwitch="Switch" pane="preview">
                Blocks
            </EditLayout>,
        );

        const root = rootOf(container);
        expect([root.dataset.variant, root.dataset.pane, root.dataset.preview]).toStrictEqual(["page", "preview", ""]);
        expect(screen.getByText("Switch").className).toContain("dextinityEditLayout__paneSwitch");
        const preview = screen.getByText("Preview");
        expect(preview.className).toContain("dextinityEditLayout__preview");
        expect(preview.nextElementSibling).toBe(screen.getByText("Blocks"));
    });

    it("renders the file before the editor for media, without the pane switch", () => {
        const { container } = render(
            <EditLayout variant="media" header="Header" preview="File" paneSwitch="Switch">
                Settings
            </EditLayout>,
        );

        const root = rootOf(container);
        expect([root.dataset.variant, root.dataset.preview]).toStrictEqual(["media", ""]);
        expect(screen.queryByText("Switch")).toBeNull();
        const preview = screen.getByText("File");
        expect(preview.className).toContain("dextinityEditLayout__preview");
        expect(preview.nextElementSibling).toBe(screen.getByText("Settings"));
    });

    it("shows the side column only for a form, and the preview only for the other variants", () => {
        const { container, rerender } = render(
            <EditLayout header="Header" preview="Preview" aside="Status" asideLabel="Status">
                Fields
            </EditLayout>,
        );

        const root = rootOf(container);
        expect(root.dataset.aside).toBe("");
        expect(root.hasAttribute("data-preview")).toBe(false);
        expect(screen.queryByText("Preview")).toBeNull();
        expect(screen.getByRole("complementary", { name: "Status" }).className).toContain("dextinityEditLayout__aside");

        rerender(
            <EditLayout variant="formWithPreview" header="Header" preview="Preview" aside="Status">
                Fields
            </EditLayout>,
        );
        expect(root.hasAttribute("data-aside")).toBe(false);
        expect(screen.queryByText("Status")).toBeNull();
        expect(screen.getByText("Preview").className).toContain("dextinityEditLayout__preview");
    });

    it("shows placeholders instead of the panes while loading, keeping the header", () => {
        const { container } = render(
            <EditLayout variant="page" header="Header" loading>
                Blocks
            </EditLayout>,
        );

        const root = rootOf(container);
        expect([root.dataset.loading, root.dataset.preview]).toStrictEqual(["", ""]);
        expect(screen.getByText("Header")).toBeTruthy();
        expect(screen.queryByText("Blocks")).toBeNull();
        expect(container.querySelector(".dextinityEditLayout__body")?.getAttribute("aria-busy")).toBe("true");
        expect(container.querySelector(".dextinityEditLayout__preview .dextinitySkeleton")).toBeTruthy();
        expect(container.querySelector(".dextinityEditLayout__editor .dextinitySkeleton")).toBeTruthy();
    });

    it("makes the header sticky by default and marks it while it is held in place", () => {
        const { container } = render(<EditLayout header="Header">Fields</EditLayout>);

        const root = rootOf(container);
        const header = screen.getByText("Header");
        expect(root.dataset.stickyHeader).toBe("");
        expect(header.hasAttribute("data-stuck")).toBe(false);

        root.getBoundingClientRect = () => DOMRect.fromRect({ y: -300, height: 1000 });
        header.getBoundingClientRect = () => DOMRect.fromRect({ y: 84, height: 100 });
        act(() => {
            fireEvent.scroll(document);
        });
        expect(header.dataset.stuck).toBe("");

        header.getBoundingClientRect = () => DOMRect.fromRect({ y: -300, height: 100 });
        act(() => {
            fireEvent.scroll(document);
        });
        expect(header.hasAttribute("data-stuck")).toBe(false);
    });

    it("lets the header scroll with the page without stickyHeader", () => {
        const { container } = render(
            <EditLayout header="Header" stickyHeader={false}>
                Fields
            </EditLayout>,
        );

        const root = rootOf(container);
        const header = screen.getByText("Header");
        expect(root.hasAttribute("data-sticky-header")).toBe(false);

        root.getBoundingClientRect = () => DOMRect.fromRect({ y: -300, height: 1000 });
        header.getBoundingClientRect = () => DOMRect.fromRect({ y: 84, height: 100 });
        act(() => {
            fireEvent.scroll(document);
        });
        expect(header.hasAttribute("data-stuck")).toBe(false);
    });

    it("passes the header element to a ref in the header's slot props", () => {
        const headerRef = createRef<HTMLDivElement>();
        render(
            <EditLayout header="Header" slotProps={{ header: { ref: headerRef } }}>
                Content
            </EditLayout>,
        );

        expect(headerRef.current).toBe(screen.getByText("Header"));
    });

    it("shows the resize handle only for a page with onPanelWidthChange", () => {
        const { container, rerender } = render(
            <EditLayout variant="page" header="Header" preview="Preview" panelWidth={480} onPanelWidthChange={() => undefined}>
                Blocks
            </EditLayout>,
        );

        const root = rootOf(container);
        expect(root.dataset.resizable).toBe("");
        expect(screen.getByRole("separator", { name: "Width of the editor" }).className).toContain("dextinityEditLayout__resizeHandle");

        rerender(
            <EditLayout variant="page" header="Header" preview="Preview" panelWidth={480}>
                Blocks
            </EditLayout>,
        );
        expect(root.hasAttribute("data-resizable")).toBe(false);
        expect(root.style.getPropertyValue("--_panel-width")).toBe("480px");
        expect(screen.queryByRole("separator")).toBeNull();

        rerender(
            <EditLayout variant="formWithBlocks" header="Header" preview="Preview" onPanelWidthChange={() => undefined}>
                Blocks
            </EditLayout>,
        );
        expect(screen.queryByRole("separator")).toBeNull();
    });
});
