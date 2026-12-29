import { describe, expect, it } from "vitest";

import {
    blockError,
    countIncomplete,
    createBlock,
    insertIntoList,
    isOnWebsite,
    missingContent,
    type PageBlock,
    pageListAddress,
    removeFromList,
    restoreRemoved,
} from "../cmsPrototype/pageBlocks";

const button = (fields: Record<string, string>): PageBlock => ({ ...createBlock("callToAction"), fields: { label: "", link: "", ...fields } });

describe("missingContent", () => {
    it("keeps an unfinished block off the website without an error", () => {
        const block = button({ label: "Get in touch" });
        expect(missingContent(block)).toBe("Link missing");
        expect(isOnWebsite(block)).toBe(false);
        expect(blockError(block)).toBeUndefined();
    });

    it("still reports a wrong value", () => {
        expect(blockError(button({ label: "Get in touch", link: "contact" }))).toMatch(/^Enter a path/);
    });

    it("needs at least one finished block in the lists that say so", () => {
        const facts = createBlock("keyFacts");
        expect(missingContent(facts)).toBe("No finished fact");
        facts.lists.facts[0].fields.label = "Open source";
        expect(isOnWebsite(facts)).toBe(true);
    });
});

describe("countIncomplete", () => {
    it("counts nested blocks and leaves out hidden ones", () => {
        const group = createBlock("contentGroup");
        group.lists.content = [button({}), { ...button({}), visible: false }, button({ label: "Contact", link: "/contact" })];
        expect(countIncomplete([group])).toBe(1);
        expect(countIncomplete([{ ...group, visible: false }])).toBe(0);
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
