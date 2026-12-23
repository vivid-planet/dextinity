import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { AssetLibraryLayout } from "../AssetLibraryLayout";

afterEach(cleanup);

describe("AssetLibraryLayout", () => {
    it("renders the header and the window with its regions in order, each as its contract part", () => {
        const { container } = render(
            <AssetLibraryLayout
                header="Header"
                toolbar="Toolbar"
                pathBar="Path"
                footer="Footer"
                slotProps={{ content: { className: "consumer-class" } }}
            >
                Files
            </AssetLibraryLayout>,
        );

        const root = container.firstElementChild as HTMLElement;
        expect(root.className).toContain("dextinityAssetLibraryLayout");
        expect(Object.keys(root.dataset)).toStrictEqual(["toolbar", "pathbar", "footer", "fillviewport"]);
        const [header, window] = Array.from(root.children);
        expect(header.className).toContain("dextinityAssetLibraryLayout__header");
        expect(window.className).toContain("dextinityAssetLibraryLayout__window");
        expect(Array.from(window.children, (child) => [child.className, child.textContent])).toStrictEqual([
            [expect.stringContaining("dextinityAssetLibraryLayout__toolbar"), "Toolbar"],
            [expect.stringContaining("dextinityAssetLibraryLayout__pathBar"), "Path"],
            [expect.stringContaining("dextinityAssetLibraryLayout__content"), "Files"],
            [expect.stringContaining("dextinityAssetLibraryLayout__footer"), "Footer"],
        ]);
        expect(window.children[2].className).toContain("consumer-class");
    });

    it("leaves out the regions that are not given and their data attributes", () => {
        const { container } = render(
            <AssetLibraryLayout header="Header" fillViewport={false}>
                Files
            </AssetLibraryLayout>,
        );

        const root = container.firstElementChild as HTMLElement;
        expect(Object.keys(root.dataset)).toStrictEqual([]);
        expect(root.children[1].children).toHaveLength(1);
    });
});
