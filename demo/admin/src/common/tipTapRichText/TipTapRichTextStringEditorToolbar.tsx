import {
    TipTapRichTextEditorToolbar,
    TipTapRichTextEditorToolbarButton,
    TipTapRichTextEditorToolbarGroup,
    TipTapRichTextEditorToolbarSelect,
} from "@dextinity/admin";
import {
    RteBold,
    RteClearLink,
    RteItalic,
    RteLink,
    RteOl,
    RteRedo,
    RteStrikethrough,
    RteSub,
    RteSup,
    RteUl,
    RteUnderlined,
    RteUndo,
} from "@dextinity/admin-icons";

type Level = 1 | 2 | 3 | 4 | 5 | 6;
import { type Editor, useEditorState } from "@tiptap/react";
import { useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";

import { UrlLinkDialog } from "./UrlLinkDialog";

const hasExtension = (editor: Editor, name: string) => editor.extensionManager.extensions.some((extension) => extension.name === name);

function getHeadingLevels(editor: Editor): Level[] {
    const heading = editor.extensionManager.extensions.find((extension) => extension.name === "heading");
    return heading ? (heading.options as { levels: Level[] }).levels : [];
}

interface TipTapRichTextStringEditorToolbarProps {
    editor: Editor;
    disabled?: boolean;
}

/**
 * Shows a button for every feature the editor's extensions enable, so the toolbar can't offer what the
 * stored format doesn't support.
 */
export function TipTapRichTextStringEditorToolbar({ editor, disabled }: TipTapRichTextStringEditorToolbarProps) {
    const intl = useIntl();
    const [isLinkDialogOpen, setIsLinkDialogOpen] = useState(false);
    const headingLevels = getHeadingLevels(editor);
    const has = (name: string) => hasExtension(editor, name);

    const state = useEditorState({
        editor,
        selector: ({ editor: e }: { editor: Editor }) => ({
            textType: headingLevels.find((level) => e.isActive("heading", { level }))?.toString() ?? "paragraph",
            canUndo: has("undoRedo") && e.can().undo(),
            canRedo: has("undoRedo") && e.can().redo(),
            isBold: e.isActive("bold"),
            isItalic: e.isActive("italic"),
            isUnderline: e.isActive("underline"),
            isStrike: e.isActive("strike"),
            isSubscript: e.isActive("subscript"),
            isSuperscript: e.isActive("superscript"),
            isBulletList: e.isActive("bulletList"),
            isOrderedList: e.isActive("orderedList"),
            isLink: e.isActive("link"),
            isSelectionEmpty: e.state.selection.empty,
        }),
    });

    return (
        <TipTapRichTextEditorToolbar disabled={disabled}>
            {has("undoRedo") && (
                <TipTapRichTextEditorToolbarGroup>
                    <TipTapRichTextEditorToolbarButton
                        icon={<RteUndo />}
                        tooltip={<FormattedMessage id="tipTapRichText.undo" defaultMessage="Undo" />}
                        disabled={!state.canUndo}
                        onClick={() => editor.chain().focus().undo().run()}
                    />
                    <TipTapRichTextEditorToolbarButton
                        icon={<RteRedo />}
                        tooltip={<FormattedMessage id="tipTapRichText.redo" defaultMessage="Redo" />}
                        disabled={!state.canRedo}
                        onClick={() => editor.chain().focus().redo().run()}
                    />
                </TipTapRichTextEditorToolbarGroup>
            )}
            {headingLevels.length > 0 && (
                <TipTapRichTextEditorToolbarGroup>
                    <TipTapRichTextEditorToolbarSelect
                        value={state.textType}
                        options={[
                            { value: "paragraph", label: <FormattedMessage id="tipTapRichText.paragraph" defaultMessage="Paragraph" /> },
                            ...headingLevels.map((level) => ({
                                value: level.toString(),
                                label: <FormattedMessage id="tipTapRichText.heading" defaultMessage="Heading {level}" values={{ level }} />,
                            })),
                        ]}
                        onChange={(value) =>
                            value === "paragraph"
                                ? editor.chain().focus().setParagraph().run()
                                : editor
                                      .chain()
                                      .focus()
                                      .setHeading({ level: Number(value) as Level })
                                      .run()
                        }
                        ariaLabel={intl.formatMessage({ id: "tipTapRichText.textType", defaultMessage: "Text type" })}
                    />
                </TipTapRichTextEditorToolbarGroup>
            )}
            <TipTapRichTextEditorToolbarGroup>
                {has("bold") && (
                    <TipTapRichTextEditorToolbarButton
                        icon={<RteBold />}
                        tooltip={<FormattedMessage id="tipTapRichText.bold" defaultMessage="Bold" />}
                        selected={state.isBold}
                        onClick={() => editor.chain().focus().toggleBold().run()}
                    />
                )}
                {has("italic") && (
                    <TipTapRichTextEditorToolbarButton
                        icon={<RteItalic />}
                        tooltip={<FormattedMessage id="tipTapRichText.italic" defaultMessage="Italic" />}
                        selected={state.isItalic}
                        onClick={() => editor.chain().focus().toggleItalic().run()}
                    />
                )}
                {has("underline") && (
                    <TipTapRichTextEditorToolbarButton
                        icon={<RteUnderlined />}
                        tooltip={<FormattedMessage id="tipTapRichText.underline" defaultMessage="Underline" />}
                        selected={state.isUnderline}
                        onClick={() => editor.chain().focus().toggleUnderline().run()}
                    />
                )}
                {has("strike") && (
                    <TipTapRichTextEditorToolbarButton
                        icon={<RteStrikethrough />}
                        tooltip={<FormattedMessage id="tipTapRichText.strike" defaultMessage="Strikethrough" />}
                        selected={state.isStrike}
                        onClick={() => editor.chain().focus().toggleStrike().run()}
                    />
                )}
                {has("superscript") && (
                    <TipTapRichTextEditorToolbarButton
                        icon={<RteSup />}
                        tooltip={<FormattedMessage id="tipTapRichText.superscript" defaultMessage="Superscript" />}
                        selected={state.isSuperscript}
                        onClick={() => editor.chain().focus().toggleSuperscript().run()}
                    />
                )}
                {has("subscript") && (
                    <TipTapRichTextEditorToolbarButton
                        icon={<RteSub />}
                        tooltip={<FormattedMessage id="tipTapRichText.subscript" defaultMessage="Subscript" />}
                        selected={state.isSubscript}
                        onClick={() => editor.chain().focus().toggleSubscript().run()}
                    />
                )}
            </TipTapRichTextEditorToolbarGroup>
            {(has("bulletList") || has("orderedList")) && (
                <TipTapRichTextEditorToolbarGroup>
                    {has("orderedList") && (
                        <TipTapRichTextEditorToolbarButton
                            icon={<RteOl />}
                            tooltip={<FormattedMessage id="tipTapRichText.orderedList" defaultMessage="Ordered list" />}
                            selected={state.isOrderedList}
                            onClick={() => editor.chain().focus().toggleOrderedList().run()}
                        />
                    )}
                    {has("bulletList") && (
                        <TipTapRichTextEditorToolbarButton
                            icon={<RteUl />}
                            tooltip={<FormattedMessage id="tipTapRichText.bulletList" defaultMessage="Bullet list" />}
                            selected={state.isBulletList}
                            onClick={() => editor.chain().focus().toggleBulletList().run()}
                        />
                    )}
                </TipTapRichTextEditorToolbarGroup>
            )}
            {has("link") && (
                <TipTapRichTextEditorToolbarGroup>
                    <TipTapRichTextEditorToolbarButton
                        icon={<RteLink />}
                        tooltip={<FormattedMessage id="tipTapRichText.link" defaultMessage="Link" />}
                        selected={state.isLink}
                        disabled={state.isSelectionEmpty && !state.isLink}
                        onClick={() => setIsLinkDialogOpen(true)}
                    />
                    <TipTapRichTextEditorToolbarButton
                        icon={<RteClearLink />}
                        tooltip={<FormattedMessage id="tipTapRichText.removeLink" defaultMessage="Remove link" />}
                        disabled={!state.isLink}
                        onClick={() => editor.chain().focus().extendMarkRange("link").unsetLink().run()}
                    />
                </TipTapRichTextEditorToolbarGroup>
            )}
            {isLinkDialogOpen && <UrlLinkDialog editor={editor} onClose={() => setIsLinkDialogOpen(false)} />}
        </TipTapRichTextEditorToolbar>
    );
}
