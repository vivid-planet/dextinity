import type { EditorState } from "draft-js";

/**
 * @deprecated The `@dextinity/admin-rte` package is deprecated. Use `TipTapRichTextEditor` from `@dextinity/admin` instead.
 */
export default function selectionIsInOneBlock(editorState: EditorState): boolean {
    const selection = editorState.getSelection();
    const startKey = selection.getStartKey();
    const endKey = selection.getEndKey();

    return startKey === endKey;
}
