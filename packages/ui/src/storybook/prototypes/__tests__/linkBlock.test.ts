import { describe, expect, it } from "vitest";

import {
    completeLink,
    completePhone,
    completeUrl,
    createLinkFields,
    hrefToLink,
    linkSummary,
    linkToHref,
    missingLink,
    validateLink,
} from "../cmsPrototype/linkBlock";

const link = (activeType: string, fields: Record<string, string> = {}) => ({ ...createLinkFields(), activeType, ...fields });

describe("missingLink", () => {
    it.each([
        ["internal", {}, "Link target missing"],
        ["internal", { "internal.targetPage": "deleted" }, "Link target missing"],
        ["internal", { "internal.targetPage": "contact" }, undefined],
        ["external", {}, "Link: URL missing"],
        ["external", { "external.targetUrl": "https://" }, "Link: URL not valid"],
        ["external", { "external.targetUrl": "https://example.com/a?b=c" }, undefined],
        ["external", { "external.targetUrl": "example.com" }, undefined],
        ["external", { "external.targetUrl": "mailto:office@example.com" }, undefined],
        ["external", { "external.targetUrl": "mailto:office" }, "Link: URL not valid"],
        ["external", { "external.targetUrl": "javascript://example.com/%0aalert(1)" }, "Link: URL not valid"],
        ["damFileDownload", {}, "File for the link missing"],
        ["damFileDownload", { "damFileDownload.file": "terms" }, undefined],
        ["email", { "email.email": "office" }, "Link: email address not valid"],
        ["email", { "email.email": "office@example.com" }, undefined],
        ["phone", { "phone.phone": "+43 (0)1 234-567" }, undefined],
        ["phone", { "phone.phone": "call me" }, "Link: phone number not valid"],
    ])("%s %o", (type, fields, expected) => {
        expect(missingLink(link(type, fields))).toBe(expected);
    });
});

it("only checks the shown target", () => {
    expect(validateLink(link("internal", { "email.email": "office" }))).toEqual({});
});

it("completes a web address", () => {
    expect(completeUrl(" www.example.com/news ")).toBe("https://www.example.com/news");
    expect(completeUrl("http://example.com")).toBe("http://example.com");
    expect(completeUrl("example")).toBe("example");
});

it.each([
    ["+43 (0)1 234-567", "+43 1 234 567"],
    [" 01/234567 ", "01 234567"],
    ["call me", "call me"],
])("tidies up the phone number %s", (typed, expected) => {
    expect(completePhone(typed)).toBe(expected);
});

it("only completes the shown target", () => {
    const typed = { "external.targetUrl": "example.com", "phone.phone": "01/2" };
    expect(completeLink(link("external", typed))).toMatchObject({ "external.targetUrl": "https://example.com", "phone.phone": "01/2" });
});

describe("links of a rich text", () => {
    it("keeps a link with all its settings in the href", () => {
        const fields = link("internal", {
            "internal.targetPage": "contact",
            "internal.targetPageAnchor": "group:a&b",
            "internal.anchorOffset": "40",
            title: "Opening hours",
        });
        expect(hrefToLink(linkToHref(fields))).toEqual(fields);
    });

    it.each([
        ["mailto:office@example.com?subject=Hi", "office@example.com"],
        ["mailto:100%@example.com", "100%@example.com"],
        ["tel:+431234", "+431234"],
        ["https://example.com", "https://example.com"],
        ["/contact#facts", "Contact · #facts"],
    ])("reads the pasted link %s", (href, summary) => {
        expect(linkSummary(hrefToLink(href))).toBe(summary);
    });

    it("starts empty without a link", () => {
        expect(hrefToLink(null)).toEqual(createLinkFields());
    });
});
