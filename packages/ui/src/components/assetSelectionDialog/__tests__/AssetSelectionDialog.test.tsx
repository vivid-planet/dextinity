import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { AssetSelectionDialog } from "../AssetSelectionDialog";

afterEach(cleanup);

describe("AssetSelectionDialog", () => {
    it("renders the toolbar, the path bar, the content, and the status, each as its contract part", async () => {
        render(
            <AssetSelectionDialog
                open
                onOpenChange={() => {}}
                title="Choose an image"
                toolbar="Toolbar"
                pathBar="Path"
                status="Status"
                onChoose={() => {}}
                chooseDisabled
                className="consumer-root"
                slotProps={{ dialog: { className: "consumer-dialog" }, content: { className: "consumer-class" } }}
            >
                Files
            </AssetSelectionDialog>,
        );

        const dialog = await screen.findByRole("dialog");
        expect(dialog.className).toContain("dextinityDialog");
        expect(dialog.className).toContain("dextinityAssetSelectionDialog");
        expect(dialog.className).toContain("consumer-root");
        expect(dialog.className).toContain("consumer-dialog");
        expect(dialog).toHaveAttribute("data-toolbar");
        expect(dialog).toHaveAttribute("data-pathbar");
        expect(dialog).toHaveAttribute("data-choosedisabled");
        const content = dialog.querySelector(".dextinityAssetSelectionDialog__content");
        expect(content?.parentElement?.children).toHaveLength(3);
        expect(Array.from(content?.parentElement?.children ?? [], (child) => [child.className, child.textContent])).toStrictEqual([
            [expect.stringContaining("dextinityAssetSelectionDialog__toolbar"), "Toolbar"],
            [expect.stringContaining("dextinityAssetSelectionDialog__pathBar"), "Path"],
            [expect.stringContaining("consumer-class"), "Files"],
        ]);
        expect(dialog.querySelector(".dextinityAssetSelectionDialog__status")?.textContent).toBe("Status");
    });

    it("leaves out the regions that are not given and their data attributes", async () => {
        render(
            <AssetSelectionDialog open onOpenChange={() => {}} title="Choose an image" onChoose={() => {}}>
                Files
            </AssetSelectionDialog>,
        );

        const dialog = await screen.findByRole("dialog");
        expect(dialog).not.toHaveAttribute("data-toolbar");
        expect(dialog).not.toHaveAttribute("data-pathbar");
        expect(dialog).not.toHaveAttribute("data-choosedisabled");
        expect(dialog.querySelector(".dextinityAssetSelectionDialog__content")?.parentElement?.children).toHaveLength(1);
    });
});
