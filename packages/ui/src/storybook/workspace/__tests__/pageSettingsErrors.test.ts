import { describe, expect, it } from "vitest";

import { getPageSettingsErrors } from "../cmsPrototype/PageSettingsFields";

const linkForm = {
    name: "About us",
    slug: "about-us",
    linkTarget: "https://about.example.com",
    documentType: "link" as const,
    hiddenInMenu: false,
    isSlugEdited: false,
};

describe("getPageSettingsErrors", () => {
    it("blocks a link whose subpages would move up to a path a redirect leads away from", () => {
        expect(getPageSettingsErrors(linkForm, { isSubmitted: false, isPathTaken: false, redirectedPaths: ["/team"] }).address).toContain("“/team”");
    });

    it("blocks a link whose subpages would move up to a path another page has", () => {
        expect(getPageSettingsErrors(linkForm, { isSubmitted: false, isPathTaken: true }).address).toBeDefined();
    });

    it("shows the missing URL of a link first", () => {
        expect(getPageSettingsErrors({ ...linkForm, linkTarget: "" }, { isSubmitted: true, isPathTaken: true }).address).toBe(
            "Enter an address that starts with https://.",
        );
    });
});
