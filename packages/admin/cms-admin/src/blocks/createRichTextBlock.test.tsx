import type { Dispatch, SetStateAction } from "react";
import { MemoryRouter } from "react-router";
import { cleanup, fireEvent, render } from "test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createExternalLinkBlock } from "./createExternalLinkBlock";
import { createRichTextBlock, type RichTextBlockState } from "./createRichTextBlock";

const RichTextBlock = createRichTextBlock({ link: createExternalLinkBlock({ name: "ExternalLink" }) });

function pasteHtml(html: string, text = "") {
    const editor = document.querySelector("[contenteditable=true]");

    if (!editor) {
        throw new Error("Rich text editor not found");
    }

    fireEvent.paste(editor, {
        clipboardData: {
            types: ["text/html", "text/plain"],
            getData: (type: string) => (type === "text/html" ? html : text),
        },
    });
}

function renderRichTextBlock() {
    const updateState = vi.fn<Dispatch<SetStateAction<RichTextBlockState>>>();

    render(
        <MemoryRouter>
            <RichTextBlock.AdminComponent state={RichTextBlock.defaultValues()} updateState={updateState} />
        </MemoryRouter>,
    );

    return { updateState };
}

describe("createRichTextBlock", () => {
    afterEach(() => {
        cleanup();
    });

    it("should insert the text of pasted HTML", () => {
        const { updateState } = renderRichTextBlock();

        pasteHtml("<p>Pasted text</p>", "Pasted text");

        expect(updateState).toHaveBeenCalledTimes(1);
        const [nextState] = updateState.mock.lastCall ?? [];
        expect(typeof nextState === "object" && nextState.editorState.getCurrentContent().getPlainText()).toBe("Pasted text");
    });

    it.each(["", "<meta charset='utf-8'>", "<br>", "<html><body><!--StartFragment--><!--EndFragment--></body></html>"])(
        "should ignore pasted HTML without content: %j",
        (html) => {
            const { updateState } = renderRichTextBlock();
            const handleError = vi.fn((event: ErrorEvent) => event.preventDefault());
            window.addEventListener("error", handleError);

            pasteHtml(html);

            window.removeEventListener("error", handleError);
            expect(handleError).not.toHaveBeenCalled();
            expect(updateState).not.toHaveBeenCalled();
        },
    );
});
