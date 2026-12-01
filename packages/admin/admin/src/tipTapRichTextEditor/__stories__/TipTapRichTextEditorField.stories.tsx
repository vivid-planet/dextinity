import { Box, Stack, TextField as MuiTextField } from "@mui/material";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { JSONContent } from "@tiptap/react";
import arrayMutators from "final-form-arrays";
import { useRef } from "react";
import { Form } from "react-final-form";
import { FieldArray } from "react-final-form-arrays";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { Alert } from "../../alert/Alert";
import { Button } from "../../common/buttons/Button";
import { FinalForm } from "../../FinalForm";
import { createEmptyTipTapRichTextContent } from "../content";
import { convertDraftJsToTipTapRichTextContent, type DraftJsRawContent } from "../convertDraftJsToTipTapRichTextContent";
import type { TipTapRichTextEditorLink, TipTapRichTextEditorOptions } from "../options";
import { TipTapRichTextEditor } from "../TipTapRichTextEditor";
import type { TipTapRichTextEditorApi } from "../tipTapRichTextEditorApi";
import { TipTapRichTextEditorField } from "../TipTapRichTextEditorField";

type Story = StoryObj<typeof TipTapRichTextEditorField>;

const config: Meta<typeof TipTapRichTextEditorField> = {
    component: TipTapRichTextEditorField,
    title: "components/form/TipTapRichTextEditorField",
};
export default config;

interface FormValues {
    description?: JSONContent;
}

const urlLink: TipTapRichTextEditorLink<{ url: string }> = {
    createInitialData: () => ({ url: "" }),
    Form: ({ data, onChange }) => <MuiTextField label="URL" value={data.url} onChange={(event) => onChange({ url: event.target.value })} fullWidth />,
};

const options: TipTapRichTextEditorOptions = {
    textBlocks: [
        { name: "paragraph", tag: "p", label: "Paragraph" },
        { name: "heading-2", tag: "h2", label: "Heading 2" },
        { name: "heading-3", tag: "h3", label: "Heading 3" },
    ],
    link: urlLink,
    minHeight: 120,
};

function TipTapRichTextEditorForm({ required }: { required?: boolean }) {
    return (
        <Form<FormValues>
            onSubmit={() => {
                // not handled
            }}
            subscription={{ values: true, valid: true }}
            render={({ handleSubmit, values, valid }) => (
                <form onSubmit={handleSubmit}>
                    <TipTapRichTextEditorField name="description" label="Description" options={options} required={required} fullWidth />
                    <Button type="submit">Submit</Button>
                    <Alert title="FormState">
                        <pre data-testid="form-state">{JSON.stringify({ valid, values }, null, 2)}</pre>
                    </Alert>
                </form>
            )}
        />
    );
}

/**
 * The field stores TipTap JSON. Links store the data of the link form, here a URL.
 */
export const Default: Story = {
    tags: ["test"],
    render: () => <TipTapRichTextEditorForm />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const editor = canvasElement.querySelector<HTMLElement>(".tiptap");
        if (!editor) {
            throw new Error("The editor is missing");
        }

        await userEvent.click(editor);
        await userEvent.keyboard("Hello");

        await waitFor(() => expect(canvas.getByTestId("form-state")).toHaveTextContent('"text": "Hello"'));
    },
};

/**
 * An editor emptied by the user still holds a document, which the field treats as missing when it is required.
 */
export const Required: Story = {
    tags: ["test"],
    render: () => <TipTapRichTextEditorForm required />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const editor = canvasElement.querySelector<HTMLElement>(".tiptap");
        if (!editor) {
            throw new Error("The editor is missing");
        }

        await userEvent.click(editor);
        await userEvent.keyboard("A");
        await waitFor(() => expect(canvas.getByTestId("form-state")).toHaveTextContent('"valid": true'));

        await userEvent.keyboard("{Backspace}");
        await waitFor(() => expect(canvas.getByTestId("form-state")).toHaveTextContent('"valid": false'));
    },
};

const noop = () => {
    // not handled
};

const getEditors = (canvasElement: HTMLElement) => Array.from(canvasElement.querySelectorAll<HTMLElement>(".tiptap"));

const getFormValues = (canvasElement: HTMLElement) => JSON.parse(within(canvasElement).getByTestId("form-state").textContent ?? "");

/**
 * user-event doesn't implement moving the cursor with the arrow keys in an editable element.
 */
async function placeCursorAfter(editor: HTMLElement, text: string) {
    const walker = editor.ownerDocument.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
        const node = walker.currentNode as Text;
        const index = node.data.indexOf(text);
        if (index >= 0) {
            editor.focus();
            editor.ownerDocument.getSelection()?.collapse(node, index + text.length);
            // ProseMirror reads the DOM selection on the selectionchange event.
            await new Promise((resolve) => setTimeout(resolve, 50));
            return;
        }
    }
    throw new Error(`"${text}" not found in the editor`);
}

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

const draftJsOptions: TipTapRichTextEditorOptions = { link: urlLink };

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
            initialValues={{ text: convertDraftJsToTipTapRichTextContent(draftJsValue, draftJsOptions) }}
        >
            {({ values }) => (
                <>
                    <TipTapRichTextEditorField name="text" label="Text" fullWidth options={draftJsOptions} />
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
