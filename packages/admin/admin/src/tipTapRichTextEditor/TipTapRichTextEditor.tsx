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
import { type ComponentsOverrides, css, type FormControl, type Theme, useThemeProps } from "@mui/material";
import { type Editor, EditorContent, type JSONContent, useEditor } from "@tiptap/react";
import { deepEqual } from "fast-equals";
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FormattedMessage } from "react-intl";

import { useErrorDialog } from "../error/errordialog/useErrorDialog";
import { createComponentSlot } from "../helpers/createComponentSlot";
import type { ThemedComponentBaseProps } from "../helpers/ThemedComponentBaseProps";
import { useContentTranslationService } from "../translator/useContentTranslationService";
import { buildTipTapExtensions } from "./buildExtensions";
import { translateTipTapContent } from "./contentTranslation";
import { ContentTranslationDialog } from "./ContentTranslationDialog";
import { InlineStyleContext } from "./InlineStyleContext";
import { limitListNesting } from "./listLevelMax";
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

export interface TipTapRichTextEditorProps extends ThemedComponentBaseProps<{
    root: "div";
    content: "div";
    toolbar: "div";
    toolbarGroup: "div";
    toolbarSelect: typeof FormControl;
}> {
    value: JSONContent;
    onChange?: (value: JSONContent) => void;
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
    onFocus?: () => void;
    onBlur?: () => void;
    iconMapping?: TipTapRichTextEditorIconMapping;
}

type OwnerState = {
    readOnly: boolean;
    disabled: boolean;
    minHeight: number;
};

/**
 * Applies the limits the schema can't express to content that doesn't come in through a transaction.
 */
const normalizeContent = (content: JSONContent, listLevelMax: number | undefined) =>
    listLevelMax === undefined ? content : limitListNesting(content, listLevelMax);

export function TipTapRichTextEditor(inProps: TipTapRichTextEditorProps) {
    const { options, ...props } = useThemeProps({ props: inProps, name: "DextinityAdminTipTapRichTextEditor" });
    const resolvedOptions = useMemo(() => resolveTipTapOptions(options), [options]);
    return <ResolvedTipTapRichTextEditor resolvedOptions={resolvedOptions} {...props} />;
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

interface ResolvedTipTapRichTextEditorProps extends Omit<TipTapRichTextEditorProps, "options"> {
    resolvedOptions: TipTapResolvedOptions;
}

export const ResolvedTipTapRichTextEditor = ({
    value,
    onChange,
    resolvedOptions,
    readOnly = false,
    disabled = false,
    onFocus,
    onBlur,
    iconMapping = {},
    slotProps,
    ...restProps
}: ResolvedTipTapRichTextEditorProps) => {
    const { maxTextBlocks, listLevelMax, minHeight } = resolvedOptions;
    const ownerState: OwnerState = { readOnly, disabled, minHeight };
    const editable = !readOnly && !disabled;

    const latestCallbacks = useRef({ onChange, onFocus, onBlur });
    latestCallbacks.current = { onChange, onFocus, onBlur };

    // Content the editor holds that hasn't come back through `value` yet. Matched by identity, not by
    // value: content set from outside can be equal to one of these and still has to be applied.
    // Seeded with the content useEditor is created with, which the editor already holds at mount.
    const contentEmittedByEditor = useRef<JSONContent[]>([value]);

    const emitContent = useCallback((editorWithContent: Editor) => {
        const { onChange } = latestCallbacks.current;
        // Without onChange, the content never comes back through `value` to be removed again.
        if (!onChange) {
            return;
        }
        const content = editorWithContent.getJSON();
        contentEmittedByEditor.current.push(content);
        onChange(content);
    }, []);

    const extensions = buildTipTapExtensions(resolvedOptions);
    const textBlockContextValue = {
        textBlocks: resolvedOptions.textBlocks,
        orderedList: resolvedOptions.orderedList,
        unorderedList: resolvedOptions.unorderedList,
    };

    const editor = useEditor({
        extensions,
        content: normalizeContent(value, listLevelMax),
        editable,
        onUpdate: ({ editor }) => {
            if (maxTextBlocks !== undefined && editor.state.doc.childCount > maxTextBlocks) {
                // Remove excess text blocks (e.g. from paste)
                const { tr } = editor.state;
                const doc = editor.state.doc;
                // Find the resolved position after the maxTextBlocks-th child
                let pos = 0;
                for (let i = 0; i < maxTextBlocks; i++) {
                    pos += doc.child(i).nodeSize;
                }
                tr.delete(pos, doc.content.size);
                editor.view.dispatch(tr);
                return;
            }

            emitContent(editor);
        },
        onFocus: () => latestCallbacks.current.onFocus?.(),
        onBlur: () => latestCallbacks.current.onBlur?.(),
    });

    useEffect(() => {
        if (editor && editor.isEditable !== editable) {
            // Without emitting an update, which would change the value.
            editor.setEditable(editable, false);
        }
    }, [editor, editable]);

    // The editor was created with the content normalized, which the value doesn't hold yet. Without it, the
    // value would keep content the API rejects until the next edit.
    useEffect(() => {
        if (editor && !deepEqual(normalizeContent(value, listLevelMax), value)) {
            // Content passed at creation skips the plugins, so they couldn't correct it yet, e.g. the style of an item moved into another list.
            const { state: editorState } = editor;
            editor.view.dispatch(editorState.tr.replaceWith(0, editorState.doc.content.size, editorState.doc.content).setMeta("addToHistory", false));
            emitContent(editor);
        }
        // Only at creation: later values are normalized when they're synced into the editor below.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [editor]);

    // useEditor applies its content once, at creation, so content set from outside needs re-syncing here.
    useEffect(() => {
        if (!editor) {
            return;
        }

        // React can render a keystroke's state after later keystrokes already reached the editor, so
        // applying anything the editor emitted itself would undo those later keystrokes.
        const emittedIndex = contentEmittedByEditor.current.indexOf(value);
        if (emittedIndex >= 0) {
            contentEmittedByEditor.current.splice(0, emittedIndex + 1);
            return;
        }

        contentEmittedByEditor.current.length = 0;

        if (deepEqual(value, editor.getJSON())) {
            return;
        }

        // setContent replaces the whole document, which moves the caret to the end.
        const { from, to } = editor.state.selection;
        const normalizedContent = normalizeContent(value, listLevelMax);
        editor.commands.setContent(normalizedContent, { emitUpdate: false });
        editor.commands.setTextSelection({ from, to });
        if (!deepEqual(normalizedContent, value)) {
            emitContent(editor);
        }
    }, [editor, value, listLevelMax, emitContent]);

    const translationContext = useContentTranslationService();
    const canTranslate = translationContext.enabled && resolvedOptions.contentTranslation;
    const [translationDialogState, setTranslationDialogState] = useState<{ original: JSONContent; translated: JSONContent } | null>(null);
    const errorDialog = useErrorDialog();

    if (!editor) {
        return null;
    }

    async function handleTranslateClick() {
        try {
            const original = editor.getJSON();
            const translated = await translateTipTapContent(original, translationContext.translate, { resolvedOptions, extensions });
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
};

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

declare module "@mui/material/styles" {
    interface ComponentsPropsList {
        DextinityAdminTipTapRichTextEditor: TipTapRichTextEditorProps;
    }

    interface ComponentNameToClassKey {
        DextinityAdminTipTapRichTextEditor: TipTapRichTextEditorClassKey;
    }

    interface Components {
        DextinityAdminTipTapRichTextEditor?: {
            defaultProps?: Partial<ComponentsPropsList["DextinityAdminTipTapRichTextEditor"]>;
            styleOverrides?: ComponentsOverrides<Theme>["DextinityAdminTipTapRichTextEditor"];
        };
    }
}
