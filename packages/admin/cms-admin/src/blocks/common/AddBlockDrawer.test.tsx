import { useState } from "react";
import { cleanup, fireEvent, render, screen, within } from "test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BlockCategory, type BlockInterface } from "../types";
import { AddBlockDrawer } from "./AddBlockDrawer";

function createBlock(name: string, displayName: string, category: BlockCategory): BlockInterface {
    return { name, displayName, category } as BlockInterface;
}

const blocks: Record<string, BlockInterface> = {
    space: createBlock("Space", "Space", BlockCategory.Layout),
    richText: createBlock("RichText", "Rich Text", BlockCategory.TextAndContent),
    image: createBlock("Image", "Image", BlockCategory.Media),
};

function renderDrawer({ allowedBlocks = blocks, onAddNewBlock = vi.fn() } = {}) {
    return render(<AddBlockDrawer open onClose={vi.fn()} blocks={allowedBlocks} onAddNewBlock={onAddNewBlock} />);
}

function getRecentlyUsedBlockNames() {
    const recentlyUsedSection = screen.queryByRole("heading", { name: "Recently used" })?.parentElement;
    if (!recentlyUsedSection) {
        return [];
    }
    return within(recentlyUsedSection)
        .getAllByRole("button")
        .map((button) => button.firstChild?.textContent);
}

describe("AddBlockDrawer", () => {
    beforeEach(() => {
        window.localStorage.clear();
    });

    afterEach(() => {
        cleanup();
    });

    it("doesn't show recently used blocks before a block was added", () => {
        renderDrawer();

        expect(screen.queryByRole("heading", { name: "Recently used" })).toBeNull();
    });

    it("shows the most recently added block first", () => {
        const { unmount } = renderDrawer();
        fireEvent.click(screen.getByRole("button", { name: "Image" }));
        fireEvent.click(screen.getByRole("button", { name: "Space" }));
        unmount();

        renderDrawer();

        expect(getRecentlyUsedBlockNames()).toEqual(["Space", "Image"]);
    });

    it("shows a block that is added again only once", () => {
        const { unmount } = renderDrawer();
        fireEvent.click(screen.getByRole("button", { name: "Space" }));
        fireEvent.click(screen.getByRole("button", { name: "Image" }));
        fireEvent.click(screen.getAllByRole("button", { name: /^Space/ })[0]);
        unmount();

        renderDrawer();

        expect(getRecentlyUsedBlockNames()).toEqual(["Space", "Image"]);
    });

    it("shows only recently used blocks that the blocks block supports", () => {
        const { unmount } = renderDrawer();
        fireEvent.click(screen.getByRole("button", { name: "Space" }));
        fireEvent.click(screen.getByRole("button", { name: "Image" }));
        unmount();

        renderDrawer({ allowedBlocks: { space: blocks.space, richText: blocks.richText } });

        expect(getRecentlyUsedBlockNames()).toEqual(["Space"]);
    });

    it("doesn't show a different block that another blocks block supports under the same type", () => {
        const { unmount } = renderDrawer();
        fireEvent.click(screen.getByRole("button", { name: "Image" }));
        unmount();

        renderDrawer({ allowedBlocks: { image: createBlock("MailImage", "Mail Image", BlockCategory.Media) } });

        expect(getRecentlyUsedBlockNames()).toEqual([]);
    });

    it("shows a block that another blocks block supports under a different type", () => {
        const { unmount } = renderDrawer();
        fireEvent.click(screen.getByRole("button", { name: "Space" }));
        unmount();

        renderDrawer({ allowedBlocks: { spacer: blocks.space } });

        expect(getRecentlyUsedBlockNames()).toEqual(["Space"]);
    });

    it("keeps the added block when adding it unmounts the drawer", () => {
        function BlocksListWithEditPage() {
            const [isEditPageOpen, setIsEditPageOpen] = useState(false);
            if (isEditPageOpen) {
                return null;
            }
            return <AddBlockDrawer open onClose={vi.fn()} blocks={blocks} onAddNewBlock={() => setIsEditPageOpen(true)} />;
        }

        const { unmount } = render(<BlocksListWithEditPage />);
        fireEvent.click(screen.getByRole("button", { name: "Space" }));
        unmount();

        renderDrawer();

        expect(getRecentlyUsedBlockNames()).toEqual(["Space"]);
    });

    it("hides recently used blocks while searching", () => {
        const { unmount } = renderDrawer();
        fireEvent.click(screen.getByRole("button", { name: "Space" }));
        unmount();

        renderDrawer();
        fireEvent.change(screen.getByPlaceholderText("Search..."), { target: { value: "Spa" } });

        expect(screen.queryByRole("heading", { name: "Recently used" })).toBeNull();
    });
});
