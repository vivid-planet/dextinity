import { describe, expect, it } from "vitest";

import { deduplicateContentScopes } from "./deduplicateContentScopes";

describe("deduplicateContentScopes", () => {
    it("keeps the first occurrence of equal scopes", () => {
        const first = { domain: "main", language: "en" };
        expect(deduplicateContentScopes([first, { language: "en", domain: "main" }, { domain: "secondary" }])).toEqual([
            first,
            { domain: "secondary" },
        ]);
    });

    it("considers a null dimension and an undefined dimension equal, but not a missing one", () => {
        expect(deduplicateContentScopes([{ domain: "main" }, { domain: "main", language: null }, { domain: "main", language: undefined }])).toEqual([
            { domain: "main" },
            { domain: "main", language: null },
        ]);
    });
});
