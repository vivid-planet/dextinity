import { describe, expect, it } from "vitest";

import { createBlock, insertIntoList, pageListAddress, removeFromList, restoreRemoved } from "../cmsPrototype/pageBlocks";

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
