import type { Extensions } from "@tiptap/core";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import StarterKit from "@tiptap/starter-kit";

import { Link } from "./extensions/Link";
import { createTextBlock } from "./extensions/TextBlock";
import { TextBlockListItem } from "./extensions/TextBlockListItem";
import { createListLevelMaxExtension } from "./listLevelMax";
import type { TipTapResolvedOptions } from "./options";

export const hasLists = (resolvedOptions: TipTapResolvedOptions) => resolvedOptions.orderedList || resolvedOptions.unorderedList;

export function buildTipTapExtensions(resolvedOptions: TipTapResolvedOptions): Extensions {
    const lists = hasLists(resolvedOptions);
    const { listLevelMax } = resolvedOptions;

    return [
        StarterKit.configure({
            bold: resolvedOptions.bold ? {} : false,
            italic: resolvedOptions.italic ? {} : false,
            underline: resolvedOptions.underline ? {} : false,
            strike: resolvedOptions.strike ? {} : false,
            // Every paragraph and heading is one textBlock node, added below.
            heading: false,
            paragraph: false,
            orderedList: resolvedOptions.orderedList ? {} : false,
            bulletList: resolvedOptions.unorderedList ? {} : false,
            // TextBlockListItem replaces it, holding text blocks instead of paragraphs.
            listItem: false,
            listKeymap: lists ? undefined : false,
            blockquote: false,
            code: false,
            codeBlock: false,
            horizontalRule: false,
            link: false,
            // Enter at the end of a text block creates the next one, and Enter in an empty last list
            // item leaves the list, so no trailing empty text block is needed.
            trailingNode: false,
        }),
        createTextBlock(resolvedOptions),
        ...(lists ? [TextBlockListItem] : []),
        ...(resolvedOptions.sup ? [Superscript] : []),
        ...(resolvedOptions.sub ? [Subscript] : []),
        ...(resolvedOptions.link ? [Link] : []),
        ...(lists && listLevelMax !== undefined ? [createListLevelMaxExtension(listLevelMax)] : []),
    ];
}
