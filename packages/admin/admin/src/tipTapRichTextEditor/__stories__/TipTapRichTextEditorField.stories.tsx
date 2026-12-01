import { Box, Stack, TextField } from "@mui/material";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { JSONContent } from "@tiptap/core";
import arrayMutators from "final-form-arrays";
import { useRef } from "react";
import { FieldArray } from "react-final-form-arrays";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { Alert } from "../../alert/Alert";
import { Button } from "../../common/buttons/Button";
import { FinalForm } from "../../FinalForm";
import { createEmptyTipTapRichTextContent } from "../content";
import { convertDraftJsToTipTapRichTextContent, type DraftJsRawContent } from "../convertDraftJsToTipTapRichTextContent";
import type { TipTapRichTextEditorOptions } from "../options";
import { TipTapRichTextEditor } from "../TipTapRichTextEditor";
import { TipTapRichTextEditorField } from "../TipTapRichTextEditorField";
import type { TipTapRichTextEditorApi } from "../useTipTapRichTextEditor";

type Story = StoryObj<typeof TipTapRichTextEditorField>;

const config: Meta<typeof TipTapRichTextEditorField> = {
    component: TipTapRichTextEditorField,
    title: "components/form/TipTapRichTextEditorField",
};
export default config;

const noop = () => {
    // not handled
};

const getEditors = (canvasElement: HTMLElement) => Array.from(canvasElement.querySelectorAll<HTMLElement>(".tiptap"));

const getFormValues = (canvasElement: HTMLElement) => JSON.parse(within(canvasElement).getByTestId("form-state").textContent ?? "");

/**
 * user-event doesn't implement moving the cursor with the arrow keys in an editable element, and a
 * double click selects only a word, so the selection is set on the DOM.
 */
async function selectText(editor: HTMLElement, text: string, { collapseToEnd = false }: { collapseToEnd?: boolean } = {}) {
    const walker = editor.ownerDocument.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
        const node = walker.currentNode as Text;
        const index = node.data.indexOf(text);
        if (index >= 0) {
            editor.focus();
            const end = index + text.length;
            editor.ownerDocument.getSelection()?.setBaseAndExtent(node, collapseToEnd ? end : index, node, end);
            // ProseMirror reads the DOM selection on the selectionchange event.
            await waitFor(() => expect(editor.ownerDocument.getSelection()?.toString()).toBe(collapseToEnd ? "" : text));
            await new Promise((resolve) => setTimeout(resolve, 50));
            return;
        }
    }
    throw new Error(`"${text}" not found in the editor`);
}

const placeCursorAfter = (editor: HTMLElement, text: string) => selectText(editor, text, { collapseToEnd: true });

function FormState({ values }: { values: object }) {
    return (
        <Alert title="FormState">
            <pre data-testid="form-state">{JSON.stringify(values, null, 2)}</pre>
        </Alert>
    );
}

const paragraph = (text?: string, marks?: JSONContent["marks"]): JSONContent => ({
    type: "textBlock",
    attrs: { textBlock: "paragraph" },
    ...(text ? { content: [{ type: "text", text, ...(marks ? { marks } : {}) }] } : {}),
});

const urlLinkOptions: TipTapRichTextEditorOptions = {
    link: {
        createInitialData: () => ({ url: "" }),
        Form: ({ data, onChange }) => (
            <TextField label="URL" fullWidth value={data.url} onChange={(event) => onChange({ url: event.target.value })} />
        ),
    },
};

/**
 * Stores the content in the format of the TipTap rich text block. A required field rejects an editor the user emptied.
 */
export const Default: Story = {
    tags: ["test"],
    render: () => (
        <FinalForm<{ text?: JSONContent }> mode="edit" onSubmit={noop} subscription={{ values: true }}>
            {({ values }) => (
                <>
                    <TipTapRichTextEditorField name="text" label="Text" required fullWidth />
                    <FormState values={values} />
                </>
            )}
        </FinalForm>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const [editor] = getEditors(canvasElement);

        await userEvent.click(editor);
        await userEvent.keyboard("Hello ");
        await userEvent.click(canvas.getByRole("button", { name: "Bold" }));
        await userEvent.keyboard("World");

        await waitFor(() =>
            expect(getFormValues(canvasElement)).toEqual({
                text: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            attrs: { textBlock: "paragraph" },
                            content: [
                                { type: "text", text: "Hello " },
                                { type: "text", text: "World", marks: [{ type: "bold" }] },
                            ],
                        },
                    ],
                },
            }),
        );
    },
};

const limitedFeaturesOptions: TipTapRichTextEditorOptions = {
    textBlocks: [
        { name: "paragraph", label: "Paragraph", tag: "p" },
        { name: "heading-2", label: "Heading", tag: "h2" },
        { name: "heading-3", label: "Subheading", tag: "h3" },
    ],
    sub: false,
    sup: false,
    orderedList: false,
    minHeight: 80,
};

/**
 * Each feature can be disabled, and the text blocks are chosen per field.
 */
export const LimitedFeatures: Story = {
    render: () => (
        <FinalForm<{ text?: JSONContent }> mode="edit" onSubmit={noop} subscription={{ values: true }}>
            {({ values }) => (
                <>
                    <TipTapRichTextEditorField name="text" label="Text" fullWidth options={limitedFeaturesOptions} />
                    <FormState values={values} />
                </>
            )}
        </FinalForm>
    ),
};

const flatListOptions: TipTapRichTextEditorOptions = { listLevelMax: 1 };

/**
 * With `listLevelMax: 1`, lists stay flat: Tab doesn't indent, and nested lists pasted in are flattened.
 */
export const FlatLists: Story = {
    tags: ["test"],
    render: () => (
        <FinalForm<{ text?: JSONContent }>
            mode="edit"
            onSubmit={noop}
            subscription={{ values: true }}
            initialValues={{ text: { type: "doc", content: [{ type: "bulletList", content: [{ type: "listItem", content: [paragraph("One")] }] }] } }}
        >
            {({ values }) => (
                <>
                    <TipTapRichTextEditorField name="text" label="Text" fullWidth options={flatListOptions} />
                    <FormState values={values} />
                </>
            )}
        </FinalForm>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const [editor] = getEditors(canvasElement);

        await placeCursorAfter(editor, "One");
        await userEvent.keyboard("{Enter}Two{Tab}");

        await waitFor(() =>
            expect(getFormValues(canvasElement).text.content).toEqual([
                {
                    type: "bulletList",
                    content: [
                        { type: "listItem", content: [paragraph("One")] },
                        { type: "listItem", content: [paragraph("Two")] },
                    ],
                },
            ]),
        );
        await expect(canvas.queryByRole("button", { name: "Increase indent" })).not.toBeInTheDocument();
    },
};

/**
 * A value changed from outside the editor, here with `form.change`, shows up in the editor.
 */
export const ValueSetFromOutside: Story = {
    tags: ["test"],
    render: () => (
        <FinalForm<{ text?: JSONContent }> mode="edit" onSubmit={noop} subscription={{ values: true }}>
            {({ values, form }) => (
                <>
                    <TipTapRichTextEditorField name="text" label="Text" fullWidth />
                    <Button
                        variant="textDark"
                        onClick={() =>
                            form.change("text", {
                                type: "doc",
                                content: [
                                    { type: "textBlock", attrs: { textBlock: "heading-2" }, content: [{ type: "text", text: "Template" }] },
                                    paragraph("Loaded from outside"),
                                ],
                            })
                        }
                    >
                        Load template
                    </Button>
                    <FormState values={values} />
                </>
            )}
        </FinalForm>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await userEvent.click(canvas.getByRole("button", { name: "Load template" }));

        const [editor] = getEditors(canvasElement);
        await waitFor(() => expect(within(editor).getByRole("heading", { level: 2, name: "Template" })).toBeInTheDocument());
        await expect(within(editor).getByText("Loaded from outside")).toBeInTheDocument();
    },
};

const fieldArrayOptions: TipTapRichTextEditorOptions = { textBlocks: [{ name: "paragraph", label: "Paragraph", tag: "p" }], minHeight: 60 };

/**
 * Several editors in a `FieldArray`. The placeholder buttons insert at the cursor of the editor that
 * was focused last, which `onFocus` passes the API of.
 */
export const FieldArrayWithPlaceholders: Story = {
    tags: ["test"],
    render: function Render() {
        const lastFocusedEditor = useRef<TipTapRichTextEditorApi | null>(null);
        const placeholders = ["{{firstName}}", "{{lastName}}"];

        return (
            <FinalForm<{ paragraphs: JSONContent[] }>
                mode="edit"
                onSubmit={noop}
                subscription={{ values: true }}
                mutators={{ ...arrayMutators }}
                initialValues={{
                    paragraphs: [
                        { type: "doc", content: [paragraph("First paragraph")] },
                        { type: "doc", content: [paragraph("Dear ,")] },
                    ],
                }}
            >
                {({ values, form }) => (
                    <>
                        <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
                            {placeholders.map((placeholder) => (
                                <Button key={placeholder} variant="outlined" onClick={() => lastFocusedEditor.current?.insertText(placeholder)}>
                                    Insert {placeholder}
                                </Button>
                            ))}
                        </Stack>
                        <FieldArray<JSONContent> name="paragraphs">
                            {({ fields }) =>
                                fields.map((name, index) => (
                                    <Box key={name} sx={{ mb: 2 }}>
                                        <TipTapRichTextEditorField
                                            name={name}
                                            label={`Paragraph ${index + 1}`}
                                            fullWidth
                                            options={fieldArrayOptions}
                                            onFocus={(api) => {
                                                lastFocusedEditor.current = api;
                                            }}
                                        />
                                        <Button variant="textDark" onClick={() => fields.remove(index)}>
                                            Remove paragraph {index + 1}
                                        </Button>
                                    </Box>
                                ))
                            }
                        </FieldArray>
                        <Button
                            variant="textDark"
                            onClick={() => form.mutators.push("paragraphs", createEmptyTipTapRichTextContent(fieldArrayOptions))}
                        >
                            Add paragraph
                        </Button>
                        <FormState values={values} />
                    </>
                )}
            </FinalForm>
        );
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const secondEditor = getEditors(canvasElement)[1];

        await placeCursorAfter(secondEditor, "Dear ");
        await userEvent.click(canvas.getByRole("button", { name: "Insert {{firstName}}" }));

        await waitFor(() => expect(getFormValues(canvasElement).paragraphs[1]).toEqual({ type: "doc", content: [paragraph("Dear {{firstName}},")] }));

        await userEvent.click(canvas.getByRole("button", { name: "Remove paragraph 1" }));

        // The remaining value moves to the first editor.
        await waitFor(() => expect(getEditors(canvasElement)).toHaveLength(1));
        await expect(getEditors(canvasElement)[0]).toHaveTextContent("Dear {{firstName}},");
    },
};

const draftJsValue: DraftJsRawContent = {
    blocks: [
        { text: "Stored by admin-rte", type: "header-two", depth: 0, inlineStyleRanges: [], entityRanges: [] },
        {
            text: "Bold and a link",
            type: "unstyled",
            depth: 0,
            inlineStyleRanges: [{ offset: 0, length: 4, style: "BOLD" }],
            entityRanges: [{ offset: 11, length: 4, key: 0 }],
        },
        { text: "Item", type: "unordered-list-item", depth: 0, inlineStyleRanges: [], entityRanges: [] },
        { text: "Nested item", type: "unordered-list-item", depth: 1, inlineStyleRanges: [], entityRanges: [] },
    ],
    entityMap: { 0: { type: "LINK", data: { url: "https://example.com" } } },
};

/**
 * A field switched from `@dextinity/admin-rte` converts its Draft.js value when loading the form, and
 * stores the TipTap content on the next save.
 */
export const DraftJsMigration: Story = {
    tags: ["test"],
    render: () => (
        <FinalForm<{ text?: JSONContent }>
            mode="edit"
            onSubmit={noop}
            subscription={{ values: true }}
            initialValues={{ text: convertDraftJsToTipTapRichTextContent(draftJsValue, urlLinkOptions) }}
        >
            {({ values }) => (
                <>
                    <TipTapRichTextEditorField name="text" label="Text" fullWidth options={urlLinkOptions} />
                    <FormState values={values} />
                </>
            )}
        </FinalForm>
    ),
    play: async ({ canvasElement }) => {
        const [editor] = getEditors(canvasElement);

        await expect(within(editor).getByRole("heading", { level: 2, name: "Stored by admin-rte" })).toBeInTheDocument();
        await expect(within(editor).getByText("link")).toHaveAttribute("data-cms-link", JSON.stringify({ url: "https://example.com" }));
        await expect(within(editor).getByText("Nested item")).toBeInTheDocument();
    },
};

/**
 * Adds a link with the data of the link form, here a plain URL.
 */
export const Links: Story = {
    tags: ["test"],
    render: () => (
        <FinalForm<{ text?: JSONContent }>
            mode="edit"
            onSubmit={noop}
            subscription={{ values: true }}
            initialValues={{ text: { type: "doc", content: [paragraph("Website")] } }}
        >
            {({ values }) => (
                <>
                    <TipTapRichTextEditorField name="text" label="Text" fullWidth options={urlLinkOptions} />
                    <FormState values={values} />
                </>
            )}
        </FinalForm>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const body = within(canvasElement.ownerDocument.body);
        const [editor] = getEditors(canvasElement);

        await selectText(editor, "Website");
        await userEvent.click(canvas.getByRole("button", { name: "Link" }));
        await userEvent.type(await body.findByLabelText("URL"), "https://example.com");
        await userEvent.click(body.getByRole("button", { name: "OK" }));

        await waitFor(() =>
            expect(getFormValues(canvasElement).text.content).toEqual([
                paragraph("Website", [{ type: "link", attrs: { data: { url: "https://example.com" } } }]),
            ]),
        );

        await userEvent.click(canvas.getByRole("button", { name: "Remove link" }));
        await waitFor(() => expect(getFormValues(canvasElement).text.content).toEqual([paragraph("Website")]));
    },
};

const formattedValue: JSONContent = {
    type: "doc",
    content: [
        { type: "textBlock", attrs: { textBlock: "heading-3" }, content: [{ type: "text", text: "Formatted" }] },
        {
            type: "textBlock",
            attrs: { textBlock: "paragraph" },
            content: [
                { type: "text", text: "Some " },
                { type: "text", text: "bold", marks: [{ type: "bold" }] },
                { type: "text", text: " text" },
            ],
        },
        { type: "bulletList", content: [{ type: "listItem", content: [paragraph("Item")] }] },
    ],
};

/**
 * `disabled` keeps the field with a disabled toolbar, `readOnly` shows only the content, e.g. on a details page.
 */
export const DisabledAndReadOnly: Story = {
    render: () => (
        <>
            <FinalForm<{ text?: JSONContent }> mode="edit" onSubmit={noop} initialValues={{ text: formattedValue }}>
                {() => <TipTapRichTextEditorField name="text" label="Disabled" fullWidth disabled />}
            </FinalForm>
            <Box sx={{ mt: 4 }}>
                <TipTapRichTextEditor value={formattedValue} readOnly />
            </Box>
        </>
    ),
};
