import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { FolderTile } from "../FolderTile";

afterEach(cleanup);

describe("FolderTile", () => {
    it("emits selection, drop target, and selecting as data attributes, absent when unset", () => {
        const { container } = render(
            <>
                <FolderTile title="Campaigns" />
                <FolderTile title="Products" selected dropTarget selecting />
            </>,
        );
        const [plain, marked] = Array.from(container.children) as HTMLElement[];

        expect(plain.className).toContain("dextinityFolderTile");
        expect(["selected", "droptarget", "selecting"].map((name) => plain.hasAttribute(`data-${name}`))).toStrictEqual([false, false, false]);
        expect([marked.dataset.selected, marked.dataset.droptarget, marked.dataset.selecting]).toStrictEqual(["", "", ""]);
    });

    it("renders the checkbox and the actions in their parts only when given", () => {
        const { container, rerender } = render(<FolderTile title="Campaigns" meta="12 items" />);

        expect(container.querySelector(".dextinityFolderTile__checkbox")).toBeNull();
        expect(container.querySelector(".dextinityFolderTile__actions")).toBeNull();
        expect(container.querySelector(".dextinityFolderTile__text")?.textContent).toBe("Campaigns12 items");

        rerender(<FolderTile title="Campaigns" checkbox={<input type="checkbox" />} actions={<button type="button" />} />);

        expect(container.querySelector(".dextinityFolderTile__checkbox input")).not.toBeNull();
        expect(container.querySelector(".dextinityFolderTile__actions button")).not.toBeNull();
    });
});
