import { Editor } from "@tiptap/core";
import { afterEach, describe, expect, it } from "vitest";

import { buildTipTapExtensions } from "./buildExtensions";
import { resolveTipTapOptions } from "./options";

const getHtmlWithoutTextBlockNames = (editor: Editor) => editor.getHTML().replace(/ data-text-block="[^"]*"/g, "");

describe("maxTextBlocks", () => {
    let editor: Editor | undefined;

    afterEach(() => {
        editor?.destroy();
    });

    function createEditor(maxTextBlocks: number, content = "") {
        editor = new Editor({ extensions: buildTipTapExtensions(resolveTipTapOptions({ maxTextBlocks })), content });
        return editor;
    }

    it("should remove the text blocks beyond the limit when setting content", () => {
        const editor = createEditor(2);
        editor.commands.setContent("<p>A</p><p>B</p><p>C</p>");

        expect(getHtmlWithoutTextBlockNames(editor)).toBe("<p>A</p><p>B</p>");
    });

    it("should remove the text blocks beyond the limit when inserting content, e.g. by pasting", () => {
        const editor = createEditor(2, "<p>A</p>");
        editor.commands.insertContentAt(editor.state.doc.content.size, "<p>B</p><p>C</p><p>D</p>");

        expect(getHtmlWithoutTextBlockNames(editor)).toBe("<p>A</p><p>B</p>");
    });

    it("should keep content up to the limit", () => {
        const editor = createEditor(2);
        editor.commands.setContent("<p>A</p><p>B</p>");

        expect(getHtmlWithoutTextBlockNames(editor)).toBe("<p>A</p><p>B</p>");
    });
});
