import { css } from "@mui/material";
import { type Editor, EditorContent } from "@tiptap/react";
import type { ReactNode } from "react";

import { createComponentSlot } from "../helpers/createComponentSlot";
import type { ThemedComponentBaseProps } from "../helpers/ThemedComponentBaseProps";
import type { TipTapRichTextEditorClassKey } from "./TipTapRichTextEditor";

export interface TipTapRichTextEditorFrameProps extends ThemedComponentBaseProps<{ root: "div"; content: "div" }> {
    editor: Editor;
    /**
     * Shown above the content, usually a `TipTapRichTextEditorToolbar`. Hidden when `readOnly` is set.
     */
    toolbar?: ReactNode;
    /**
     * Shows the content without the toolbar and the frame. Doesn't change whether the editor is editable.
     */
    readOnly?: boolean;
    /**
     * Shows the frame as disabled. Doesn't change whether the editor is editable.
     */
    disabled?: boolean;
    /**
     * Minimum height (in px) of the content area. Defaults to `200`.
     */
    minHeight?: number;
}

type OwnerState = {
    readOnly: boolean;
    disabled: boolean;
    minHeight: number;
};

/**
 * The frame of `TipTapRichTextEditor` around the content of a TipTap editor, to show an editor of your own the
 * same way. Styled through the `root` and `content` slots of `TipTapRichTextEditor`.
 */
export function TipTapRichTextEditorFrame({
    editor,
    toolbar,
    readOnly = false,
    disabled = false,
    minHeight = 200,
    slotProps,
    ...restProps
}: TipTapRichTextEditorFrameProps) {
    const ownerState: OwnerState = { readOnly, disabled, minHeight };

    return (
        <Root ownerState={ownerState} {...slotProps?.root} {...restProps}>
            {!readOnly && toolbar}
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
