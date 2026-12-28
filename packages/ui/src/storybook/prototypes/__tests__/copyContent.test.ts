import { describe, expect, it } from "vitest";

import { type ContentPage, flattenPages, getPublishedPages, type ScopeContent } from "../contentLibraryPrototype/contentLibraryData";
import { copyPages, getAssetFolderName, getPagesToCopy } from "../contentLibraryPrototype/copyContent";

function page(id: string, path: string, children?: ContentPage[], blocks: ContentPage["blocks"] = []): ContentPage {
    return { id, label: id, path, status: "published", blocks, children };
}

const desk = page("desk", "/desk", [
    page("desk-colors", "/desk/colors", [page("desk-oak", "/desk/colors/details")]),
    page("desk-care", "/desk/care"),
]);
const bench = page("bench", "/bench", undefined, [{ id: "bench-cta", type: "callToAction", title: "Desk", linkPageId: "desk" }]);
const source: ScopeContent = { pages: [desk, bench], assets: [], folders: [] };
const target: ScopeContent = { pages: [page("home", "/", [page("existing", "/desk")])], assets: [], folders: [] };

const ids = (pages: ContentPage[]) => flattenPages(pages).map((candidate) => candidate.id);

describe("getPagesToCopy", () => {
    it("copies a selected subpage once, below its selected parent", () => {
        const pages = getPagesToCopy(source.pages, ["desk-care", "desk"], true);
        expect(pages.map((candidate) => candidate.id)).toEqual(["desk"]);
        expect(ids(pages)).toEqual(["desk", "desk-colors", "desk-oak", "desk-care"]);
    });

    it("takes only the selected pages without the subpages, and moves a page up when the one between isn't selected", () => {
        const pages = getPagesToCopy(source.pages, ["desk", "desk-oak", "bench"], false);
        expect(pages.map((candidate) => candidate.id)).toEqual(["desk", "bench"]);
        expect(pages[0].children?.map((candidate) => candidate.id)).toEqual(["desk-oak"]);
    });
});

describe("copyPages", () => {
    const options = { parentId: "home", copyMissingAssets: true, date: "2026-01-01", editor: "Max Mustermann" };

    it("adds all pages below the parent as drafts, with free paths", () => {
        const result = copyPages(source, target, { ...options, pages: getPagesToCopy(source.pages, ["desk", "bench"], true) });
        const [, deskCopy, benchCopy] = result.target.pages[0].children ?? [];
        expect(result.pageCount).toBe(5);
        expect(deskCopy.path).toBe("/desk-2");
        expect(deskCopy.children?.[0].path).toBe("/desk-2/colors");
        expect(flattenPages([deskCopy, benchCopy]).every((copy) => copy.status === "unpublished")).toBe(true);
    });

    it("keeps links between the copied pages", () => {
        const result = copyPages(source, target, { ...options, pages: getPagesToCopy(source.pages, ["desk", "bench"], false) });
        const [, deskCopy, benchCopy] = result.target.pages[0].children ?? [];
        expect(benchCopy.blocks[0].linkPageId).toBe(deskCopy.id);
    });
});

describe("copyPages with link pages", () => {
    const options = { parentId: "link", copyMissingAssets: true, date: "2026-01-01", editor: "Max Mustermann" };
    const link: ContentPage = { ...page("link", "https://example.com/shop"), type: "link" };

    it("builds the path below a link page from the nearest page with a local path, and keeps a copied link's URL", () => {
        const linkTarget: ScopeContent = { pages: [page("home", "/", [link])], assets: [], folders: [] };
        const result = copyPages({ ...source, pages: [bench, link] }, linkTarget, { ...options, pages: [bench, link] });
        const copies = result.target.pages[0].children?.[0].children ?? [];
        expect(copies.map((copy) => copy.path)).toEqual(["/bench", "https://example.com/shop"]);
    });
});

describe("getPublishedPages", () => {
    it("leaves out unpublished and archived pages together with the pages below them", () => {
        const draft: ContentPage = { ...page("draft", "/draft", [page("draft-child", "/draft/child")]), status: "unpublished" };
        const archived: ContentPage = { ...page("archived", "/archived"), status: "archived" };
        expect(ids(getPublishedPages([page("top", "/top", [draft, page("live", "/top/live")]), archived]))).toEqual(["top", "live"]);
    });
});

describe("getAssetFolderName", () => {
    it("numbers a folder the destination has already", () => {
        const folders = [
            { id: "library", name: "Content Library", parentId: null },
            { id: "first", name: "Desk – 2026-01-01", parentId: "library" },
        ];
        expect(getAssetFolderName(folders, "Desk", "2026-01-01")).toBe("Desk – 2026-01-01 (2)");
    });
});
