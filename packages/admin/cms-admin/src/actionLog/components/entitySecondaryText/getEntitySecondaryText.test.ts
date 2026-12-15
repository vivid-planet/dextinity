import { describe, expect, it } from "vitest";

import { getEntitySecondaryText } from "./getEntitySecondaryText";

describe("getEntitySecondaryText", () => {
    it("names the user that the entity belongs to", () => {
        expect(getEntitySecondaryText({ entityId: "1", displayName: "news", snapshotUser: { id: "user-1", name: "Alice" } })).toBe("Alice");
    });

    it("shows the user's ID when the user has no name", () => {
        expect(getEntitySecondaryText({ entityId: "1", displayName: "news", snapshotUser: { id: "user-1", name: null } })).toBe("user-1");
    });

    it("shows the entity's ID below its display name", () => {
        expect(getEntitySecondaryText({ entityId: "1", displayName: "Title", snapshotUser: null })).toBe("1");
    });

    it("shows nothing when the display name is the entity's ID already", () => {
        expect(getEntitySecondaryText({ entityId: "1", displayName: null, snapshotUser: null })).toBeUndefined();
    });
});
