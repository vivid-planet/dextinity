import type { ComponentType, Dispatch, SetStateAction } from "react";
import { FormattedMessage } from "react-intl";

import {
    allHeadingLevels,
    findDefaultTextBlock,
    hasParagraphTextBlock,
    resolveTextBlocks,
    type TipTapResolvedTextBlock,
    type TipTapTextBlock,
} from "./textBlocks";

export interface TipTapRichTextEditorLinkFormProps<LinkData = unknown> {
    data: LinkData;
    onChange: Dispatch<SetStateAction<LinkData>>;
}

/**
 * Enables links. The editor stores the data the link form produces in the content's link marks,
 * so it decides what a link is, e.g. a URL.
 */
export interface TipTapRichTextEditorLink<LinkData = unknown> {
    /**
     * The data a new link starts with.
     */
    createInitialData: () => LinkData;
    /**
     * The form in the link dialog that edits a link's data.
     */
    Form: ComponentType<TipTapRichTextEditorLinkFormProps<LinkData>>;
}

export interface TipTapRichTextEditorOptions {
    /**
     * Shows the undo/redo buttons in the toolbar. The keyboard shortcuts work regardless. Defaults to `true`.
     */
    undoRedoButtons?: boolean;
    /**
     * Enables bold text. Defaults to `true`.
     */
    bold?: boolean;
    /**
     * Enables italic text. Defaults to `true`.
     */
    italic?: boolean;
    /**
     * Enables underlined text. Defaults to `false`.
     */
    underline?: boolean;
    /**
     * Enables struck-through text. Defaults to `true`.
     */
    strike?: boolean;
    /**
     * Enables subscript text. Defaults to `true`.
     */
    sub?: boolean;
    /**
     * Enables superscript text. Defaults to `true`.
     */
    sup?: boolean;
    /**
     * The text block types the editor's text block type select offers, in the order it offers them.
     * Defaults to a paragraph plus a heading for every level.
     *
     * Leave the `p` text block out for a heading-only editor (e.g. a headline); that also disables
     * lists, because a list item's content starts with a paragraph.
     *
     * Must match the API's `textBlocks`, otherwise the API rejects content the editor produces.
     */
    textBlocks?: TipTapTextBlock[];
    /**
     * Name of the text block new content starts with. Defaults to the first text block. Must be one
     * of `textBlocks`, otherwise an error is thrown.
     */
    defaultTextBlock?: string;
    /**
     * Enables ordered lists. Defaults to `true`.
     */
    orderedList?: boolean;
    /**
     * Enables unordered lists. Defaults to `true`.
     */
    unorderedList?: boolean;
    /**
     * Enables links. Disabled by default.
     */

    link?: TipTapRichTextEditorLink<any>;
    /**
     * Limits the maximum nesting depth of list items.
     * A value of 1 means only a flat list (no nesting), 2 allows one level of sub-lists, etc.
     */
    listLevelMax?: number;
    /**
     * Minimum height (in px) of the editor's content area. Defaults to `200`.
     */
    minHeight?: number;
}

/**
 * The editor's options with the defaults applied and the text blocks validated.
 */
export interface TipTapResolvedOptions {
    undoRedoButtons: boolean;
    bold: boolean;
    italic: boolean;
    underline: boolean;
    strike: boolean;
    sub: boolean;
    sup: boolean;
    textBlocks: TipTapResolvedTextBlock[];
    /**
     * The text block new content starts with, and - for a schema without a paragraph text block -
     * the schema's default block type.
     */
    defaultTextBlock: TipTapResolvedTextBlock;
    orderedList: boolean;
    unorderedList: boolean;

    link: TipTapRichTextEditorLink<any> | undefined;
    listLevelMax: number | undefined;
    minHeight: number;
}

const defaultTextBlocks: TipTapTextBlock[] = [
    {
        name: "paragraph",
        tag: "p",
        label: <FormattedMessage id="dextinity.tipTapRichTextEditor.textBlock.paragraph" defaultMessage="Paragraph" />,
    },
    ...allHeadingLevels.map((level) => ({
        name: `heading-${level}`,
        tag: `h${level}` as const,
        label: <FormattedMessage id="dextinity.tipTapRichTextEditor.textBlock.heading" defaultMessage="Heading {level}" values={{ level }} />,
    })),
];

export function resolveTipTapOptions({
    undoRedoButtons = true,
    bold = true,
    italic = true,
    underline = false,
    strike = true,
    sub = true,
    sup = true,
    textBlocks = defaultTextBlocks,
    defaultTextBlock,
    orderedList,
    unorderedList,
    link,
    listLevelMax,
    minHeight = 200,
}: TipTapRichTextEditorOptions = {}): TipTapResolvedOptions {
    const resolvedTextBlocks = resolveTextBlocks(textBlocks);
    const hasParagraph = hasParagraphTextBlock(resolvedTextBlocks);

    if (!hasParagraph && (orderedList || unorderedList)) {
        throw new Error("Lists require a text block with the tag p, because a list item's content starts with a paragraph");
    }
    if (listLevelMax !== undefined && (!Number.isInteger(listLevelMax) || listLevelMax < 1)) {
        throw new Error(`listLevelMax must be an integer of at least 1, got ${listLevelMax}`);
    }

    return {
        undoRedoButtons,
        bold,
        italic,
        underline,
        strike,
        sub,
        sup,
        textBlocks: resolvedTextBlocks,
        defaultTextBlock: findDefaultTextBlock({ textBlocks: resolvedTextBlocks, defaultTextBlock }),
        // Lists are enabled by default, but cannot exist without a paragraph to build their items from.
        orderedList: orderedList ?? hasParagraph,
        unorderedList: unorderedList ?? hasParagraph,
        link,
        listLevelMax,
        minHeight,
    };
}
