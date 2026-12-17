import { TextField } from "@mui/material";
import type { Editor, JSONContent } from "@tiptap/core";
import { Form } from "react-final-form";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ContentTranslationServiceProvider } from "../translator/ContentTranslationServiceProvider";
import { act, cleanup, fireEvent, render, screen, within } from "../utils/test-utils";
import { createEmptyTipTapRichTextContent, isTipTapRichTextEmpty } from "./content";
import type { TipTapRichTextEditorOptions } from "./options";
import { TipTapRichTextEditor, type TipTapRichTextEditorProps } from "./TipTapRichTextEditor";
import { TipTapRichTextEditorField } from "./TipTapRichTextEditorField";

afterEach(cleanup);

const text = (value: string, marks?: JSONContent["marks"]): JSONContent =>
    marks ? { type: "text", text: value, marks } : { type: "text", text: value };
const textBlock = (name: string, ...content: JSONContent[]): JSONContent =>
    content.length > 0 ? { type: "textBlock", attrs: { textBlock: name }, content } : { type: "textBlock", attrs: { textBlock: name } };
const paragraph = (...content: JSONContent[]) => textBlock("paragraph", ...content);
const listItem = (...content: JSONContent[]): JSONContent => ({ type: "listItem", content });
const bulletList = (...items: JSONContent[]): JSONContent => ({ type: "bulletList", content: items });
const doc = (...content: JSONContent[]): JSONContent => ({ type: "doc", content });

const urlLinkOptions: TipTapRichTextEditorOptions = {
    link: {
        createInitialData: () => ({ url: "" }),
        Form: ({ data, onChange }) => <TextField label="URL" value={data.url} onChange={(event) => onChange({ url: event.target.value })} />,
    },
};

// TipTap attaches the editor to its element.
function getEditor(container: HTMLElement): Editor {
    const editor = container.querySelector<HTMLElement & { editor?: Editor }>(".tiptap")?.editor;
    if (!editor) {
        throw new Error("Editor isn't ready");
    }
    return editor;
}

const insertText = (editor: Editor, value: string) => editor.chain().focus().insertContent({ type: "text", text: value }).run();

function renderEditor(props: Partial<TipTapRichTextEditorProps> = {}) {
    const onChange = vi.fn();
    const result = render(<TipTapRichTextEditor value={createEmptyTipTapRichTextContent()} onChange={onChange} {...props} />);
    const rerender = (rerenderProps: Partial<TipTapRichTextEditorProps>) =>
        result.rerender(<TipTapRichTextEditor value={createEmptyTipTapRichTextContent()} onChange={onChange} {...props} {...rerenderProps} />);
    return { ...result, rerender, getEditor: () => getEditor(result.container), onChange };
}

describe("TipTapRichTextEditor", () => {
    describe("content", () => {
        it("should show the value and emit the TipTap JSON of the block's format when it changes", () => {
            const { getEditor, onChange } = renderEditor({ value: doc(paragraph(text("Hello"))) });

            expect(getEditor().getJSON()).toEqual(doc(paragraph(text("Hello"))));
            expect(onChange).not.toHaveBeenCalled();

            act(() => {
                getEditor().commands.setTextSelection(6);
                insertText(getEditor(), " World");
            });

            expect(onChange).toHaveBeenLastCalledWith(doc(paragraph(text("Hello World"))));
        });

        it("should keep content of every supported feature unchanged", () => {
            const content = doc(
                textBlock("heading-1", text("Title")),
                textBlock("heading-6", text("Small")),
                paragraph(
                    text("b", [{ type: "bold" }]),
                    text("i", [{ type: "italic" }]),
                    text("u", [{ type: "underline" }]),
                    text("s", [{ type: "strike" }]),
                    text("sub", [{ type: "subscript" }]),
                    text("sup", [{ type: "superscript" }]),
                    { type: "hardBreak" },
                    text("link", [{ type: "link", attrs: { data: { url: "https://example.com" } } }]),
                ),
                {
                    type: "orderedList",
                    attrs: { start: 1, type: null },
                    content: [listItem(paragraph(text("one")), bulletList(listItem(paragraph(text("nested")))))],
                },
            );
            const { getEditor } = renderEditor({ value: content, options: { ...urlLinkOptions, underline: true } });

            expect(getEditor().getJSON()).toEqual(content);
        });

        it("should start an empty field with the default text block", () => {
            expect(createEmptyTipTapRichTextContent({ textBlocks: [{ name: "lead", label: "Lead", tag: "p" }] })).toEqual(doc(textBlock("lead")));
        });

        it("should treat content without text as empty, also in lists", () => {
            expect(isTipTapRichTextEmpty(createEmptyTipTapRichTextContent())).toBe(true);
            expect(isTipTapRichTextEmpty(doc(paragraph(), bulletList(listItem(paragraph()))))).toBe(true);
            expect(isTipTapRichTextEmpty(doc(paragraph(), bulletList(listItem(paragraph(text("a"))))))).toBe(false);
        });

        it("should reject invalid options", () => {
            expect(() => renderEditor({ options: { textBlocks: [] } })).toThrow();
            expect(() => renderEditor({ options: { listLevelMax: 0 } })).toThrow();
            expect(() => renderEditor({ options: { textBlocks: [{ name: "heading", label: "Heading", tag: "h1" }], orderedList: true } })).toThrow();
        });
    });

    describe("value set from outside", () => {
        it("should show the new value without emitting it as a change", () => {
            const { getEditor, onChange, rerender } = renderEditor({ value: doc(paragraph(text("Old"))) });

            rerender({ value: doc(paragraph(text("New"))) });

            expect(getEditor().getJSON()).toEqual(doc(paragraph(text("New"))));
            expect(onChange).not.toHaveBeenCalled();
        });

        it("should not undo later changes when an earlier value of the editor comes back", () => {
            const { getEditor, onChange, rerender } = renderEditor({ value: doc(paragraph()) });

            act(() => {
                insertText(getEditor(), "a");
                insertText(getEditor(), "b");
            });
            // React renders the value of the first change after the second already reached the editor.
            rerender({ value: onChange.mock.calls[0][0] });

            expect(getEditor().getJSON()).toEqual(doc(paragraph(text("ab"))));
        });

        it("should apply a value from outside even if it equals one the editor emitted earlier", () => {
            const { getEditor, onChange, rerender } = renderEditor({ value: doc(paragraph()) });

            act(() => {
                insertText(getEditor(), "a");
            });
            rerender({ value: onChange.mock.calls[0][0] });
            act(() => {
                insertText(getEditor(), "b");
            });
            rerender({ value: onChange.mock.calls[1][0] });
            rerender({ value: doc(paragraph(text("a"))) });

            expect(getEditor().getJSON()).toEqual(doc(paragraph(text("a"))));
        });
    });

    describe("toolbar", () => {
        it("should toggle bold on the selection", () => {
            const { getEditor, onChange } = renderEditor({ value: doc(paragraph(text("Text"))) });
            act(() => {
                getEditor().commands.setTextSelection({ from: 1, to: 5 });
            });

            fireEvent.mouseDown(screen.getByRole("button", { name: "Bold" }));

            expect(onChange).toHaveBeenLastCalledWith(doc(paragraph(text("Text", [{ type: "bold" }]))));
            expect(screen.getByRole("button", { name: "Bold" })).toHaveAttribute("aria-pressed", "true");
        });

        it("should switch the text block with the select, taking a heading out of a list", () => {
            const { getEditor, onChange } = renderEditor({ value: doc(bulletList(listItem(paragraph(text("Item"))))) });
            act(() => {
                getEditor().commands.setTextSelection(4);
            });

            fireEvent.mouseDown(screen.getByRole("combobox", { name: "Text type" }));
            fireEvent.click(within(screen.getByRole("listbox")).getByText("Heading 2"));

            expect(onChange).toHaveBeenLastCalledWith(doc(textBlock("heading-2", text("Item"))));
        });

        it("should offer only the configured text blocks and hide the select for a single one", () => {
            const { unmount } = renderEditor({
                options: {
                    textBlocks: [
                        { name: "paragraph", label: "Paragraph", tag: "p" },
                        { name: "heading-2", label: "Subtitle", tag: "h2" },
                    ],
                },
            });
            fireEvent.mouseDown(screen.getByRole("combobox", { name: "Text type" }));
            expect(
                within(screen.getByRole("listbox"))
                    .getAllByRole("option")
                    .map((option) => option.textContent),
            ).toEqual(["Paragraph", "Subtitle"]);
            unmount();

            renderEditor({ options: { textBlocks: [{ name: "paragraph", label: "Paragraph", tag: "p" }] } });
            expect(screen.queryByRole("combobox", { name: "Text type" })).not.toBeInTheDocument();
        });

        it("should name the text style select", () => {
            renderEditor({
                options: {
                    textBlocks: [
                        {
                            name: "paragraph",
                            label: "Paragraph",
                            tag: "p",
                            styles: [{ name: "small", label: "Small", element: (props, Tag) => <Tag {...props} /> }],
                        },
                    ],
                },
            });

            expect(screen.getByRole("combobox", { name: "Text style" })).toBeInTheDocument();
        });

        it("should leave non-breaking spaces, soft hyphens and the translate button off unless enabled", () => {
            const translate = async (text: string) => text;
            const renderWithTranslation = (options?: TipTapRichTextEditorOptions) =>
                render(
                    <ContentTranslationServiceProvider enabled showApplyTranslationDialog={false} translate={translate}>
                        <TipTapRichTextEditor value={createEmptyTipTapRichTextContent()} options={options} />
                    </ContentTranslationServiceProvider>,
                );

            const { unmount } = renderWithTranslation();
            expect(screen.queryByRole("button", { name: "Insert a non-breaking space" })).not.toBeInTheDocument();
            expect(screen.queryByRole("button", { name: "Insert a soft hyphen" })).not.toBeInTheDocument();
            expect(screen.queryByRole("button", { name: "Translate" })).not.toBeInTheDocument();
            unmount();

            renderWithTranslation({ nonBreakingSpace: true, softHyphen: true, contentTranslation: true });
            expect(screen.getByRole("button", { name: "Insert a non-breaking space" })).toBeInTheDocument();
            expect(screen.getByRole("button", { name: "Insert a soft hyphen" })).toBeInTheDocument();
            expect(screen.getByRole("button", { name: "Translate" })).toBeInTheDocument();
        });

        it("should only show the buttons of enabled features", () => {
            renderEditor({ options: { bold: false, sub: false, sup: false, orderedList: false, undoRedoButtons: false } });

            expect(screen.queryByRole("button", { name: "Bold" })).not.toBeInTheDocument();
            expect(screen.queryByRole("button", { name: "Underline" })).not.toBeInTheDocument();
            expect(screen.queryByRole("button", { name: "Subscript" })).not.toBeInTheDocument();
            expect(screen.queryByRole("button", { name: "Ordered list" })).not.toBeInTheDocument();
            expect(screen.queryByRole("button", { name: "Undo" })).not.toBeInTheDocument();
            expect(screen.queryByRole("button", { name: "Link" })).not.toBeInTheDocument();
            expect(screen.getByRole("button", { name: "Italic" })).toBeInTheDocument();
            expect(screen.getByRole("button", { name: "Bullet list" })).toBeInTheDocument();
        });

        it("should add a link with the data of the link form, and remove it", () => {
            const { getEditor, onChange } = renderEditor({ value: doc(paragraph(text("Visit us"))), options: urlLinkOptions });
            act(() => {
                getEditor().commands.setTextSelection({ from: 1, to: 9 });
            });

            fireEvent.mouseDown(screen.getByRole("button", { name: "Link" }));
            fireEvent.change(screen.getByLabelText("URL"), { target: { value: "https://example.com" } });
            fireEvent.click(screen.getByRole("button", { name: "OK" }));

            expect(onChange).toHaveBeenLastCalledWith(
                doc(paragraph(text("Visit us", [{ type: "link", attrs: { data: { url: "https://example.com" } } }]))),
            );

            fireEvent.mouseDown(screen.getByRole("button", { name: "Remove link" }));
            expect(onChange).toHaveBeenLastCalledWith(doc(paragraph(text("Visit us"))));
        });
    });

    describe("listLevelMax", () => {
        it("should not offer indenting for flat lists", () => {
            renderEditor({ options: { listLevelMax: 1 } });

            expect(screen.queryByRole("button", { name: "Increase indent" })).not.toBeInTheDocument();
        });

        it("should disable indenting at the maximum list level", () => {
            const { getEditor } = renderEditor({
                value: doc(bulletList(listItem(paragraph(text("A")), bulletList(listItem(paragraph(text("B"))))), listItem(paragraph(text("C"))))),
                options: { listLevelMax: 2 },
            });
            act(() => {
                getEditor().commands.setTextSelection(8);
            });

            expect(screen.getByRole("button", { name: "Increase indent" })).toBeDisabled();
        });

        it("should flatten a value with lists nested deeper than listLevelMax and emit it the way the editor shows it", () => {
            const { getEditor, onChange } = renderEditor({
                value: doc(bulletList(listItem(paragraph(text("A")), bulletList(listItem(paragraph(text("B"))))))),
                options: { listLevelMax: 1 },
            });

            const flattened = doc(bulletList(listItem(paragraph(text("A"))), listItem(paragraph(text("B")))));
            expect(getEditor().getJSON()).toEqual(flattened);
            expect(onChange).toHaveBeenCalledTimes(1);
            expect(onChange).toHaveBeenLastCalledWith(flattened);
        });

        it("should emit a value set from outside the way the editor shows it when it's nested deeper than listLevelMax", () => {
            const { onChange, rerender } = renderEditor({ options: { listLevelMax: 1 } });

            rerender({ value: doc(bulletList(listItem(paragraph(text("A")), bulletList(listItem(paragraph(text("B"))))))) });

            expect(onChange).toHaveBeenLastCalledWith(doc(bulletList(listItem(paragraph(text("A"))), listItem(paragraph(text("B"))))));
        });

        it("should correct the style of items in the value that move into a list without that style", () => {
            const orderedOnlyStyle = { name: "ordered-only", label: "Ordered only", element: (props: object) => <p {...props} /> };
            const styledItem = listItem({ ...paragraph(text("B")), attrs: { textBlock: "paragraph", textBlockStyle: "ordered-only" } });
            const { onChange } = renderEditor({
                value: doc(bulletList(listItem(paragraph(text("A")), { type: "orderedList", content: [styledItem] }))),
                options: { listLevelMax: 1, orderedList: { styles: [orderedOnlyStyle] }, unorderedList: { styles: [] } },
            });

            const items = onChange.mock.lastCall?.[0].content[0].content;
            expect(items[1].content[0].content[0].text).toBe("B");
            expect(items[1].content[0].attrs.textBlockStyle ?? null).toBeNull();
        });

        it("should not emit a value within listLevelMax", () => {
            const { onChange } = renderEditor({
                value: doc(bulletList(listItem(paragraph(text("A")), bulletList(listItem(paragraph(text("B"))))))),
                options: { listLevelMax: 2 },
            });

            expect(onChange).not.toHaveBeenCalled();
        });
    });

    describe("disabled and readOnly", () => {
        it("should disable the toolbar and prevent editing when disabled", () => {
            const { getEditor, container } = renderEditor({ value: doc(paragraph(text("Text"))), disabled: true });

            expect(getEditor().isEditable).toBe(false);
            expect(screen.getByRole("button", { name: "Bold" })).toBeDisabled();
            expect(container.querySelector(".DextinityAdminTipTapRichTextEditor-root")).toHaveClass("Mui-disabled");
        });

        it("should show only the content when readOnly", () => {
            const { getEditor, container } = renderEditor({ value: doc(textBlock("heading-3", text("Title"))), readOnly: true });

            expect(getEditor().isEditable).toBe(false);
            expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
            expect(screen.getByRole("heading", { level: 3, name: "Title" })).toBeInTheDocument();
            expect(container.querySelector("[contenteditable='true']")).not.toBeInTheDocument();
        });

        it("should become editable again without emitting a change", () => {
            const { getEditor, onChange, rerender } = renderEditor({ value: doc(paragraph(text("Text"))), disabled: true });

            rerender({ disabled: false, value: doc(paragraph(text("Text"))) });

            expect(getEditor().isEditable).toBe(true);
            expect(onChange).not.toHaveBeenCalled();
        });
    });
});

describe("TipTapRichTextEditorField", () => {
    it("should store the editor's content in the form and treat an emptied editor as missing for required", () => {
        const { container } = render(
            <Form initialValues={{ text: doc(paragraph(text("Initial"))) }} onSubmit={vi.fn()}>
                {({ handleSubmit, values, hasValidationErrors }) => (
                    <form onSubmit={handleSubmit}>
                        <TipTapRichTextEditorField name="text" label="Text" required fullWidth />
                        <output data-testid="values">{JSON.stringify(values)}</output>
                        <output data-testid="invalid">{String(hasValidationErrors)}</output>
                    </form>
                )}
            </Form>,
        );

        act(() => {
            getEditor(container).commands.selectAll();
            insertText(getEditor(container), "Changed");
        });
        expect(JSON.parse(screen.getByTestId("values").textContent ?? "")).toEqual({ text: doc(paragraph(text("Changed"))) });
        expect(screen.getByTestId("invalid")).toHaveTextContent("false");

        act(() => {
            getEditor(container).commands.clearContent(true);
        });
        expect(screen.getByTestId("invalid")).toHaveTextContent("true");
    });

    it("should start a field without a value with an empty editor, without changing the value", () => {
        const { container } = render(
            <Form onSubmit={vi.fn()}>
                {({ values }) => (
                    <>
                        <TipTapRichTextEditorField name="text" />
                        <output data-testid="values">{JSON.stringify(values)}</output>
                    </>
                )}
            </Form>,
        );

        expect(getEditor(container).getJSON()).toEqual(createEmptyTipTapRichTextContent());
        expect(screen.getByTestId("values")).toHaveTextContent("{}");
    });
});
