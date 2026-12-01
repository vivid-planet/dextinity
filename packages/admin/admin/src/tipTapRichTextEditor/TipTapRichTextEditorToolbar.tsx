import { css, MenuItem, Select } from "@mui/material";
import { type Editor, useEditorState } from "@tiptap/react";
import { type ReactNode, useState } from "react";
import { defineMessages, useIntl } from "react-intl";

import { createComponentSlot } from "../helpers/createComponentSlot";
import type { ThemedComponentBaseProps } from "../helpers/ThemedComponentBaseProps";
import { hasLists } from "./buildExtensions";
import { liftOutOfList } from "./liftOutOfList";
import { LinkDialog } from "./LinkDialog";
import { canIndentListItem } from "./listLevelMax";
import type { TipTapResolvedOptions } from "./options";
import { findTextBlock, isTextBlockAllowedInListItem } from "./textBlocks";
import type { TipTapRichTextEditorClassKey, TipTapRichTextEditorIconMapping } from "./TipTapRichTextEditor";
import { TipTapRichTextEditorToolbarButton } from "./TipTapRichTextEditorToolbarButton";

const messages = defineMessages({
    undo: { id: "dextinity.tipTapRichTextEditor.undo.tooltip", defaultMessage: "Undo" },
    redo: { id: "dextinity.tipTapRichTextEditor.redo.tooltip", defaultMessage: "Redo" },
    textBlockType: { id: "dextinity.tipTapRichTextEditor.textBlockType", defaultMessage: "Text type" },
    bold: { id: "dextinity.tipTapRichTextEditor.bold.tooltip", defaultMessage: "Bold" },
    italic: { id: "dextinity.tipTapRichTextEditor.italic.tooltip", defaultMessage: "Italic" },
    underline: { id: "dextinity.tipTapRichTextEditor.underline.tooltip", defaultMessage: "Underline" },
    strike: { id: "dextinity.tipTapRichTextEditor.strike.tooltip", defaultMessage: "Strikethrough" },
    subscript: { id: "dextinity.tipTapRichTextEditor.subscript.label", defaultMessage: "Subscript" },
    superscript: { id: "dextinity.tipTapRichTextEditor.superscript.label", defaultMessage: "Superscript" },
    unorderedList: { id: "dextinity.tipTapRichTextEditor.bulletList.tooltip", defaultMessage: "Bullet list" },
    orderedList: { id: "dextinity.tipTapRichTextEditor.orderedList.tooltip", defaultMessage: "Ordered list" },
    indent: { id: "dextinity.tipTapRichTextEditor.indent.tooltip", defaultMessage: "Increase indent" },
    dedent: { id: "dextinity.tipTapRichTextEditor.dedent.tooltip", defaultMessage: "Decrease indent" },
    link: { id: "dextinity.tipTapRichTextEditor.link.tooltip", defaultMessage: "Link" },
    removeLink: { id: "dextinity.tipTapRichTextEditor.removeLink.tooltip", defaultMessage: "Remove link" },
});

type TipTapRichTextEditorToolbarSlotProps = ThemedComponentBaseProps<{
    toolbar: "div";
    toolbarGroup: "div";
    toolbarSelect: typeof Select;
}>["slotProps"];

interface TipTapRichTextEditorToolbarProps {
    editor: Editor;
    options: TipTapResolvedOptions;
    disabled: boolean;
    icons: Required<TipTapRichTextEditorIconMapping>;
    slotProps?: TipTapRichTextEditorToolbarSlotProps;
}

export function TipTapRichTextEditorToolbar({ editor, options, disabled, icons, slotProps }: TipTapRichTextEditorToolbarProps) {
    const intl = useIntl();
    const [isLinkDialogOpen, setIsLinkDialogOpen] = useState(false);
    const lists = hasLists(options);
    const showIndentButtons = lists && options.listLevelMax !== 1;

    const state = useEditorState({
        editor,
        selector: ({ editor }: { editor: Editor }) => ({
            canUndo: editor.can().undo(),
            canRedo: editor.can().redo(),
            textBlock: (
                findTextBlock({ name: editor.getAttributes("textBlock").textBlock, textBlocks: options.textBlocks }) ?? options.defaultTextBlock
            ).name,
            bold: editor.isActive("bold"),
            italic: editor.isActive("italic"),
            underline: editor.isActive("underline"),
            strike: editor.isActive("strike"),
            subscript: editor.isActive("subscript"),
            superscript: editor.isActive("superscript"),
            unorderedList: editor.isActive("bulletList"),
            orderedList: editor.isActive("orderedList"),
            canIndent: lists && canIndentListItem(editor, options.listLevelMax),
            canDedent: lists && editor.can().liftListItem("listItem"),
            link: editor.isActive("link"),
        }),
    });

    const renderButton = ({
        icon,
        label,
        selected,
        isEnabled = true,
        onClick,
    }: {
        icon: ReactNode;
        label: string;
        selected?: boolean;
        isEnabled?: boolean;
        onClick: () => void;
    }) => <TipTapRichTextEditorToolbarButton icon={icon} label={label} selected={selected} disabled={disabled || !isEnabled} onClick={onClick} />;

    const groups: Array<{ key: string; content: ReactNode }> = [];

    if (options.undoRedoButtons) {
        groups.push({
            key: "history",
            content: (
                <>
                    {renderButton({
                        icon: icons.undo,
                        label: intl.formatMessage(messages.undo),
                        isEnabled: state.canUndo,
                        onClick: () => editor.chain().focus().undo().run(),
                    })}
                    {renderButton({
                        icon: icons.redo,
                        label: intl.formatMessage(messages.redo),
                        isEnabled: state.canRedo,
                        onClick: () => editor.chain().focus().redo().run(),
                    })}
                </>
            ),
        });
    }

    if (options.textBlocks.length > 1) {
        groups.push({
            key: "textBlockType",
            content: (
                <ToolbarSelect
                    value={state.textBlock}
                    disabled={disabled}
                    inputProps={{ "aria-label": intl.formatMessage(messages.textBlockType) }}
                    onChange={(event) => {
                        const textBlock = findTextBlock({ name: event.target.value as string, textBlocks: options.textBlocks });
                        if (!textBlock) {
                            return;
                        }
                        if (!isTextBlockAllowedInListItem(textBlock)) {
                            liftOutOfList(editor);
                        }
                        // Switching the type only renames the node's text block - the tag follows from the configuration.
                        editor.chain().focus().updateAttributes("textBlock", { textBlock: textBlock.name }).run();
                    }}
                    {...slotProps?.toolbarSelect}
                >
                    {options.textBlocks.map((textBlock) => (
                        <MenuItem key={textBlock.name} value={textBlock.name}>
                            {textBlock.label}
                        </MenuItem>
                    ))}
                </ToolbarSelect>
            ),
        });
    }

    if (options.bold || options.italic || options.underline || options.strike) {
        groups.push({
            key: "marks",
            content: (
                <>
                    {options.bold &&
                        renderButton({
                            icon: icons.bold,
                            label: intl.formatMessage(messages.bold),
                            selected: state.bold,
                            onClick: () => editor.chain().focus().toggleBold().run(),
                        })}
                    {options.italic &&
                        renderButton({
                            icon: icons.italic,
                            label: intl.formatMessage(messages.italic),
                            selected: state.italic,
                            onClick: () => editor.chain().focus().toggleItalic().run(),
                        })}
                    {options.underline &&
                        renderButton({
                            icon: icons.underline,
                            label: intl.formatMessage(messages.underline),
                            selected: state.underline,
                            onClick: () => editor.chain().focus().toggleUnderline().run(),
                        })}
                    {options.strike &&
                        renderButton({
                            icon: icons.strike,
                            label: intl.formatMessage(messages.strike),
                            selected: state.strike,
                            onClick: () => editor.chain().focus().toggleStrike().run(),
                        })}
                </>
            ),
        });
    }

    if (options.sub || options.sup) {
        groups.push({
            key: "scripts",
            content: (
                <>
                    {options.sub &&
                        renderButton({
                            icon: icons.subscript,
                            label: intl.formatMessage(messages.subscript),
                            selected: state.subscript,
                            onClick: () => {
                                const chain = editor.chain().focus();
                                (options.sup ? chain.unsetSuperscript() : chain).toggleSubscript().run();
                            },
                        })}
                    {options.sup &&
                        renderButton({
                            icon: icons.superscript,
                            label: intl.formatMessage(messages.superscript),
                            selected: state.superscript,
                            onClick: () => {
                                const chain = editor.chain().focus();
                                (options.sub ? chain.unsetSubscript() : chain).toggleSuperscript().run();
                            },
                        })}
                </>
            ),
        });
    }

    if (lists) {
        groups.push({
            key: "lists",
            content: (
                <>
                    {options.unorderedList &&
                        renderButton({
                            icon: icons.unorderedList,
                            label: intl.formatMessage(messages.unorderedList),
                            selected: state.unorderedList,
                            onClick: () => editor.chain().focus().toggleBulletList().run(),
                        })}
                    {options.orderedList &&
                        renderButton({
                            icon: icons.orderedList,
                            label: intl.formatMessage(messages.orderedList),
                            selected: state.orderedList,
                            onClick: () => editor.chain().focus().toggleOrderedList().run(),
                        })}
                    {showIndentButtons &&
                        renderButton({
                            icon: icons.dedent,
                            label: intl.formatMessage(messages.dedent),
                            isEnabled: state.canDedent,
                            onClick: () => editor.chain().focus().liftListItem("listItem").run(),
                        })}
                    {showIndentButtons &&
                        renderButton({
                            icon: icons.indent,
                            label: intl.formatMessage(messages.indent),
                            isEnabled: state.canIndent,
                            onClick: () => editor.chain().focus().sinkListItem("listItem").run(),
                        })}
                </>
            ),
        });
    }

    if (options.link) {
        groups.push({
            key: "link",
            content: (
                <>
                    {renderButton({
                        icon: icons.link,
                        label: intl.formatMessage(messages.link),
                        selected: state.link,
                        onClick: () => setIsLinkDialogOpen(true),
                    })}
                    {renderButton({
                        icon: icons.removeLink,
                        label: intl.formatMessage(messages.removeLink),
                        isEnabled: state.link,
                        onClick: () => editor.chain().focus().extendMarkRange("link").unsetLinkData().run(),
                    })}
                </>
            ),
        });
    }

    if (groups.length === 0) {
        return null;
    }

    return (
        <Toolbar role="toolbar" {...slotProps?.toolbar}>
            {groups.map((group) => (
                <ToolbarGroup key={group.key} {...slotProps?.toolbarGroup}>
                    {group.content}
                </ToolbarGroup>
            ))}
            {isLinkDialogOpen && options.link && <LinkDialog editor={editor} link={options.link} onClose={() => setIsLinkDialogOpen(false)} />}
        </Toolbar>
    );
}

const Toolbar = createComponentSlot("div")<TipTapRichTextEditorClassKey>({
    componentName: "TipTapRichTextEditor",
    slotName: "toolbar",
})(
    ({ theme }) => css`
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        padding: 0 6px;
        background-color: ${theme.palette.grey[50]};
        border-bottom: 1px solid ${theme.palette.grey[100]};
    `,
);

const ToolbarGroup = createComponentSlot("div")<TipTapRichTextEditorClassKey>({
    componentName: "TipTapRichTextEditor",
    slotName: "toolbarGroup",
})(
    ({ theme }) => css`
        display: flex;
        align-items: center;
        gap: 2px;
        height: 34px;
        box-sizing: border-box;
        padding-right: 6px;
        margin-right: 5px;
        border-right: 1px solid ${theme.palette.grey[100]};

        &:last-of-type {
            margin-right: 0;
            padding-right: 0;
            border-right: none;
        }
    `,
);

const ToolbarSelect = createComponentSlot(Select)<TipTapRichTextEditorClassKey>({
    componentName: "TipTapRichTextEditor",
    slotName: "toolbarSelect",
})(
    ({ theme }) => css`
        min-width: 140px;
        height: 24px;
        min-height: 0;
        font-size: 14px;
        color: ${theme.palette.grey[600]};
        background-color: transparent;
        border: none;

        .MuiSelect-select {
            display: flex;
            align-items: center;
            box-sizing: border-box;
            height: 24px;
            min-height: 0;
            padding-top: 0;
            padding-bottom: 0;
            line-height: 24px;
        }

        .MuiSelect-icon {
            top: calc(50% - 0.5em);
        }

        .MuiOutlinedInput-notchedOutline {
            border: none;
        }
    `,
);
