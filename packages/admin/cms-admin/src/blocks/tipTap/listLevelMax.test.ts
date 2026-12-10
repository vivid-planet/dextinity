import { Editor } from "@tiptap/core";
import { afterEach, describe, expect, it } from "vitest";

import { buildTipTapExtensions, resolveTipTapOptions } from "./createTipTapRichTextBlock";
import { limitListNesting } from "./listLevelMax";

// Stands in for pasted HTML.
const nestedListHtml = "<ul><li><p>A</p><ul><li><p>A.1</p><ol><li><p>A.1.1</p></li></ol></li></ul></li><li><p>B</p></li></ul>";

const getHtmlWithoutTextBlockNames = (editor: Editor) => editor.getHTML().replace(/ data-text-block="[^"]*"/g, "");

describe("listLevelMax", () => {
    let editor: Editor | undefined;

    afterEach(() => {
        editor?.destroy();
    });

    function createEditor(listLevelMax: number, content = "") {
        editor = new Editor({
            extensions: buildTipTapExtensions({
                resolvedOptions: resolveTipTapOptions({ listLevelMax }),
                inlineStyles: [],
                placeholders: [],
                childBlocks: {},
                listLevelMax,
            }),
            content,
        });
        return editor;
    }

    it("should move items nested too deep up to follow their parent item, keeping their text", () => {
        const list = {
            type: "bulletList",
            content: [
                {
                    type: "listItem",
                    content: [
                        { type: "paragraph", content: [{ type: "text", text: "A" }] },
                        {
                            type: "bulletList",
                            content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "A.1" }] }] }],
                        },
                    ],
                },
            ],
        };

        expect(limitListNesting({ type: "doc", content: [list] }, 1)).toEqual({
            type: "doc",
            content: [
                {
                    type: "bulletList",
                    content: [
                        { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "A" }] }] },
                        { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "A.1" }] }] },
                    ],
                },
            ],
        });
    });

    it("should keep the order of an item's content around a list it moves up", () => {
        const paragraph = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
        const list = {
            type: "bulletList",
            content: [
                {
                    type: "listItem",
                    content: [paragraph("A"), { type: "bulletList", content: [{ type: "listItem", content: [paragraph("B")] }] }, paragraph("C")],
                },
            ],
        };

        expect(limitListNesting({ type: "doc", content: [list] }, 1)).toEqual({
            type: "doc",
            content: [
                {
                    type: "bulletList",
                    content: [
                        { type: "listItem", content: [paragraph("A")] },
                        { type: "listItem", content: [paragraph("B")] },
                        { type: "listItem", content: [paragraph("C")] },
                    ],
                },
            ],
        });
    });

    it("should keep content that can't start an item in the moved-up item before it", () => {
        const paragraph = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
        const list = {
            type: "bulletList",
            content: [
                {
                    type: "listItem",
                    content: [
                        paragraph("A"),
                        { type: "bulletList", content: [{ type: "listItem", content: [paragraph("B")] }] },
                        { type: "horizontalRule" },
                    ],
                },
            ],
        };

        expect(limitListNesting({ type: "doc", content: [list] }, 1)).toEqual({
            type: "doc",
            content: [
                {
                    type: "bulletList",
                    content: [
                        { type: "listItem", content: [paragraph("A")] },
                        { type: "listItem", content: [paragraph("B"), { type: "horizontalRule" }] },
                    ],
                },
            ],
        });
    });

    it("should keep the cursor in an item whose sub-items move up when it's indented", () => {
        const editor = createEditor(2, "<ul><li><p>A</p></li><li><p>B</p><ul><li><p>C</p></li></ul></li><li><p>D</p></li></ul>");
        let textPosOfB = -1;
        editor.state.doc.descendants((node, pos) => {
            if (node.isTextblock && node.textContent === "B") {
                textPosOfB = pos + 1;
            }
        });
        editor.commands.setTextSelection(textPosOfB + 1);

        editor.commands.sinkListItem("listItem");

        expect(getHtmlWithoutTextBlockNames(editor)).toBe("<ul><li><p>A</p><ul><li><p>B</p></li><li><p>C</p></li></ul></li><li><p>D</p></li></ul>");
        const { $from } = editor.state.selection;
        expect($from.parent.textContent).toBe("B");
        expect($from.parentOffset).toBe(1);
    });

    it("should flatten nested lists inserted into a flat-only editor, e.g. by pasting", () => {
        const editor = createEditor(1);
        editor.commands.setContent(nestedListHtml);

        expect(getHtmlWithoutTextBlockNames(editor)).toBe("<ul><li><p>A</p></li><li><p>A.1</p></li><li><p>A.1.1</p></li><li><p>B</p></li></ul>");
    });

    it("should keep nesting up to the limit", () => {
        const editor = createEditor(2);
        editor.commands.setContent(nestedListHtml);

        expect(getHtmlWithoutTextBlockNames(editor)).toBe(
            "<ul><li><p>A</p><ul><li><p>A.1</p></li><li><p>A.1.1</p></li></ul></li><li><p>B</p></li></ul>",
        );
    });

    it("should not indent a list item beyond the limit with Tab", () => {
        const editor = createEditor(1, "<ul><li><p>A</p></li><li><p>B</p></li></ul>");
        editor.commands.setTextSelection(editor.state.doc.content.size - 3);

        const handled = editor.view.someProp("handleKeyDown", (handleKeyDown) =>
            handleKeyDown(editor.view, new KeyboardEvent("keydown", { key: "Tab" })),
        );

        expect(handled).toBe(true);
        expect(getHtmlWithoutTextBlockNames(editor)).toBe("<ul><li><p>A</p></li><li><p>B</p></li></ul>");
    });

    it("should indent a list item with Tab below the limit", () => {
        const editor = createEditor(2, "<ul><li><p>A</p></li><li><p>B</p></li></ul>");
        editor.commands.setTextSelection(editor.state.doc.content.size - 3);

        editor.view.someProp("handleKeyDown", (handleKeyDown) => handleKeyDown(editor.view, new KeyboardEvent("keydown", { key: "Tab" })));

        expect(getHtmlWithoutTextBlockNames(editor)).toBe("<ul><li><p>A</p><ul><li><p>B</p></li></ul></li></ul>");
    });
});
