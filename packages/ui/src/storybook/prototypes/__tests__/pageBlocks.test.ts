import { describe, expect, it } from "vitest";

import { columnCount, columnLayouts } from "../cmsPrototype/columnsBlock";
import {
    blockError,
    blockSearchText,
    blockTitle,
    changedBlockIds,
    completeBlocks,
    copyBlocks,
    countIncomplete,
    createBlock,
    initialPageBlocks,
    insertIntoList,
    isOnWebsite,
    missingContent,
    nearestSpaceSize,
    outline,
    pageAnchors,
    type PageBlock,
    type PageBlockType,
    pageListAddress,
    removeFromList,
    restoreRemoved,
    spacingScale,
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
