import { describe, expect, it } from "vitest";

import { isTimeInOrder } from "../timeRange";

describe("isTimeInOrder", () => {
    it("keeps the start at or before the end, and the end at or after the start", () => {
        expect(isTimeInOrder({ hours: 9, minutes: 0 }, "start", { hours: 9, minutes: 0 })).toBe(true);
        expect(isTimeInOrder({ hours: 9, minutes: 15 }, "start", { hours: 9, minutes: 0 })).toBe(false);
        expect(isTimeInOrder({ hours: 8, minutes: 45 }, "end", { hours: 9, minutes: 0 })).toBe(false);
        expect(isTimeInOrder({ hours: 10, minutes: 0 }, "end", { hours: 9, minutes: 0 })).toBe(true);
    });

    it("allows any time while the other end isn't set", () => {
        expect(isTimeInOrder({ hours: 23, minutes: 59 }, "start", null)).toBe(true);
    });
});
