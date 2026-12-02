import {
    RteBold,
    RteClearLink,
    RteIndentDecrease,
    RteIndentIncrease,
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
import { type ComponentsOverrides, css, type Select, type Theme, useThemeProps } from "@mui/material";
import type { JSONContent } from "@tiptap/core";
import { EditorContent } from "@tiptap/react";
import { type ReactNode, type Ref, useImperativeHandle, useMemo } from "react";

import { createComponentSlot } from "../helpers/createComponentSlot";
import type { ThemedComponentBaseProps } from "../helpers/ThemedComponentBaseProps";
import { resolveTipTapOptions, type TipTapRichTextEditorOptions } from "./options";
import { TipTapRichTextEditorToolbar } from "./TipTapRichTextEditorToolbar";
import { createTipTapRichTextEditorApi, type TipTapRichTextEditorApi, useTipTapRichTextEditor } from "./useTipTapRichTextEditor";

export type TipTapRichTextEditorClassKey = "root" | "readOnly" | "disabled" | "content" | "toolbar" | "toolbarGroup" | "toolbarSelect";

export interface TipTapRichTextEditorIconMapping {
    undo?: ReactNode;
    redo?: ReactNode;
    bold?: ReactNode;
    italic?: ReactNode;
    underline?: ReactNode;
    strike?: ReactNode;
    superscript?: ReactNode;
    subscript?: ReactNode;
    orderedList?: ReactNode;
    unorderedList?: ReactNode;
    indent?: ReactNode;
    dedent?: ReactNode;
    link?: ReactNode;
    removeLink?: ReactNode;
}

export interface TipTapRichTextEditorProps extends ThemedComponentBaseProps<{
    root: "div";
    content: "div";
    toolbar: "div";
    toolbarGroup: "div";
    toolbarSelect: typeof Select;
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
    /**
     * Receives the API to insert content at the cursor from outside the editor.
     */
    apiRef?: Ref<TipTapRichTextEditorApi | null>;
    /**
     * Receives the API too, e.g. to insert content into the last focused of several editors.
     */
    onFocus?: (api: TipTapRichTextEditorApi) => void;
    onBlur?: () => void;
    iconMapping?: TipTapRichTextEditorIconMapping;
}

type OwnerState = {
    readOnly: boolean;
    disabled: boolean;
    minHeight: number;
};

export function TipTapRichTextEditor(inProps: TipTapRichTextEditorProps) {
    const {
        value,
        onChange,
        options,
        readOnly = false,
        disabled = false,
        apiRef,
        onFocus,
        onBlur,
        iconMapping = {},
        slotProps,
        ...restProps
    } = useThemeProps({ props: inProps, name: "DextinityAdminTipTapRichTextEditor" });
    const {
        undo: undoIcon = <RteUndo />,
        redo: redoIcon = <RteRedo />,
        bold: boldIcon = <RteBold />,
        italic: italicIcon = <RteItalic />,
        underline: underlineIcon = <RteUnderlined />,
        strike: strikeIcon = <RteStrikethrough />,
        superscript: superscriptIcon = <RteSup />,
        subscript: subscriptIcon = <RteSub />,
        orderedList: orderedListIcon = <RteOl />,
        unorderedList: unorderedListIcon = <RteUl />,
        indent: indentIcon = <RteIndentIncrease />,
        dedent: dedentIcon = <RteIndentDecrease />,
        link: linkIcon = <RteLink />,
        removeLink: removeLinkIcon = <RteClearLink />,
    } = iconMapping;

    const resolvedOptions = useMemo(() => resolveTipTapOptions(options), [options]);
    const editor = useTipTapRichTextEditor({
        value,
        onChange,
        resolvedOptions,
        editable: !readOnly && !disabled,
        onFocus: onFocus ? (focusedEditor) => onFocus(createTipTapRichTextEditorApi(focusedEditor)) : undefined,
        onBlur,
    });

    useImperativeHandle<TipTapRichTextEditorApi | null, TipTapRichTextEditorApi | null>(
        apiRef,
        () => (editor ? createTipTapRichTextEditorApi(editor) : null),
        [editor],
    );

    const ownerState: OwnerState = { readOnly, disabled, minHeight: resolvedOptions.minHeight };

    return (
        <Root ownerState={ownerState} {...slotProps?.root} {...restProps}>
            {editor && !readOnly && (
                <TipTapRichTextEditorToolbar
                    editor={editor}
                    options={resolvedOptions}
                    disabled={disabled}
                    icons={{
                        undo: undoIcon,
                        redo: redoIcon,
                        bold: boldIcon,
                        italic: italicIcon,
                        underline: underlineIcon,
                        strike: strikeIcon,
                        superscript: superscriptIcon,
                        subscript: subscriptIcon,
                        orderedList: orderedListIcon,
                        unorderedList: unorderedListIcon,
                        indent: indentIcon,
                        dedent: dedentIcon,
                        link: linkIcon,
                        removeLink: removeLinkIcon,
                    }}
                    slotProps={slotProps}
                />
            )}
            <Content ownerState={ownerState} {...slotProps?.content}>
                <EditorContent editor={editor} />
            </Content>
        </Root>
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
                border-radius: 2px;
                background-color: ${theme.palette.background.paper};
                overflow: hidden;

                &:focus-within {
                    border-color: ${theme.palette.primary.main};
                }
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

const Content = createComponentSlot("div")<TipTapRichTextEditorClassKey, OwnerState>({
    componentName: "TipTapRichTextEditor",
    slotName: "content",
})(({ theme, ownerState }) =>
    ownerState.readOnly
        ? css`
              .tiptap > :first-child,
              .tiptap > :first-child > :first-child {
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
                  padding: ${theme.spacing(2)};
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
