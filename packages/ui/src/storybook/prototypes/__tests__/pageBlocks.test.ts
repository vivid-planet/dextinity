import { describe, expect, it } from "vitest";

import { columnCount, columnLayouts } from "../cmsPrototype/columnsBlock";
import {
    blockError,
    blockSearchText,
    blockTitle,
    changedBlockIds,
    completeBlocks,
    contentBlocks,
    copyBlocks,
    countIncomplete,
    createBlock,
    findLocation,
    initialPageBlocks,
    inlineTexts,
    insertIntoList,
    isInvertedInside,
    isOnWebsite,
    listDefinition,
    mediaItemType,
    mediaPrefix,
    missingContent,
    nearestSpaceSize,
    outline,
    pageAnchors,
    type PageBlock,
    type PageBlockType,
    pageListAddress,
    pageStage,
    removeFromList,
    restoreRemoved,
    spacingScale,
    stageListAddress,
    updateList,
} from "../cmsPrototype/pageBlocks";

function block(type: PageBlockType, fields: Record<string, string>): PageBlock {
    const created = createBlock(type);
    return { ...created, fields: { ...created.fields, ...fields } };
}

const button = (fields: Record<string, string>) => block("callToAction", fields);
const contactLink = { "link.internal.targetPage": "contact" };

describe("missingContent", () => {
    it("keeps an unfinished block off the website without an error", () => {
        const unfinished = button({ text: "Get in touch" });
        expect(missingContent(unfinished)).toBe("Link target missing");
        expect(isOnWebsite(unfinished)).toBe(false);
        expect(blockError(unfinished)).toBeUndefined();
    });

    it("still reports a wrong value", () => {
        expect(blockError(button({ text: "Get in touch", "link.activeType": "external", "link.external.targetUrl": "contact" }))).toMatch(
            /^Enter a URL/,
        );
    });

    it("needs at least one finished block in the lists that say so", () => {
        const facts = createBlock("keyFacts");
        expect(missingContent(facts)).toBe("No finished fact");
        facts.lists.facts[0].fields.label = "Open source";
        expect(isOnWebsite(facts)).toBe(true);
        expect(missingContent(createBlock("callToActionList"))).toBe("No finished button");
    });

    it("shows the sample page completely", () => {
        expect(countIncomplete(initialPageBlocks("About us"))).toBe(0);
    });
});

describe("countIncomplete", () => {
    it("counts nested blocks and leaves out hidden ones", () => {
        const group = createBlock("contentGroup");
        group.lists.content = [button({}), { ...button({}), visible: false }, button({ text: "Contact", ...contactLink })];
        expect(countIncomplete([group])).toBe(1);
        expect(countIncomplete([{ ...group, visible: false }])).toBe(0);
    });
});

describe("texts of a block", () => {
    it("shows and finds rich texts without their HTML", () => {
        const heading = block("heading", { headline: '<p>Fast &amp; <span data-inline-style="highlight">calm</span></p>' });
        expect(blockTitle(heading)).toBe("Fast & calm");
        expect(blockSearchText(heading)).not.toContain("span");
    });

    it("names a list of buttons by their texts", () => {
        const list = createBlock("callToActionList");
        expect(blockTitle(list)).toBe("Call to Action (Button)");
        list.lists.callToActions = [button({ text: "Buy" }), button({}), button({ text: "Try it" })];
        expect(blockTitle(list)).toBe("Buy, Try it");
    });
});

describe("columns", () => {
    it("leaves out the second column in a layout with one", () => {
        const columns = createBlock("columns");
        expect(outline([columns])).toHaveLength(3);
        columns.fields.layout = "4-16-4";
        expect(outline([columns])).toHaveLength(2);
    });
});

describe("pageAnchors", () => {
    it("offers every visible content group and the named anchors", () => {
        const titled = createBlock("contentGroup");
        titled.lists.content = [block("heading", { headline: "<p>Prices</p>" }), block("anchor", { name: "faq" }), createBlock("anchor")];
        const untitled = createBlock("contentGroup");
        expect(pageAnchors([titled, { ...createBlock("contentGroup"), visible: false }, untitled])).toEqual([
            { value: `group:${titled.id}`, label: "Prices", type: "contentGroup" },
            { value: `group:${untitled.id}`, label: "Content group 2", type: "contentGroup" },
            { value: "faq", label: "#faq", type: "anchor", name: "faq" },
        ]);
    });

    it("leaves out anchors in hidden blocks and unused columns", () => {
        const columns = createBlock("columns");
        columns.lists.columns[1].lists.content = [block("anchor", { name: "facts" })];
        const oneColumn = {
            ...columns,
            fields: { ...columns.fields, layout: columnLayouts.find(({ value }) => columnCount(value) === 1)?.value ?? "" },
        };
        expect(pageAnchors([columns]).map(({ value }) => value)).toEqual(["facts"]);
        expect(pageAnchors([oneColumn])).toEqual([]);
        expect(pageAnchors([{ ...createBlock("contentGroup"), lists: { content: [{ ...columns, visible: false }] } }])).toHaveLength(1);
    });

    it("tells groups with the same title apart and offers a name once", () => {
        const group = () => ({ ...createBlock("contentGroup"), lists: { content: [block("heading", { headline: "<p>Prices</p>" })] } });
        const anchor = () => block("anchor", { name: "faq" });
        expect(pageAnchors([group(), group(), anchor(), anchor()]).map(({ label }) => label)).toEqual(["Prices", "Prices (2)", "#faq"]);
    });

    it("keeps the sample page's groups across visits", () => {
        const groups = () => pageAnchors(initialPageBlocks("Contact")).map(({ value }) => value);
        expect(groups()).toEqual(groups());
    });
});

describe("copyBlocks", () => {
    const page = [{ ...block("contentGroup", { anchorName: "contact" }), lists: { content: [block("anchor", { name: "facts" })] } }];

    it("gives copies new IDs and free anchor names", () => {
        const [copy] = copyBlocks(page, page);
        expect(copy.id).not.toBe(page[0].id);
        expect(copy.fields.anchorName).toBe("contact-2");
        expect(copy.lists.content[0].fields.name).toBe("facts-2");
    });

    it("keeps the IDs of cut blocks once, so links to them still work", () => {
        expect(copyBlocks(page, [], { wereCut: true })).toEqual(page);
        expect(copyBlocks(page, page, { wereCut: true })[0].id).not.toBe(page[0].id);
    });
});

it("completes typed link targets for saving", () => {
    const [completed] = completeBlocks([button({ "link.activeType": "external", "link.external.targetUrl": "example.com" })]);
    expect(completed.fields["link.external.targetUrl"]).toBe("https://example.com");
});

describe("space", () => {
    it("has nine growing steps, each the nearest one to its own height", () => {
        expect(spacingScale).toHaveLength(9);
        for (const { value, heights } of spacingScale) {
            expect(nearestSpaceSize(heights.desktop, "desktop")).toBe(value);
        }
    });
});

describe("changedBlockIds", () => {
    it("notices a changed link", () => {
        const saved = button({ text: "Contact", ...contactLink });
        const changed = { ...saved, fields: { ...saved.fields, "link.internal.targetPageAnchor": "facts" } };
        expect([...changedBlockIds([changed], [saved])]).toEqual([saved.id]);
    });
});

describe("stage", () => {
    const page = () => initialPageBlocks("About us");

    it("has a place of its own beside the page's blocks", () => {
        const blocks = page();
        const stage = pageStage(blocks);
        expect(findLocation(blocks, "stage")).toEqual({ address: stageListAddress, index: 0 });
        expect(findLocation(blocks, contentBlocks(blocks)[0].id)).toEqual({ address: pageListAddress, index: 0 });
        const added = insertIntoList(blocks, pageListAddress, 0, [createBlock("space")]);
        expect(added[0]).toBe(stage);
        expect(contentBlocks(added)[0].type).toBe("space");
        expect(pageStage(updateList(blocks, pageListAddress, () => []))).toBe(stage);
    });

    it("needs nothing while the page has none", () => {
        const stage = createBlock("stage");
        expect(isOnWebsite(stage)).toBe(true);
        expect(mediaPrefix(stage)).toBeUndefined();
        expect(missingContent(block("stage", { activeType: "basicStage" }))).toBe("Headline or text missing");
        expect(missingContent(block("stage", { activeType: "basicStage", text: "<p>Hello</p>" }))).toBe("Image missing");
    });

    it("tells when too few logos are finished", () => {
        const [, logos] = ["callToActions", "logos"].map((listKey) => listDefinition({ parentId: "stage", listKey }, page()));
        const finished = Array.from({ length: 10 }, () => block("logo", { "media.image.damFileId": "logo" }));
        expect(logos.note?.(finished)).toBeUndefined();
        expect(logos.note?.([...finished.slice(1), createBlock("logo")])).toContain("Now there are 9");
    });
});

describe("blocks with items", () => {
    it.each([
        ["accordion", "No finished item"],
        ["mediaGallery", "No finished item"],
        ["teaser", "No finished teaser"],
    ] as const)("leaves out an %s without a finished item", (type, missing) => {
        expect(missingContent(createBlock(type))).toBe(missing);
    });

    it("lets files of the asset library go into galleries and teasers", () => {
        const [items] = [createBlock("mediaGallery")].map(({ id, ...gallery }) =>
            listDefinition({ parentId: id, listKey: "items" }, [{ id, ...gallery }]),
        );
        expect(mediaItemType(items)).toBe("mediaGalleryItem");
        expect(mediaItemType(listDefinition(pageListAddress, []))).toBeUndefined();
        expect(mediaPrefix(createBlock("mediaGalleryItem"))).toBe("media.");
        expect(mediaPrefix(createBlock("media"))).toBe("");
        expect(mediaPrefix(createBlock("contentGroup"))).toBeUndefined();
    });

    it("shows a teaser without a link, but not one with a wrong link", () => {
        expect(isOnWebsite(block("teaserItem", { title: "News" }))).toBe(true);
        const wrong = block("teaserItem", { title: "News", "link.activeType": "external", "link.external.targetUrl": "news" });
        expect(blockError(wrong)).toMatch(/^Enter a URL/);
    });
});

it("inverts what is inside a billboard teaser", () => {
    expect(isInvertedInside(createBlock("billboardTeaser"))).toBe(true);
    expect(isInvertedInside(createBlock("quote"))).toBe(false);
});

it("edits each cell of a table on its own", () => {
    const table = createBlock("table");
    expect(missingContent(table)).toBe("All cells empty");
    expect(inlineTexts(table)).toHaveLength(9);
    table.fields[inlineTexts(table)?.[4].key ?? ""] = "<p>Yes</p>";
    expect(isOnWebsite(table)).toBe(true);
    expect(blockTitle(table)).toBe("Yes");
});

describe("restoreRemoved", () => {
    const blocks = ["a", "b", "c", "d"].map((id) => ({ ...createBlock("richText"), id }));
    const added = { ...createBlock("richText"), id: "added" };
    const orderAfterUndo = (removedIds: string[], addedIndex?: number) => {
        const { blocks: remaining, removed } = removeFromList(blocks, pageListAddress, removedIds);
        const changed = addedIndex != null ? insertIntoList(remaining, pageListAddress, addedIndex, [added]) : remaining;
        return restoreRemoved(changed, removed).map((block) => block.id);
    };

    it("puts the blocks back where they were", () => {
        expect(orderAfterUndo(["a", "b"])).toEqual(["a", "b", "c", "d"]);
        expect(orderAfterUndo(["b", "d"])).toEqual(["a", "b", "c", "d"]);
        expect(orderAfterUndo(["a", "b", "c", "d"])).toEqual(["a", "b", "c", "d"]);
    });

    it("keeps the blocks next to their neighbors when a block was added since", () => {
        expect(orderAfterUndo(["b"], 0)).toEqual(["added", "a", "b", "c", "d"]);
        expect(orderAfterUndo(["a"], 0)).toEqual(["added", "a", "b", "c", "d"]);
    });
});
