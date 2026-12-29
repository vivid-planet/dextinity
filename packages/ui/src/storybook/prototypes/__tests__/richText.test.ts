import { describe, expect, it } from "vitest";

import { bulletList, cleanRichText, inlineContent, paragraphs, plainText } from "../cmsPrototype/richText";

describe("plainText", () => {
    it("puts each paragraph and list item on its own line", () => {
        expect(plainText(`${paragraphs("One & two", "Three")}${bulletList("Four", "Five")}`)).toBe("One & two\nThree\nFour\nFive");
    });

    it("is empty without text", () => {
        expect(plainText("<p></p>")).toBe("");
        expect(plainText(undefined)).toBe("");
    });
});

describe("cleanRichText", () => {
    it("keeps the formatting of the editor", () => {
        const html =
            '<h2>Title</h2><p>A <strong>bold</strong> <a href="/contact">link</a>, x<sup>2</sup> <span data-inline-style="small">small</span></p><ul><li><p>Item</p><ul><li><p>Nested</p></li></ul></li></ul>';
        expect(cleanRichText(html)).toBe(html);
    });

    it("turns what browsers add while typing into paragraphs", () => {
        expect(cleanRichText('First<div style="color: red"><b>Second</b></div><div><br></div><p>Third</p>')).toBe(
            "<p>First</p><p><strong>Second</strong></p><p></p><p>Third</p>",
        );
    });

    it("removes scripts and unsafe links", () => {
        expect(cleanRichText('<p onclick="a()"><a href="javascript:a()">x</a><img src="a" onerror="a()">&lt;b&gt;</p>')).toBe("<p>x&lt;b&gt;</p>");
    });

    it("is empty without text", () => {
        expect(cleanRichText("<p><br></p>")).toBe("");
    });
});

it("reads the content of a single paragraph", () => {
    expect(inlineContent('<p>A <span data-inline-style="highlight">b</span></p>')).toBe('A <span data-inline-style="highlight">b</span>');
});

it("joins several paragraphs with a space", () => {
    expect(inlineContent("First<div>Second</div>")).toBe("First Second");
});
