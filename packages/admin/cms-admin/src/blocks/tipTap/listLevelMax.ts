import { type Editor, Extension, type JSONContent } from "@tiptap/core";
import type { Node as ProseMirrorNode, ResolvedPos } from "@tiptap/pm/model";
import { Plugin, PluginKey, TextSelection } from "@tiptap/pm/state";

const isListNode = (node: JSONContent) => node.type === "bulletList" || node.type === "orderedList";

function getListDepth($pos: ResolvedPos): number {
    let listDepth = 0;
    for (let depth = 1; depth <= $pos.depth; depth++) {
        const nodeType = $pos.node(depth).type.name;
        if (nodeType === "bulletList" || nodeType === "orderedList") {
            listDepth++;
        }
    }
    return listDepth;
}

function getMaxListDepth(content: JSONContent, depth = 0): number {
    const ownDepth = isListNode(content) ? depth + 1 : depth;
    return (content.content ?? []).reduce((maxDepth, child) => Math.max(maxDepth, getMaxListDepth(child, ownDepth)), ownDepth);
}

/**
 * The items of a list at the given depth. Items of lists nested deeper than allowed are moved up
 * to follow their parent item, so their text is kept. Content of the parent item that follows such
 * a list continues in an item of its own, so the text keeps its order.
 */
function limitListItems(list: JSONContent, depth: number, listLevelMax: number): JSONContent[] {
    return (list.content ?? []).flatMap((item) => {
        const leadingType = item.content?.[0]?.type;
        const items: JSONContent[] = [];
        let ownContent: JSONContent[] = [];
        for (const child of item.content ?? []) {
            if (!isListNode(child)) {
                const lastItem = items[items.length - 1];
                if (ownContent.length === 0 && lastItem && child.type !== leadingType) {
                    // An item has to start with the leading text block, so other content continues the moved-up item before it.
                    items[items.length - 1] = { ...lastItem, content: [...(lastItem.content ?? []), child] };
                } else {
                    ownContent.push(child);
                }
            } else if (depth < listLevelMax) {
                ownContent.push({ ...child, content: limitListItems(child, depth + 1, listLevelMax) });
            } else {
                if (ownContent.length > 0) {
                    items.push({ ...item, content: ownContent });
                    ownContent = [];
                }
                items.push(...limitListItems(child, depth, listLevelMax));
            }
        }
        if (ownContent.length > 0 || items.length === 0) {
            items.push({ ...item, content: ownContent });
        }
        return items;
    });
}

export function limitListNesting(content: JSONContent, listLevelMax: number): JSONContent {
    if (isListNode(content)) {
        return { ...content, content: limitListItems(content, 1, listLevelMax) };
    }
    if (!content.content) {
        return content;
    }
    return { ...content, content: content.content.map((child) => limitListNesting(child, listLevelMax)) };
}

export const canIndentListItem = (editor: Editor, listLevelMax?: number) =>
    editor.can().sinkListItem("listItem") && (listLevelMax === undefined || getListDepth(editor.state.selection.$from) < listLevelMax);

interface TextBlockPosition {
    textBlockIndex: number;
    offset: number;
}

function getTextBlockPosition(doc: ProseMirrorNode, pos: number): TextBlockPosition | undefined {
    const $pos = doc.resolve(pos);
    if (!$pos.parent.isTextblock) {
        return undefined;
    }
    let textBlockIndex = 0;
    let foundIndex: number | undefined;
    doc.descendants((node, nodePos) => {
        if (foundIndex !== undefined) {
            return false;
        }
        if (!node.isTextblock) {
            return true;
        }
        if (nodePos + 1 === $pos.start()) {
            foundIndex = textBlockIndex;
        }
        textBlockIndex++;
        return false;
    });
    return foundIndex === undefined ? undefined : { textBlockIndex: foundIndex, offset: $pos.parentOffset };
}

function resolveTextBlockPosition(doc: ProseMirrorNode, { textBlockIndex, offset }: TextBlockPosition): number | undefined {
    let currentIndex = 0;
    let resolvedPos: number | undefined;
    doc.descendants((node, nodePos) => {
        if (resolvedPos !== undefined) {
            return false;
        }
        if (!node.isTextblock) {
            return true;
        }
        if (currentIndex === textBlockIndex) {
            resolvedPos = nodePos + 1 + Math.min(offset, node.content.size);
        }
        currentIndex++;
        return false;
    });
    return resolvedPos;
}

export const createListLevelMaxExtension = (listLevelMax: number) =>
    Extension.create({
        name: "listLevelMax",
        // Runs before the list item's own Tab shortcut, which would indent the item.
        priority: 1000,

        addKeyboardShortcuts() {
            return {
                Tab: ({ editor }) => getListDepth(editor.state.selection.$from) >= listLevelMax,
            };
        },

        addProseMirrorPlugins() {
            return [
                new Plugin({
                    key: new PluginKey("listLevelMax"),
                    // Pasted content, an input rule or indenting an item with sub-items can nest lists deeper than the toolbar and Tab allow.
                    appendTransaction: (transactions, _oldState, newState) => {
                        if (!transactions.some((transaction) => transaction.docChanged)) {
                            return null;
                        }
                        const json = newState.doc.toJSON() as JSONContent;
                        if (getMaxListDepth(json) <= listLevelMax) {
                            return null;
                        }
                        const limitedDoc = newState.schema.nodeFromJSON(limitListNesting(json, listLevelMax));
                        const anchor = getTextBlockPosition(newState.doc, newState.selection.anchor);
                        const head = getTextBlockPosition(newState.doc, newState.selection.head);
                        const transaction = newState.tr.replaceWith(0, newState.doc.content.size, limitedDoc.content);
                        // Replacing the whole document moves the cursor out of it. Moving lists up keeps the order of the text blocks, so the cursor goes back to the same one.
                        if (newState.selection instanceof TextSelection && anchor && head) {
                            const limitedAnchor = resolveTextBlockPosition(transaction.doc, anchor);
                            const limitedHead = resolveTextBlockPosition(transaction.doc, head);
                            if (limitedAnchor !== undefined && limitedHead !== undefined) {
                                transaction.setSelection(TextSelection.create(transaction.doc, limitedAnchor, limitedHead));
                            }
                        }
                        return transaction;
                    },
                }),
            ];
        },
    });
