import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { AssetThumbnail } from "../AssetThumbnail";

afterEach(cleanup);

describe("AssetThumbnail", () => {
    it("emits type, ratio, and selection as data attributes, with their defaults when unset", () => {
        const { container } = render(
            <>
                <AssetThumbnail type="image" src="a.jpg" />
                <AssetThumbnail type="folder" ratio="1:1" selected />
            </>,
        );
        const [image, folder] = Array.from(container.children) as HTMLElement[];

        expect(image.className).toContain("dextinityAssetThumbnail");
        expect([image.dataset.type, image.dataset.ratio, image.hasAttribute("data-selected")]).toStrictEqual(["image", "4:3", false]);
        expect([folder.dataset.type, folder.dataset.ratio, folder.dataset.selected]).toStrictEqual(["folder", "1:1", ""]);
    });

    it("emits archived, drop target, and selecting as data attributes, absent when unset", () => {
        const { container } = render(
            <>
                <AssetThumbnail type="image" src="a.jpg" />
                <AssetThumbnail type="image" src="a.jpg" archived dropTarget selecting />
            </>,
        );
        const [plain, marked] = Array.from(container.children) as HTMLElement[];

        expect(["archived", "droptarget", "selecting"].map((name) => plain.hasAttribute(`data-${name}`))).toStrictEqual([false, false, false]);
        expect([marked.dataset.archived, marked.dataset.droptarget, marked.dataset.selecting]).toStrictEqual(["", "", ""]);
    });

    it("renders the checkbox and the actions in their parts only when given", () => {
        const { container, rerender } = render(<AssetThumbnail type="image" src="a.jpg" />);

        expect(container.querySelector(".dextinityAssetThumbnail__checkbox")).toBeNull();
        expect(container.querySelector(".dextinityAssetThumbnail__actions")).toBeNull();

        rerender(<AssetThumbnail type="image" src="a.jpg" checkbox={<input type="checkbox" />} actions={<button type="button" />} />);

        expect(container.querySelector(".dextinityAssetThumbnail__checkbox input")).not.toBeNull();
        expect(container.querySelector(".dextinityAssetThumbnail__actions button")).not.toBeNull();
    });

    it("crops the picture around the focal point", () => {
        const { container } = render(<AssetThumbnail type="image" src="a.jpg" focalPoint={{ x: 0.25, y: 0.8 }} />);

        expect(container.querySelector("img")?.style.objectPosition).toBe("25% 80%");
    });

    it("renders the title and meta in the caption part", () => {
        const { container } = render(<AssetThumbnail type="image" src="a.jpg" title="a.jpg" meta="JPG" />);

        expect(container.querySelector(".dextinityAssetThumbnail__caption")?.textContent).toBe("a.jpgJPG");
    });
});
