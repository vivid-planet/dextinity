import { describe, expect, it } from "vitest";

import {
    type ContentPage,
    flattenPages,
    getEditorContent,
    getPublishedPages,
    type ScopeContent,
} from "../contentLibraryPrototype/contentLibraryData";
import { copyAssetSelection, copyPages, getAssetFolderName, getPagesToCopy } from "../contentLibraryPrototype/copyContent";
import { createLibraryAsset } from "../contentLibraryPrototype/scopeAssets";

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
            { id: "library", name: "Content Library", parentId: null, modified: "2026-01-01" },
            { id: "first", name: "Desk – 2026-01-01", parentId: "library", modified: "2026-01-01" },
        ];
        expect(getAssetFolderName(folders, "Desk", "2026-01-01")).toBe("Desk – 2026-01-01 (2)");
    });
});

const folder = (id: string, parentId: string | null = null) => ({ id, name: id, parentId, modified: "2026-01-01" });

const assetSource: ScopeContent = {
    pages: [],
    folders: [folder("products"), folder("desk", "products"), folder("drafts")],
    assets: [
        createLibraryAsset({ id: "catalog", name: "catalog.pdf", folderId: "products" }),
        createLibraryAsset({ id: "room", name: "room.jpg", folderId: "desk" }),
        createLibraryAsset({ id: "old", name: "old.jpg", folderId: "desk", archived: true }),
        createLibraryAsset({ id: "draft", name: "draft.jpg", folderId: "drafts" }),
    ],
};
const emptyScope: ScopeContent = { pages: [], assets: [], folders: [] };

/** Each file as "folder / folder / file". */
function filePaths({ assets, folders }: ScopeContent) {
    const path = (folderId: string | null): string[] => {
        const found = folders.find(({ id }) => id === folderId);
        return found ? [...path(found.parentId), found.name] : [];
    };
    return assets.map((asset) => [...path(asset.folderId), asset.name].join(" / ")).sort();
}

describe("copyAssetSelection", () => {
    const options = { targetFolderId: null, date: "2026-01-01", editor: "Max Mustermann" };

    it("puts the files of a single folder into a new folder named after it, with its subfolders and without archived files", () => {
        const { target: copy } = copyAssetSelection(assetSource, emptyScope, { ...options, selection: { assetIds: [], folderIds: ["products"] } });
        expect(filePaths(copy)).toEqual([
            "Content Library / products – 2026-01-01 / catalog.pdf",
            "Content Library / products – 2026-01-01 / desk / room.jpg",
        ]);
    });

    it("copies a file once when its folder is selected too, and keeps the selected folders in the chosen folder", () => {
        const target: ScopeContent = { ...emptyScope, folders: [folder("stages"), folder("desk", "stages")] };
        const selection = { assetIds: ["room", "draft"], folderIds: ["desk"] };
        const { target: copy, assetIds } = copyAssetSelection(assetSource, target, { ...options, targetFolderId: "stages", selection });
        expect(assetIds).toHaveLength(2);
        expect(filePaths(copy)).toEqual(["stages / desk / room.jpg", "stages / draft.jpg"]);
        expect(copy.folders).toHaveLength(2);
    });

    it("copies only what the destination doesn't have in the same version, and numbers a taken file name", () => {
        const target: ScopeContent = {
            ...emptyScope,
            folders: [folder("stages")],
            assets: [
                createLibraryAsset({ id: "copy-1", originId: "catalog", contentHash: "catalog-v1", name: "catalog.pdf", folderId: "stages" }),
                createLibraryAsset({ id: "copy-2", originId: "room", contentHash: "room-v0", name: "room.jpg", folderId: "stages" }),
            ],
        };
        const selection = { assetIds: ["catalog", "room"], folderIds: [] };
        const { target: copy, assetIds } = copyAssetSelection(assetSource, target, { ...options, targetFolderId: "stages", selection });
        expect(assetIds).toHaveLength(1);
        expect(filePaths(copy)).toEqual(["stages / catalog.pdf", "stages / room (2).jpg", "stages / room.jpg"]);
    });
});

describe("getEditorContent", () => {
    it("leaves out archived assets, those only unpublished pages show, and folders with nothing else, but nothing a published page shows", () => {
        const image = (id: string) => ({ id: `${id}-image`, type: "imageText" as const, title: id, assetId: id });
        const draft: ContentPage = { ...page("draft-page", "/draft", undefined, [image("draft"), image("catalog")]), status: "unpublished" };
        const live = page("live-page", "/live", undefined, [image("catalog"), image("legacy")]);
        const legacy = createLibraryAsset({ id: "legacy", name: "legacy.jpg", folderId: "products", archived: true });
        const content = getEditorContent({ ...assetSource, assets: [...assetSource.assets, legacy], pages: [draft, live] });
        expect(content.assets.map((asset) => asset.id)).toEqual(["catalog", "room", "legacy"]);
        expect(content.folders.map(({ id }) => id)).toEqual(["products", "desk"]);
    });
});
