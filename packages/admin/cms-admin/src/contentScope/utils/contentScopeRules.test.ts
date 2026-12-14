import { describe, expect, it } from "vitest";

import { contentScopesAreEqual, isScopeWithin } from "./contentScopeRules";

describe("contentScopesAreEqual", () => {
    it("considers scopes with the same values equal", () => {
        expect(contentScopesAreEqual({ domain: "main", language: "en" }, { domain: "main", language: "en" })).toBe(true);
    });

    it("ignores the key order", () => {
        expect(contentScopesAreEqual({ domain: "main", language: "en" }, { language: "en", domain: "main" })).toBe(true);
    });

    it("considers scopes with different values unequal", () => {
        expect(contentScopesAreEqual({ domain: "main" }, { domain: "secondary" })).toBe(false);
    });

    it("considers scopes with different keys unequal", () => {
        expect(contentScopesAreEqual({ domain: "main" }, { domain: "main", language: "en" })).toBe(false);
    });

    it("considers two undefined scopes equal", () => {
        expect(contentScopesAreEqual(undefined, undefined)).toBe(true);
    });

    it("considers an undefined scope and an empty scope equal", () => {
        expect(contentScopesAreEqual(undefined, {})).toBe(true);
    });

    it("considers a null dimension and a missing dimension unequal", () => {
        expect(contentScopesAreEqual({ domain: "main", language: null }, { domain: "main" })).toBe(false);
    });

    it("considers an undefined dimension and a missing dimension unequal", () => {
        expect(contentScopesAreEqual({ domain: "main", language: undefined }, { domain: "main" })).toBe(false);
    });

    it("considers a null dimension and an undefined dimension equal", () => {
        expect(contentScopesAreEqual({ domain: "main", language: null }, { domain: "main", language: undefined })).toBe(true);
    });

    it("considers a null dimension and a dimension with a value unequal", () => {
        expect(contentScopesAreEqual({ domain: "main", language: null }, { domain: "main", language: "en" })).toBe(false);
    });

    it("gives the wildcard no special meaning", () => {
        expect(contentScopesAreEqual({ domain: "*" }, { domain: "main" })).toBe(false);
    });
});

describe("isScopeWithin", () => {
    it.each([
        { scope: { domain: "main" }, containingScope: { domain: "main" }, expected: true },
        { scope: { domain: "main" }, containingScope: { domain: "secondary" }, expected: false },
        { scope: { domain: "main" }, containingScope: { domain: "*" }, expected: true },
        { scope: { domain: "*" }, containingScope: { domain: "main" }, expected: false },
        { scope: { domain: "main" }, containingScope: { domain: "main", language: "en" }, expected: true },
        { scope: { domain: "main", language: "en" }, containingScope: { domain: "main" }, expected: false },
        { scope: {}, containingScope: { domain: "main" }, expected: true },
        { scope: { domain: "main", language: null }, containingScope: { domain: "main" }, expected: true },
        { scope: { domain: null }, containingScope: { domain: null, language: "de" }, expected: true },
        { scope: { domain: "main", language: undefined }, containingScope: { domain: "main", language: null }, expected: true },
        { scope: { domain: "main" }, containingScope: { domain: "main", language: "*" }, expected: true },
        { scope: { domain: "main", language: null }, containingScope: { domain: "main", language: "*" }, expected: true },
    ])("$scope within $containingScope → $expected", ({ scope, containingScope, expected }) => {
        expect(isScopeWithin(scope, containingScope)).toBe(expected);
    });
});
