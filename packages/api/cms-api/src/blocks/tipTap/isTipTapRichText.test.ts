import type { JSONContent } from "@tiptap/core";
import { plainToInstance } from "class-transformer";
import { IsUrl, validate } from "class-validator";
import { describe, expect, it } from "vitest";

import { IsTipTapRichText } from "./isTipTapRichText.js";

class UrlLinkData {
    @IsUrl()
    url: string;
}

class DescriptionInput {
    @IsTipTapRichText({
        textBlocks: [
            { name: "paragraph", tag: "p" },
            { name: "heading-2", tag: "h2" },
        ],
        link: UrlLinkData,
        listLevelMax: 1,
    })
    description: JSONContent;
}

const text = (value: string, marks?: JSONContent["marks"]): JSONContent => ({ type: "text", text: value, ...(marks ? { marks } : {}) });
const textBlock = (name: string, ...content: JSONContent[]): JSONContent => ({ type: "textBlock", attrs: { textBlock: name }, content });
const paragraph = (...content: JSONContent[]) => textBlock("paragraph", ...content);
const listItem = (...content: JSONContent[]): JSONContent => ({ type: "listItem", content });
const doc = (...content: JSONContent[]): JSONContent => ({ type: "doc", content });

async function validateDescription(description: unknown) {
    return validate(plainToInstance(DescriptionInput, { description }));
}

describe("IsTipTapRichText", () => {
    it("should accept content matching the options", async () => {
        const errors = await validateDescription(
            doc(
                textBlock("heading-2", text("Title")),
                paragraph(text("Hello", [{ type: "bold" }]), { type: "hardBreak" }, text("World", [{ type: "subscript" }])),
                { type: "bulletList", content: [listItem(paragraph(text("Item")))] },
            ),
        );
        expect(errors).toHaveLength(0);
    });

    it("should reject a text block that isn't configured", async () => {
        const errors = await validateDescription(doc(textBlock("heading-1", text("Hello"))));
        expect(errors[0]?.constraints).toEqual({ isTipTapRichText: "description must be valid TipTap JSON content" });
    });

    it("should reject a mark the options disable", async () => {
        const errors = await validateDescription(doc(paragraph(text("Hello", [{ type: "underline" }]))));
        expect(errors).toHaveLength(1);
    });

    it("should reject lists nested deeper than listLevelMax", async () => {
        const errors = await validateDescription(
            doc({ type: "bulletList", content: [listItem(paragraph(text("A")), { type: "bulletList", content: [listItem(paragraph(text("B")))] })] }),
        );
        expect(errors).toHaveLength(1);
    });

    it("should reject nodes of features the editor doesn't offer", async () => {
        expect(await validateDescription(doc(paragraph(text("A"), { type: "nonBreakingSpace" }, text("B"))))).toHaveLength(1);
        expect(await validateDescription(doc(paragraph(text("A"), { type: "softHyphen" }, text("B"))))).toHaveLength(1);
    });

    it("should accept a link whose data the link class validates", async () => {
        const errors = await validateDescription(doc(paragraph(text("Link", [{ type: "link", attrs: { data: { url: "https://example.com" } } }]))));
        expect(errors).toHaveLength(0);
    });

    it("should reject a link whose data the link class rejects", async () => {
        const errors = await validateDescription(doc(paragraph(text("Link", [{ type: "link", attrs: { data: { url: "not a url" } } }]))));
        expect(errors).toHaveLength(1);
    });

    it("should reject a link with data the link class doesn't know", async () => {
        const errors = await validateDescription(
            doc(paragraph(text("Link", [{ type: "link", attrs: { data: { url: "https://example.com", target: "_blank" } } }]))),
        );
        expect(errors).toHaveLength(1);
    });

    it("should reject a link when links aren't enabled", async () => {
        class WithoutLinkInput {
            @IsTipTapRichText()
            description: JSONContent;
        }

        const errors = await validate(
            plainToInstance(WithoutLinkInput, {
                description: doc(paragraph(text("Link", [{ type: "link", attrs: { data: { url: "https://example.com" } } }]))),
            }),
        );
        expect(errors).toHaveLength(1);
    });

    it("should reject a value that isn't TipTap content", async () => {
        expect(await validateDescription("<p>Hello</p>")).toHaveLength(1);
        expect(await validateDescription({ type: "doc", content: [{ type: "paragraph" }] })).toHaveLength(1);
    });
});
