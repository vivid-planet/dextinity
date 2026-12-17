import { Extension, type JSONContent, Node } from "@tiptap/core";
import { plainToInstance } from "class-transformer";
import { IsUrl, validate } from "class-validator";
import { describe, expect, it } from "vitest";

import { IsTipTapRichText } from "./isTipTapRichText.js";

class UrlLinkData {
    @IsUrl()
    url: string;
}

class DescriptionInput {
    @IsTipTapRichText({ textBlocks: [{ name: "paragraph", tag: "p" }], link: UrlLinkData, maxTextBlocks: 2 })
    description: JSONContent;
}

const paragraph = (text: string, marks?: JSONContent["marks"]): JSONContent => ({
    type: "textBlock",
    attrs: { textBlock: "paragraph" },
    content: [{ type: "text", text, ...(marks ? { marks } : {}) }],
});

async function validateDescription(description: unknown) {
    return validate(plainToInstance(DescriptionInput, { description }));
}

describe("IsTipTapRichText", () => {
    it("should accept content matching the options", async () => {
        const errors = await validateDescription({ type: "doc", content: [paragraph("Hello", [{ type: "bold" }])] });
        expect(errors).toHaveLength(0);
    });

    it("should reject a text block that isn't configured", async () => {
        const errors = await validateDescription({
            type: "doc",
            content: [{ type: "textBlock", attrs: { textBlock: "heading-1" }, content: [{ type: "text", text: "Hello" }] }],
        });
        expect(errors[0]?.constraints).toEqual({ isTipTapRichText: "description must be valid TipTap JSON content" });
    });

    it("should reject more text blocks than maxTextBlocks", async () => {
        const errors = await validateDescription({ type: "doc", content: [paragraph("1"), paragraph("2"), paragraph("3")] });
        expect(errors).toHaveLength(1);
    });

    it("should accept a link whose data the link class validates", async () => {
        const errors = await validateDescription({
            type: "doc",
            content: [paragraph("Link", [{ type: "link", attrs: { data: { url: "https://example.com" } } }])],
        });
        expect(errors).toHaveLength(0);
    });

    it("should reject a link whose data the link class rejects", async () => {
        const errors = await validateDescription({
            type: "doc",
            content: [paragraph("Link", [{ type: "link", attrs: { data: { url: "not a url" } } }])],
        });
        expect(errors).toHaveLength(1);
    });

    it("should reject a link with data the link class doesn't know", async () => {
        const errors = await validateDescription({
            type: "doc",
            content: [paragraph("Link", [{ type: "link", attrs: { data: { url: "https://example.com", target: "_blank" } } }])],
        });
        expect(errors).toHaveLength(1);
    });

    it("should reject non-breaking spaces and soft hyphens unless enabled, like the Admin's editor", async () => {
        class DefaultInput {
            @IsTipTapRichText()
            description: JSONContent;
        }

        class SpecialCharactersInput {
            @IsTipTapRichText({ nonBreakingSpace: true, softHyphen: true })
            description: JSONContent;
        }

        const description = {
            type: "doc",
            content: [
                {
                    type: "textBlock",
                    attrs: { textBlock: "paragraph" },
                    content: [{ type: "text", text: "1" }, { type: "nonBreakingSpace" }, { type: "text", text: "000" }, { type: "softHyphen" }],
                },
            ],
        };

        expect(await validate(plainToInstance(DefaultInput, { description }))).toHaveLength(1);
        expect(await validate(plainToInstance(SpecialCharactersInput, { description }))).toHaveLength(0);
    });

    it("should reject a link when links aren't enabled", async () => {
        class WithoutLinkInput {
            @IsTipTapRichText()
            description: JSONContent;
        }

        const errors = await validate(
            plainToInstance(WithoutLinkInput, {
                description: { type: "doc", content: [paragraph("Link", [{ type: "link", attrs: { data: { url: "https://example.com" } } }])] },
            }),
        );
        expect(errors).toHaveLength(1);
    });
    describe("custom nodes", () => {
        const Mention = Node.create({
            name: "mention",
            group: "inline",
            inline: true,
            atom: true,
            addAttributes: () => ({ data: { default: null } }),
        });

        const contentWithMention = (data: unknown): JSONContent => ({
            type: "doc",
            content: [
                {
                    type: "textBlock",
                    attrs: { textBlock: "paragraph" },
                    content: [
                        { type: "text", text: "Hi " },
                        { type: "mention", attrs: { data } },
                    ],
                },
            ],
        });

        class MentionInput {
            @IsTipTapRichText({
                extensions: [{ extension: Mention, validateNode: (node) => typeof node.attrs?.data?.userId === "string" }],
            })
            description: JSONContent;
        }

        it("should reject a custom node without its extension", async () => {
            class WithoutExtensionInput {
                @IsTipTapRichText()
                description: JSONContent;
            }

            const errors = await validate(plainToInstance(WithoutExtensionInput, { description: contentWithMention({ userId: "1" }) }));
            expect(errors).toHaveLength(1);
        });

        it("should accept a custom node that validateNode accepts", async () => {
            const errors = await validate(plainToInstance(MentionInput, { description: contentWithMention({ userId: "1" }) }));
            expect(errors).toHaveLength(0);
        });

        it("should reject a custom node that validateNode rejects", async () => {
            const errors = await validate(plainToInstance(MentionInput, { description: contentWithMention({ userId: 1 }) }));
            expect(errors).toHaveLength(1);
        });

        it("should pass only the nodes of its extension to validateNode", async () => {
            const Hashtag = Node.create({ name: "hashtag", group: "inline", inline: true, atom: true });
            const validatedNodeTypes: Array<string | undefined> = [];

            class RecordingInput {
                @IsTipTapRichText({
                    extensions: [
                        {
                            extension: Mention,
                            validateNode: (node) => {
                                validatedNodeTypes.push(node.type);
                                return true;
                            },
                        },
                        { extension: Hashtag },
                    ],
                })
                description: JSONContent;
            }

            const description = contentWithMention({ userId: "1" });
            description.content?.[0].content?.push({ type: "hashtag" });
            const errors = await validate(plainToInstance(RecordingInput, { description }));
            expect(errors).toHaveLength(0);
            expect(validatedNodeTypes).toEqual(["mention"]);
        });

        it("should throw for validateNode on an extension that isn't a node", () => {
            expect(() =>
                IsTipTapRichText({ extensions: [{ extension: Extension.create({ name: "shortcuts" }), validateNode: () => true }] }),
            ).toThrow(/only supported for node extensions/);
        });

        it("should accept a custom node without validateNode", async () => {
            class WithoutValidateNodeInput {
                @IsTipTapRichText({ extensions: [{ extension: Mention }] })
                description: JSONContent;
            }

            const errors = await validate(plainToInstance(WithoutValidateNodeInput, { description: contentWithMention({ anything: true }) }));
            expect(errors).toHaveLength(0);
        });
    });
});
