import { describe, expect, it } from "vitest";

import { createEntries, diffWords, formatFields, mergeFields } from "../historyPrototype/changeHistory";
import { type Change, initialChanges, initialProducts } from "../historyPrototype/historyData";

function createChange(id: string, at: string, change: Partial<Change> = {}): Change {
    return {
        id,
        itemId: "lamp",
        type: "changed",
        at: `2026-12-27T${at}`,
        people: ["Lena Berger"],
        channel: "app",
        fields: [{ field: "Name", before: `before ${id}`, after: `after ${id}` }],
        ...change,
    };
}

function getSaveIds(changes: Change[], grouped = true) {
    return createEntries(changes, { grouped }).map((entry) => entry.saves.map(({ id }) => id));
}

describe("createEntries", () => {
    it("groups quick saves of one person, also when another item changes in between", () => {
        const changes = [createChange("c", "15:01:00"), createChange("other", "15:00:30", { itemId: "desk" }), createChange("a", "15:00:00")];
        expect(getSaveIds(changes)).toEqual([["c", "a"], ["other"]]);
        expect(getSaveIds(changes, false)).toEqual([["c"], ["other"], ["a"]]);
    });

    it("keeps saves apart after a pause, by another person, over another channel, and of a creation", () => {
        expect(getSaveIds([createChange("b", "15:11:00"), createChange("a", "15:00:00")])).toEqual([["b"], ["a"]]);
        expect(getSaveIds([createChange("b", "15:01:00", { people: ["Anna Klein"] }), createChange("a", "15:00:00")])).toEqual([["b"], ["a"]]);
        expect(getSaveIds([createChange("b", "15:01:00", { channel: "assistant" }), createChange("a", "15:00:00")])).toEqual([["b"], ["a"]]);
        expect(getSaveIds([createChange("b", "15:01:00"), createChange("a", "15:00:00", { type: "created" })])).toEqual([["b"], ["a"]]);
    });
});

describe("mergeFields", () => {
    it("goes from the first value before to the last value after, without fields that are as before", () => {
        const saves = [
            createChange("b", "15:01:00", {
                fields: [
                    { field: "Name", before: "Light", after: "Lamp" },
                    { field: "Stock", before: "2", after: "1" },
                ],
            }),
            createChange("a", "15:00:00", {
                fields: [
                    { field: "Name", before: "L", after: "Light" },
                    { field: "Stock", before: "1", after: "2" },
                ],
            }),
        ];
        expect(mergeFields(saves)).toEqual([{ field: "Name", before: "L", after: "Lamp" }]);
    });
});

describe("diffWords", () => {
    it("marks only the words that differ", () => {
        expect(diffWords("Focus One desk", "Focus Two desk")).toEqual([
            { type: "same", text: "Focus " },
            { type: "removed", text: "One " },
            { type: "added", text: "Two " },
            { type: "same", text: "desk" },
        ]);
    });

    it("doesn't mark the last word when a word is added after it", () => {
        expect(diffWords("Focus One", "Focus One Mini")).toEqual([
            { type: "same", text: "Focus One " },
            { type: "added", text: "Mini" },
        ]);
    });
});

describe("the sample data", () => {
    it("leads from each creation to the current products, change by change", () => {
        const values = new Map<string, Record<string, string | null>>();
        for (const change of [...initialChanges].reverse()) {
            const key = [change.itemId, change.variant].filter((part) => part != null).join("/");
            const current = values.get(key) ?? {};
            for (const { field, before, after } of change.fields) {
                expect({ change: change.id, field, before }).toEqual({ change: change.id, field, before: current[field] ?? null });
                current[field] = after;
            }
            values.set(key, current);
        }
        for (const product of initialProducts) {
            expect(values.get(product.id)).toEqual(formatFields(product));
        }
    });
});
