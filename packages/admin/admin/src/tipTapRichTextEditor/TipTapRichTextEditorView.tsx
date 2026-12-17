import {
    MoreHorizontal,
    RteAlignCenter,
    RteAlignJustify,
    RteAlignLeft,
    RteAlignRight,
    RteBold,
    RteClearLink,
    RteIndentDecrease,
    RteIndentIncrease,
    RteItalic,
    RteLink,
    RteNonBreakingSpace,
    RteOl,
    RteRedo,
    RteSoftHyphen,
    RteStrikethrough,
    RteSub,
    RteSup,
    RteTextPlaceholder,
    RteUl,
    RteUnderlined,
    RteUndo,
    Translate,
} from "@dextinity/admin-icons";
import { css, type FormControl, useThemeProps } from "@mui/material";
import { type Editor, EditorContent, type JSONContent } from "@tiptap/react";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { FormattedMessage } from "react-intl";

import { useErrorDialog } from "../error/errordialog/useErrorDialog";
import { createComponentSlot } from "../helpers/createComponentSlot";
import type { ThemedComponentBaseProps } from "../helpers/ThemedComponentBaseProps";
import { useContentTranslationService } from "../translator/useContentTranslationService";
import { translateTipTapContent } from "./contentTranslation";
import { ContentTranslationDialog } from "./ContentTranslationDialog";
import { InlineStyleContext } from "./InlineStyleContext";
import { resolveTipTapOptions, type TipTapResolvedOptions, type TipTapRichTextEditorOptions } from "./options";
import { TextBlockContext } from "./TextBlockContext";
import { TipTapRichTextEditorToolbar } from "./TipTapRichTextEditorToolbar";

export type TipTapRichTextEditorClassKey = "root" | "readOnly" | "disabled" | "content" | "toolbar" | "toolbarGroup" | "toolbarSelect";

export interface TipTapRichTextEditorIconMapping {
    undo?: ReactNode;
    redo?: ReactNode;
    translate?: ReactNode;
    bold?: ReactNode;
    italic?: ReactNode;
    underline?: ReactNode;
    strike?: ReactNode;
    superscript?: ReactNode;
    subscript?: ReactNode;
    moreOptions?: ReactNode;
    alignLeft?: ReactNode;
    alignCenter?: ReactNode;
    alignRight?: ReactNode;
    alignJustify?: ReactNode;
    orderedList?: ReactNode;
    unorderedList?: ReactNode;
    indent?: ReactNode;
    dedent?: ReactNode;
    link?: ReactNode;
    removeLink?: ReactNode;
    placeholder?: ReactNode;
    nonBreakingSpace?: ReactNode;
    softHyphen?: ReactNode;
}

export interface TipTapRichTextEditorViewProps extends ThemedComponentBaseProps<{
    root: "div";
    content: "div";
    toolbar: "div";
    toolbarGroup: "div";
    toolbarSelect: typeof FormControl;
}> {
    /**
     * An editor created with the extensions `getTipTapRichTextExtensions` returns for the same `options`,
     * since the toolbar's commands rely on the nodes and marks they add.
     */
    editor: Editor;
    /**
     * Define the options outside of the component, so they keep their identity between renders.
     */
    options?: TipTapRichTextEditorOptions;
    /**
     * Shows the content without the toolbar and the field's frame.
     */
    readOnly?: boolean;
    /**
     * Shows the field with a disabled toolbar and prevents editing.
     */
    disabled?: boolean;
    iconMapping?: TipTapRichTextEditorIconMapping;
}

type OwnerState = {
    readOnly: boolean;
    disabled: boolean;
    minHeight: number;
};

/**
 * The UI of `TipTapRichTextEditor` - its frame, toolbar and dialogs - for an editor created outside of it,
 * e.g. with TipTap's `useEditor` and further extensions to store the content in another format.
 *
 * The theme customizes it as `DextinityAdminTipTapRichTextEditor`, the same as `TipTapRichTextEditor`.
 *
 * Unlike `TipTapRichTextEditor`, it doesn't remove text blocks beyond `maxTextBlocks` from pasted content,
 * and doesn't limit the list nesting of content set from outside to `listLevelMax`.
 */
export function TipTapRichTextEditorView(inProps: TipTapRichTextEditorViewProps) {
    const { options, editor, readOnly, disabled, iconMapping, slotProps, sx, className } = useThemeProps({
        props: inProps,
        name: "DextinityAdminTipTapRichTextEditor",
    });
    const resolvedOptions = useMemo(() => resolveTipTapOptions(options), [options]);

    return (
        <ResolvedTipTapRichTextEditorView
            editor={editor}
            resolvedOptions={resolvedOptions}
            readOnly={readOnly}
            disabled={disabled}
            iconMapping={iconMapping}
            slotProps={slotProps}
            sx={sx}
            className={className}
        />
    );
}

const resolveIcons = ({
    undo = <RteUndo />,
    redo = <RteRedo />,
    translate = <Translate />,
    bold = <RteBold />,
    italic = <RteItalic />,
    underline = <RteUnderlined />,
    strike = <RteStrikethrough />,
    superscript = <RteSup />,
    subscript = <RteSub />,
    moreOptions = <MoreHorizontal />,
    alignLeft = <RteAlignLeft />,
    alignCenter = <RteAlignCenter />,
    alignRight = <RteAlignRight />,
    alignJustify = <RteAlignJustify />,
    orderedList = <RteOl />,
    unorderedList = <RteUl />,
    indent = <RteIndentIncrease />,
    dedent = <RteIndentDecrease />,
    link = <RteLink />,
    removeLink = <RteClearLink />,
    placeholder = <RteTextPlaceholder />,
    nonBreakingSpace = <RteNonBreakingSpace />,
    softHyphen = <RteSoftHyphen />,
}: TipTapRichTextEditorIconMapping): Required<TipTapRichTextEditorIconMapping> => ({
    undo,
    redo,
    translate,
    bold,
    italic,
    underline,
    strike,
    superscript,
    subscript,
    moreOptions,
    alignLeft,
    alignCenter,
    alignRight,
    alignJustify,
    orderedList,
    unorderedList,
    indent,
    dedent,
    link,
    removeLink,
    placeholder,
    nonBreakingSpace,
    softHyphen,
});

interface ResolvedTipTapRichTextEditorViewProps extends Omit<TipTapRichTextEditorViewProps, "options"> {
    resolvedOptions: TipTapResolvedOptions;
}

export function ResolvedTipTapRichTextEditorView({
    editor,
    resolvedOptions,
    readOnly = false,
    disabled = false,
    iconMapping = {},
    slotProps,
    ...restProps
}: ResolvedTipTapRichTextEditorViewProps) {
    const ownerState: OwnerState = { readOnly, disabled, minHeight: resolvedOptions.minHeight };
    const editable = !readOnly && !disabled;

    useEffect(() => {
        if (editor.isEditable !== editable) {
            // Without emitting an update, which would change the value.
            editor.setEditable(editable, false);
        }
    }, [editor, editable]);

    const textBlockContextValue = {
        textBlocks: resolvedOptions.textBlocks,
        orderedList: resolvedOptions.orderedList,
        unorderedList: resolvedOptions.unorderedList,
    };

    const translationContext = useContentTranslationService();
    const canTranslate = translationContext.enabled && resolvedOptions.contentTranslation;
    const [translationDialogState, setTranslationDialogState] = useState<{ original: JSONContent; translated: JSONContent } | null>(null);
    const errorDialog = useErrorDialog();

    async function handleTranslateClick() {
        try {
            const original = editor.getJSON();
            const translated = await translateTipTapContent(original, translationContext.translate, {
                resolvedOptions,
                extensions: editor.extensionManager.extensions,
            });
            if (translationContext.showApplyTranslationDialog) {
                setTranslationDialogState({ original, translated });
            } else {
                editor.commands.setContent(translated);
            }
        } catch (error) {
            errorDialog?.showError({
                title: <FormattedMessage id="dextinity.translator.error.title" defaultMessage="Translation failed" />,
                userMessage: (
                    <FormattedMessage
                        id="dextinity.translator.error.message"
                        defaultMessage="An error occurred while translating the content. Please try again."
                    />
                ),
                error: error instanceof Error ? error.message : "Translation failed",
            });
        }
    }

    return (
        <TextBlockContext.Provider value={textBlockContextValue}>
            <InlineStyleContext.Provider value={resolvedOptions.inlineStyles}>
                <Root ownerState={ownerState} {...slotProps?.root} {...restProps}>
                    {!readOnly && (
                        <TipTapRichTextEditorToolbar
                            editor={editor}
                            resolvedOptions={resolvedOptions}
                            canTranslate={canTranslate}
                            onTranslateClick={handleTranslateClick}
                            disabled={disabled}
                            icons={resolveIcons(iconMapping)}
                            slotProps={slotProps}
                        />
                    )}
                    <Content ownerState={ownerState} {...slotProps?.content}>
                        <EditorContent editor={editor} />
                    </Content>
                </Root>
                {translationDialogState && (
                    <ContentTranslationDialog
                        open
                        onClose={() => setTranslationDialogState(null)}
                        originalContent={translationDialogState.original}
                        translatedContent={translationDialogState.translated}
                        onApplyTranslation={(content) => {
                            editor.commands.setContent(content);
                            setTranslationDialogState(null);
                        }}
                        resolvedOptions={resolvedOptions}
                        iconMapping={iconMapping}
                    />
                )}
            </InlineStyleContext.Provider>
        </TextBlockContext.Provider>
    );
}

const Root = createComponentSlot("div")<TipTapRichTextEditorClassKey, OwnerState>({
    componentName: "TipTapRichTextEditor",
    slotName: "root",
    classesResolver(ownerState) {
        return [ownerState.readOnly && "readOnly", ownerState.disabled && "disabled"];
    },
})(
    ({ theme, ownerState }) => css`
        ${
            !ownerState.readOnly &&
            css`
                border: 1px solid ${theme.palette.grey[100]};
                border-top-width: 0;
                background-color: white;
                border-radius: 2px;
            `
        }

        ${
            ownerState.disabled &&
            css`
                color: ${theme.palette.text.disabled};
                background-color: ${theme.palette.grey[50]};
            `
        }
    `,
);

// The admin isn't rendered on the server, so the selectors Emotion warns about for server-side rendering are safe.
const Content = createComponentSlot("div")<TipTapRichTextEditorClassKey, OwnerState>({
    componentName: "TipTapRichTextEditor",
    slotName: "content",
})(({ ownerState }) =>
    ownerState.readOnly
        ? css`
              .tiptap > :first-child /* emotion-disable-server-rendering-unsafe-selector-warning-please-do-not-use-this-the-warning-exists-for-a-reason */,
              .tiptap > :first-child > :first-child /* emotion-disable-server-rendering-unsafe-selector-warning-please-do-not-use-this-the-warning-exists-for-a-reason */ {
                  margin-top: 0;
              }

              .tiptap > :last-child,
              .tiptap > :last-child > :last-child {
                  margin-bottom: 0;
              }
          `
        : css`
              .tiptap {
                  min-height: ${ownerState.minHeight}px;
                  padding: 20px;
                  outline: none;
              }
          `,
);
