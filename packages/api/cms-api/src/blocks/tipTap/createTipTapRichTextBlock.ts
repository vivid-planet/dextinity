import { type Extensions, getSchema, type JSONContent } from "@tiptap/core";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import { Node as ProseMirrorNode, type Schema } from "@tiptap/pm/model";
import StarterKit from "@tiptap/starter-kit";
import { plainToInstance } from "class-transformer";
import { registerDecorator, validate, type ValidationArguments, type ValidationError, type ValidationOptions } from "class-validator";

import {
    type Block,
    BlockData,
    type BlockDataFactory,
    type BlockDataInterface,
    type BlockInputFactory,
    type BlockInputInterface,
    type BlockMetaTipTap,
    type BlockMetaTipTapStyledNode,
    type ChildBlockInfo,
} from "../block.js";
import { AnnotationBlockMeta, BlockField } from "../decorators/field.js";
import type { BlockFactoryNameOrOptions } from "../factories/types.js";
import { withDefaultDescription } from "../factories/withDefaultDescription.js";
import { strictBlockDataFactoryDecorator } from "../helpers/strictBlockDataFactoryDecorator.js";
import { strictBlockInputFactoryDecorator } from "../helpers/strictBlockInputFactoryDecorator.js";
import { createAppliedMigrationsBlockDataFactoryDecorator } from "../migrations/createAppliedMigrationsBlockDataFactoryDecorator.js";
import { BlockDataMigrationVersion } from "../migrations/decorators/BlockDataMigrationVersion.js";
import type { MigrateVendorOptions } from "../migrations/types.js";
import type { SearchText, WeightedSearchText } from "../search/get-search-text.js";
import { applyDefaultTextBlockStyles } from "./applyDefaultTextBlockStyles.js";
import { CmsBlock, CmsInlineBlock } from "./extensions/CmsBlock.js";
import { CmsLink } from "./extensions/CmsLink.js";
import { InlineStyleMark } from "./extensions/InlineStyleMark.js";
import { NonBreakingSpace } from "./extensions/NonBreakingSpace.js";
import { Placeholder } from "./extensions/Placeholder.js";
import { SoftHyphen } from "./extensions/SoftHyphen.js";
import { createTextBlock, resolveTextAlign, type TipTapTextAlign } from "./extensions/TextBlock.js";
import { TextBlockListItem } from "./extensions/TextBlockListItem.js";
import { buildDraftJsToTipTapMigration } from "./migrations/buildDraftJsToTipTapMigration.js";
import { buildNoopMigration } from "./migrations/buildNoopMigration.js";
import { buildTextBlockNodeMigration } from "./migrations/buildTextBlockNodeMigration.js";
import {
    assertDraftJsHeadingsAreUnambiguous,
    buildEmptyTipTapDoc,
    type ListItemMapping,
    type TextBlockMapping,
} from "./migrations/convertDraftJsToTipTap.js";
import {
    defaultTextBlocks,
    findDefaultTextBlock,
    getStyledNodes,
    hasParagraphTextBlock,
    hasTextBlockStyles,
    orderedListName,
    resolveList,
    resolveTextBlocks,
    type TipTapListOptions,
    type TipTapResolvedList,
    type TipTapResolvedStyledNode,
    type TipTapResolvedTextBlock,
    type TipTapTextBlock,
    unorderedListName,
} from "./textBlocks.js";
import { containsInvalidTextBlock, getListNestingDepth } from "./tipTapValidation.js";

export type { TipTapTextBlock, TipTapTextBlockStyle, TipTapTextBlockTag } from "./textBlocks.js";
export type { JSONContent as TipTapRichTextBlockContent } from "@tiptap/core";

/**
 * The block's options with the defaults applied and the text blocks validated.
 */
export interface TipTapResolvedOptions {
    bold: boolean;
    italic: boolean;
    underline: boolean;
    strike: boolean;
    sub: boolean;
    sup: boolean;
    textBlocks: TipTapResolvedTextBlock[];
    /**
     * The text block used for content that doesn't name one, and - for a schema without a paragraph
     * text block - the schema's default block type.
     */
    defaultTextBlock: TipTapResolvedTextBlock;
    orderedList: false | TipTapResolvedList;
    unorderedList: false | TipTapResolvedList;
    textAlign: TipTapTextAlign[];
    nonBreakingSpace: boolean;
    softHyphen: boolean;
    link: boolean;
}

export interface TipTapRichTextBlockDataInterface extends BlockDataInterface {
    tipTapContent: JSONContent;
}

export interface TipTapRichTextBlockInputInterface extends BlockInputInterface<TipTapRichTextBlockDataInterface, { tipTapContent: JSONContent }> {
    tipTapContent: JSONContent;
}

export interface TipTapInlineStyle {
    name: string;
    /**
     * Limits the inline style to the named text blocks, `"ordered-list"` and `"unordered-list"`.
     * If none is specified, the inline style is allowed everywhere.
     */
    appliesTo?: string[];
}

interface TipTapPlaceholder {
    name: string;
}

export interface CreateTipTapRichTextBlockOptions {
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
     * The text block types the content may consist of. Defaults to a paragraph plus a heading for
     * every level.
     *
     * Content using a tag no text block is configured for, or naming a text block that isn't
     * configured for the tag it is stored as, is rejected during validation. Leave the `p` text
     * block out for heading-only content (e.g. a headline); that also disables lists, because a
     * list item's content starts with a paragraph.
     *
     * Must match the Admin's `textBlocks`, otherwise the API rejects content the editor produces.
     */
    textBlocks?: TipTapTextBlock[];
    /**
     * Name of the text block used for content that doesn't name one. Defaults to the first text
     * block. Must be one of `textBlocks`, otherwise an error is thrown.
     */
    defaultTextBlock?: string;
    /**
     * Enables ordered lists. Defaults to `true`. Pass `{ styles }` to offer text block styles for a
     * list item's content.
     */
    orderedList?: boolean | TipTapListOptions;
    /**
     * Enables unordered lists. Defaults to `true`. Pass `{ styles }` to offer text block styles for
     * a list item's content.
     */
    unorderedList?: boolean | TipTapListOptions;
    /**
     * Enables aligning text blocks left, center, right or justified, stored in the content's
     * `textAlign` attribute. Defaults to `false`. Pass an object such as `{ left: true, center: true }`
     * to enable only some of the alignments.
     *
     * Must match the Admin's `textAlign`, otherwise the API rejects content the editor produces.
     */
    textAlign?: boolean | Partial<Record<TipTapTextAlign, boolean>>;
    /**
     * Enables non-breaking spaces. Defaults to `true`.
     */
    nonBreakingSpace?: boolean;
    /**
     * Enables soft hyphens. Defaults to `true`.
     */
    softHyphen?: boolean;
    /**
     * Enables links by passing the link block that is used for them. Disabled by default.
     */
    link?: Block;
    inlineStyles?: TipTapInlineStyle[];
    placeholders?: TipTapPlaceholder[];
    indexSearchText?: boolean;
    /**
     * Child blocks that can be inserted into the editor (e.g. via the toolbar's "+" menu), keyed by
     * a stable key. The key (not the block's name) is stored in the content, so blocks can be
     * renamed or swapped without invalidating existing content.
     * Each block is stored as an atomic node with its data kept in the node's `data` attribute:
     * `cmsBlock` for block-level display, `cmsInlineBlock` for inline display.
     *
     * Pass `{ block, display }` for each child block, where `display` is `"block"` (standalone
     * block element) or `"inline"` (inline within the surrounding text).
     */
    childBlocks?: Record<string, { block: Block; display: "block" | "inline" }>;
    /**
     * Limits the maximum number of top-level text blocks (paragraphs, headings, lists)
     * that can be stored. Content exceeding this limit will be rejected during validation.
     */
    maxTextBlocks?: number;
    /**
     * Limits the maximum nesting depth of list items.
     * A value of 1 means only a flat list (no nesting), 2 allows one level of sub-lists, etc.
     * Content exceeding this limit will be rejected during validation.
     */
    listLevelMax?: number;
    /**
     * Enables best-effort migration of DraftJS-based RichTextBlock data
     * (`{ draftContent: { blocks, entityMap } }`) into TipTap data.
     *
     * The migration uses the enabled features and the `textBlocks`, `maxTextBlocks` and
     * `listLevelMax` options to build the target schema, validates the converted document, and
     * falls back to a stripped-down plain-text-paragraph document if validation fails.
     *
     * Pass an object with `textBlockMap` to map DraftJS block types (e.g. `paragraph-small` from a
     * DraftJS `blocktypeMap`) to the text block they become and the `textBlockStyle` applied to it,
     * for instance to convert a DraftJS block type that was rendered as `<h2>` into a heading 2.
     *
     * Pass an object with `listItemMap` to map custom DraftJS list block types (e.g.
     * `unordered-list-item-small`) to the list they become items of and the list style applied to
     * the item.
     *
     * Pass an object with `inlineStyleMap` to map DraftJS custom inline style names (e.g.
     * `highlight` from a DraftJS `customInlineStyles`) to TipTap `inlineStyle` mark type values.
     */
    migrateFromDraftJs?:
        | boolean
        | {
              textBlockMap?: Record<string, TextBlockMapping>;
              listItemMap?: Record<string, ListItemMapping>;
              inlineStyleMap?: Record<string, string>;
          };
}

export function resolveTipTapOptions({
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
    textAlign = false,
    nonBreakingSpace = true,
    softHyphen = true,
    link,
}: CreateTipTapRichTextBlockOptions = {}): TipTapResolvedOptions {
    const resolvedTextBlocks = resolveTextBlocks(textBlocks);
    const hasParagraph = hasParagraphTextBlock(resolvedTextBlocks);

    if (!hasParagraph && (orderedList || unorderedList)) {
        throw new Error("Lists require a text block with the tag p, because a list item's content starts with a paragraph");
    }

    return {
        bold,
        italic,
        underline,
        strike,
        sub,
        sup,
        textBlocks: resolvedTextBlocks,
        defaultTextBlock: findDefaultTextBlock({ textBlocks: resolvedTextBlocks, defaultTextBlock }),
        // Lists are enabled by default, but cannot exist without a paragraph to build their items from.
        orderedList: resolveList({ list: orderedList ?? hasParagraph, name: orderedListName }),
        unorderedList: resolveList({ list: unorderedList ?? hasParagraph, name: unorderedListName }),
        textAlign: resolveTextAlign(textAlign),
        nonBreakingSpace,
        softHyphen,
        link: !!link,
    };
}

export function buildExtensions({
    resolvedOptions,
    inlineStyles,
    placeholders,
    hasBlockChildBlocks,
    hasInlineChildBlocks,
    extensions = [],
}: {
    resolvedOptions: TipTapResolvedOptions;
    inlineStyles: TipTapInlineStyle[];
    placeholders: TipTapPlaceholder[];
    hasBlockChildBlocks: boolean;
    hasInlineChildBlocks: boolean;
    extensions?: Extensions;
}): Extensions {
    const hasStyles = hasTextBlockStyles(getStyledNodes(resolvedOptions));
    const hasInlineStyles = inlineStyles.length > 0;
    const hasPlaceholders = placeholders.length > 0;
    const hasParagraph = hasParagraphTextBlock(resolvedOptions.textBlocks);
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
            // A list item's content starts with a paragraph, so lists cannot exist without one.
            // TextBlockListItem replaces it, holding text blocks instead of paragraphs.
            listItem: false,
            listKeymap: hasParagraph ? undefined : false,
            blockquote: false,
            code: false,
            codeBlock: false,
            horizontalRule: false,
            link: false,
        }),
        createTextBlock({ ...resolvedOptions, hasTextBlockStyles: hasStyles }),
        ...(hasParagraph ? [TextBlockListItem] : []),
        ...(hasInlineStyles ? [InlineStyleMark] : []),
        ...(resolvedOptions.sup ? [Superscript] : []),
        ...(resolvedOptions.sub ? [Subscript] : []),
        ...(resolvedOptions.nonBreakingSpace ? [NonBreakingSpace] : []),
        ...(resolvedOptions.softHyphen ? [SoftHyphen] : []),
        ...(hasPlaceholders ? [Placeholder] : []),
        ...(resolvedOptions.link ? [CmsLink] : []),
        ...(hasBlockChildBlocks ? [CmsBlock] : []),
        ...(hasInlineChildBlocks ? [CmsInlineBlock] : []),
        ...extensions,
    ];
}

const getStyledNodeMeta = ({ styles, defaultStyle }: TipTapResolvedStyledNode): BlockMetaTipTapStyledNode => ({
    styles: styles.map((style) => style.name),
    defaultStyle,
});

function buildTipTapBlockMeta({
    schema,
    resolvedOptions,
    inlineStyles,
    placeholders,
    linkBlock,
    maxTextBlocks,
    listLevelMax,
}: {
    schema: Schema;
    resolvedOptions: TipTapResolvedOptions;
    inlineStyles: TipTapInlineStyle[];
    placeholders: TipTapPlaceholder[];
    linkBlock?: Block;
    maxTextBlocks?: number;
    listLevelMax?: number;
}): BlockMetaTipTap {
    return {
        nodes: Object.keys(schema.nodes),
        marks: Object.keys(schema.marks),
        textBlocks: resolvedOptions.textBlocks.map((textBlock) => ({ name: textBlock.name, tag: textBlock.tag, ...getStyledNodeMeta(textBlock) })),
        defaultTextBlock: resolvedOptions.defaultTextBlock.name,
        orderedList: resolvedOptions.orderedList ? getStyledNodeMeta(resolvedOptions.orderedList) : null,
        unorderedList: resolvedOptions.unorderedList ? getStyledNodeMeta(resolvedOptions.unorderedList) : null,
        inlineStyles: inlineStyles.map(({ name, appliesTo }) => ({ name, appliesTo: appliesTo ?? null })),
        placeholders: placeholders.map((placeholder) => placeholder.name),
        link: linkBlock?.name ?? null,
        maxTextBlocks: maxTextBlocks ?? null,
        listLevelMax: listLevelMax ?? null,
    };
}

// checks the raw JSON for mark types that don't exist in the schema.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function containsUnknownMarks(json: any, schema: Schema): boolean {
    if (typeof json !== "object" || json === null) {
        return false;
    }

    if (Array.isArray(json.marks)) {
        for (const mark of json.marks) {
            if (typeof mark?.type === "string" && !schema.marks[mark.type]) {
                return true;
            }
        }
    }
    if (Array.isArray(json.content)) {
        for (const child of json.content) {
            if (containsUnknownMarks(child, schema)) {
                return true;
            }
        }
    }
    return false;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapLinkMarksData(content: JSONContent, fn: (data: any) => any): JSONContent {
    if (!content || typeof content !== "object") {
        return content;
    }
    const result = { ...content };

    if (Array.isArray(result.marks)) {
        result.marks = result.marks.map((mark) => {
            if (mark.type === "link" && mark.attrs?.data) {
                return { ...mark, attrs: { ...mark.attrs, data: fn(mark.attrs.data) } };
            }
            return mark;
        });
    }

    if (Array.isArray(result.content)) {
        result.content = result.content.map((child: JSONContent) => mapLinkMarksData(child, fn));
    }

    return result;
}

function collectLinkMarks(content: JSONContent, basePath: string[] = ["tipTapContent"]): Array<{ data: unknown; path: string[] }> {
    const results: Array<{ data: unknown; path: string[] }> = [];

    if (Array.isArray(content.marks)) {
        content.marks.forEach((mark, markIdx) => {
            if (mark.type === "link" && mark.attrs?.data) {
                results.push({
                    data: mark.attrs.data,
                    path: [...basePath, "marks", String(markIdx), "attrs", "data"],
                });
            }
        });
    }

    if (Array.isArray(content.content)) {
        content.content.forEach((child: JSONContent, childIdx: number) => {
            results.push(...collectLinkMarks(child, [...basePath, "content", String(childIdx)]));
        });
    }

    return results;
}

const isCmsBlockNode = (content: JSONContent): boolean => content.type === "cmsBlock" || content.type === "cmsInlineBlock";

function collectCmsBlockNodes(
    content: JSONContent,
    basePath: string[] = ["tipTapContent"],
): Array<{ blockType: string; data: unknown; path: string[] }> {
    const results: Array<{ blockType: string; data: unknown; path: string[] }> = [];

    if (isCmsBlockNode(content) && content.attrs?.blockType) {
        results.push({
            blockType: content.attrs.blockType as string,
            data: content.attrs.data,
            path: [...basePath, "attrs", "data"],
        });
    }

    if (Array.isArray(content.content)) {
        content.content.forEach((child: JSONContent, childIdx: number) => {
            results.push(...collectCmsBlockNodes(child, [...basePath, "content", String(childIdx)]));
        });
    }

    return results;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapCmsBlockNodesData(content: JSONContent, fn: (blockType: string, data: any) => any): JSONContent {
    if (!content || typeof content !== "object") {
        return content;
    }
    const result = { ...content };

    if (isCmsBlockNode(result) && result.attrs?.blockType) {
        result.attrs = { ...result.attrs, data: fn(result.attrs.blockType, result.attrs.data) };
    }

    if (Array.isArray(result.content)) {
        result.content = result.content.map((child: JSONContent) => mapCmsBlockNodesData(child, fn));
    }

    return result;
}

function collectPlaceholderNames(content: JSONContent): string[] {
    const names: string[] = [];

    if (content.type === "placeholder" && content.attrs?.name) {
        names.push(content.attrs.name as string);
    }

    if (Array.isArray(content.content)) {
        for (const child of content.content) {
            names.push(...collectPlaceholderNames(child));
        }
    }

    return names;
}

/**
 * What an inline style's `appliesTo` is matched against: the name of the list the node sits in, or
 * the name of its text block.
 */
function getStylingContext(node: JSONContent, textBlocks: TipTapResolvedTextBlock[]): string | undefined {
    if (node.type === "orderedList") {
        return orderedListName;
    }
    if (node.type === "bulletList") {
        return unorderedListName;
    }
    if (node.type === "textBlock") {
        return textBlocks.find((textBlock) => textBlock.name === node.attrs?.textBlock)?.name;
    }
    return undefined;
}

function containsInvalidInlineStyleMarks(
    content: JSONContent,
    { inlineStyles, textBlocks }: { inlineStyles: TipTapInlineStyle[]; textBlocks: TipTapResolvedTextBlock[] },
    parentStylingContext?: string,
): boolean {
    const isList = content.type === "orderedList" || content.type === "bulletList";
    // A list wins over the text block inside its items, so a style limited to a list still matches.
    const stylingContext = isList ? getStylingContext(content, textBlocks) : (parentStylingContext ?? getStylingContext(content, textBlocks));

    if (Array.isArray(content.content)) {
        for (const child of content.content) {
            // Check text nodes for inline style marks
            if (child.type === "text" && Array.isArray(child.marks)) {
                for (const mark of child.marks) {
                    if (mark.type === "inlineStyle" && mark.attrs?.type) {
                        const markAttrs = mark.attrs;
                        const styleConfig = inlineStyles.find((s) => s.name === markAttrs.type);
                        if (styleConfig?.appliesTo && stylingContext && !styleConfig.appliesTo.includes(stylingContext)) {
                            return true;
                        }
                    }
                }
            }
            if (containsInvalidInlineStyleMarks(child, { inlineStyles, textBlocks }, stylingContext)) {
                return true;
            }
        }
    }

    return false;
}

export type TipTapContentValidationOptions = {
    inlineStyles: TipTapInlineStyle[];
    /**
     * Returns why the data of a link mark is invalid, e.g. `no valid input of the link block: url must be a URL`,
     * or `undefined` when it's valid. Without it, links aren't validated beyond the schema.
     */
    findLinkDataError?: (data: unknown) => Promise<string | undefined>;
    childBlocks?: Record<string, Block>;
    maxTextBlocks?: number;
    allowedPlaceholderNames?: string[];
    listLevelMax?: number;
    textBlocks: TipTapResolvedTextBlock[];
    defaultTextBlock: TipTapResolvedTextBlock;
    orderedList: false | TipTapResolvedList;
    unorderedList: false | TipTapResolvedList;
    textAlign: TipTapTextAlign[];
    /** The content of an empty rich text, which the messages show as an example of a valid document. */
    emptyContent: JSONContent;
};

export function IsTipTapContent(
    schema: Schema,
    {
        inlineStyles,
        findLinkDataError,
        childBlocks,
        maxTextBlocks,
        allowedPlaceholderNames,
        listLevelMax,
        textBlocks,
        defaultTextBlock,
        orderedList,
        unorderedList,
        textAlign,
        emptyContent,
    }: TipTapContentValidationOptions,
    validationOptions?: ValidationOptions & { decoratorName?: string },
) {
    const emptyContentExample = `An empty rich text is ${JSON.stringify(emptyContent)}.`;
    // The message is built after the validation, which only returns whether the value is valid. Keyed by the validated value, so that
    // validations running at the same time don't mix up their errors.
    const errorsByContent = new WeakMap<object, string>();

    async function findError(value: object): Promise<string | undefined> {
        const content = value as JSONContent;
        // ProseMirror silently drops marks it doesn't know, so they are checked before parsing.
        if (containsUnknownMarks(value, schema)) {
            return `it uses a mark that the rich text doesn't support. Its marks are: ${Object.keys(schema.marks).join(", ")}`;
        }
        try {
            ProseMirrorNode.fromJSON(schema, value).check();
        } catch (error) {
            if (containsEmptyTextNode(content)) {
                return `it holds a text node with an empty "text". Leave the node out instead: a text block without text has no "content". ${emptyContentExample}`;
            }
            if (content.type === "doc" && (!Array.isArray(content.content) || content.content.length === 0)) {
                return `it is a document without content. A document holds at least one text block, also when it is empty. ${emptyContentExample}`;
            }
            return `it doesn't fit the rich text's schema: ${error instanceof Error ? error.message : String(error)}. ${emptyContentExample}`;
        }

        if (containsInvalidInlineStyleMarks(content, { inlineStyles, textBlocks })) {
            return `it uses an inline style that isn't one of ${inlineStyles.map(({ name }) => `"${name}"`).join(", ") || "none"}, or one in a text block that isn't in the style's appliesTo`;
        }

        if (maxTextBlocks !== undefined && Array.isArray(content.content) && content.content.length > maxTextBlocks) {
            return `it holds ${content.content.length} top-level nodes, while at most ${maxTextBlocks} are allowed`;
        }

        if (listLevelMax !== undefined) {
            const depth = getListNestingDepth(content);
            if (depth > listLevelMax) {
                return `it nests lists ${depth} levels deep, while at most ${listLevelMax} are allowed`;
            }
        }

        if (containsInvalidTextBlock({ content, textBlocks, defaultTextBlock, orderedList, unorderedList, textAlign })) {
            return (
                `a text block has a "textBlock", "textBlockStyle", or "textAlign" that the rich text doesn't allow, or a list item holds a text block that isn't a paragraph. ` +
                `The text blocks are: ${textBlocks.map(({ name }) => `"${name}"`).join(", ")}; the alignments: ${textAlign.map((alignment) => `"${alignment}"`).join(", ") || "none"}`
            );
        }

        if (findLinkDataError) {
            for (const { data } of collectLinkMarks(content)) {
                const linkDataError = await findLinkDataError(data);
                if (linkDataError !== undefined) {
                    return `the "data" of a link mark is ${linkDataError}`;
                }
            }
        }

        if (childBlocks) {
            for (const { blockType, data } of collectCmsBlockNodes(content)) {
                const childBlock = childBlocks[blockType];
                if (!childBlock) {
                    return `a block node has the "blockType" "${blockType}", which isn't one of: ${Object.keys(childBlocks).join(", ")}`;
                }
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const validationErrors = await validate(childBlock.blockInputFactory(data as any), { forbidNonWhitelisted: true, whitelist: true });
                if (validationErrors.length > 0) {
                    return `the "data" of the block node of the type "${blockType}" is no valid input of its block: ${describeValidationErrors(validationErrors)}`;
                }
            }
        }

        if (allowedPlaceholderNames) {
            const unknownName = collectPlaceholderNames(content).find((name) => !allowedPlaceholderNames.includes(name));
            if (unknownName !== undefined) {
                return `it uses the placeholder "${unknownName}", which isn't one of: ${allowedPlaceholderNames.join(", ") || "none"}`;
            }
        }

        return undefined;
    }

    const { decoratorName = "isTipTapContent", ...decoratorValidationOptions } = validationOptions ?? {};

    // eslint-disable-next-line @typescript-eslint/no-wrapper-object-types
    return function (object: Object, propertyName: string) {
        registerDecorator({
            name: decoratorName,
            target: object.constructor,
            propertyName,
            options: {
                message: ({ value, property }: ValidationArguments) => {
                    const error =
                        typeof value === "object" && value !== null
                            ? errorsByContent.get(value)
                            : `it is ${value === null || value === undefined ? String(value) : `a ${typeof value}`}, not an object`;
                    return `${property} must be valid TipTap JSON content${error ? `, but ${error}` : ""}`;
                },
                ...decoratorValidationOptions,
            },
            validator: {
                async validate(value: unknown) {
                    if (typeof value !== "object" || value === null) {
                        return false;
                    }
                    let error: string | undefined;
                    try {
                        error = await findError(value);
                    } catch (exception) {
                        error = exception instanceof Error ? exception.message : String(exception);
                    }
                    if (error !== undefined) {
                        errorsByContent.set(value, error);
                        return false;
                    }
                    return true;
                },
            },
        });
    };
}

function containsEmptyTextNode(content: JSONContent): boolean {
    if (content.type === "text" && content.text === "") {
        return true;
    }
    return (
        Array.isArray(content.content) && content.content.some((child) => typeof child === "object" && child !== null && containsEmptyTextNode(child))
    );
}

export function describeValidationErrors(errors: ValidationError[]): string {
    return collectValidationMessages(errors).join("; ");
}

function collectValidationMessages(errors: ValidationError[], parentPath?: string): string[] {
    return errors.flatMap((error) => {
        const path = parentPath === undefined ? error.property : `${parentPath}.${error.property}`;
        // The messages of class-validator name the property but not the objects around it.
        const messages = Object.values(error.constraints ?? {}).map((message) => (parentPath === undefined ? message : `${path}: ${message}`));
        const childMessages = collectValidationMessages(error.children ?? [], path);
        if (messages.length === 0 && childMessages.length === 0) {
            return [`${path} is invalid`];
        }
        return [...messages, ...childMessages];
    });
}

interface TextEntry {
    text: string;
    headingLevel?: number;
}

function extractTextEntries(node: JSONContent, textBlocks: TipTapResolvedTextBlock[]): TextEntry[] {
    if (node.type === "textBlock") {
        const text = joinText(node);
        if (!text) {
            return [];
        }
        return [{ text, headingLevel: textBlocks.find((textBlock) => textBlock.name === node.attrs?.textBlock)?.level }];
    }

    const results: TextEntry[] = [];
    if (node.text) {
        results.push({ text: node.text });
    }
    for (const child of node.content ?? []) {
        results.push(...extractTextEntries(child, textBlocks));
    }
    return results;
}

function joinText(node: JSONContent): string {
    if (node.type === "hardBreak") {
        return "\n";
    }
    if (node.type === "nonBreakingSpace") {
        return " ";
    }
    return (node.text ?? "") + (node.content ?? []).map(joinText).join("");
}

export function createTipTapRichTextBlock(
    options: CreateTipTapRichTextBlockOptions = {},
    nameOrOptions: BlockFactoryNameOrOptions = "TipTapRichText",
): Block<TipTapRichTextBlockDataInterface, TipTapRichTextBlockInputInterface> {
    const {
        inlineStyles = [],
        placeholders = [],
        indexSearchText = true,
        link: LinkBlock,
        childBlocks: childBlocksConfig = {},
        maxTextBlocks,
        listLevelMax,
        migrateFromDraftJs = false,
    } = options;
    const { name: blockName, description: blockDescription } = withDefaultDescription(
        nameOrOptions,
        [
            "Formatted text, edited in the TipTap based rich text editor.",
            "`tipTapContent` is a TipTap JSON document. Build it from the field's `tipTap` entry, not from TipTap's defaults, otherwise the content is rejected:",
            "use only the node and mark types in `nodes` and `marks`.",
            "Store every paragraph and heading as a `textBlock` node whose `textBlock` attribute names one of `textBlocks`, and whose optional `textBlockStyle` attribute names one of that text block's `styles`.",
            "Without a `textBlock` attribute, a node becomes the `defaultTextBlock`.",
            "Use an ordered (`orderedList`) or unordered (`bulletList`) list only if `orderedList` or `unorderedList` isn't `null`. A list item holds text blocks with the tag `p`, which may also use the list's `styles`.",
            "An `inlineStyle` mark's `type` names one of `inlineStyles`, and is only allowed in the text blocks and lists of its `appliesTo`.",
            "A `placeholder` node's `name` names one of `placeholders`.",
            "A `link` mark is only allowed if `link` isn't `null`, and its `data` attribute holds that block's input (its `inputFields` in the block meta).",
            "A `cmsBlock` or `cmsInlineBlock` node's `blockType` attribute is one of the field's `childBlocks` keys, and its `data` attribute holds that block's input (its `inputFields` in the block meta).",
            "Stay within `maxTextBlocks` top-level nodes and `listLevelMax` list levels, if set.",
        ].join(" "),
    );
    const migrate = typeof nameOrOptions !== "string" ? nameOrOptions.migrate : undefined;

    const resolvedOptions = resolveTipTapOptions(options);
    const childBlocks: Record<string, Block> = Object.fromEntries(Object.entries(childBlocksConfig).map(([key, { block }]) => [key, block]));
    const childBlockConfigs = Object.values(childBlocksConfig);
    const hasChildBlocks = childBlockConfigs.length > 0;
    const hasBlockChildBlocks = childBlockConfigs.some(({ display }) => display === "block");
    const hasInlineChildBlocks = childBlockConfigs.some(({ display }) => display === "inline");
    const extensions = buildExtensions({
        resolvedOptions,
        inlineStyles,
        placeholders,
        hasBlockChildBlocks,
        hasInlineChildBlocks,
    });
    const schema = getSchema(extensions);
    const tipTap = buildTipTapBlockMeta({ schema, resolvedOptions, inlineStyles, placeholders, linkBlock: LinkBlock, maxTextBlocks, listLevelMax });

    const draftJsTextBlockMap = typeof migrateFromDraftJs === "object" ? migrateFromDraftJs.textBlockMap : undefined;
    const draftJsListItemMap = typeof migrateFromDraftJs === "object" ? migrateFromDraftJs.listItemMap : undefined;
    const draftJsInlineStyleMap = typeof migrateFromDraftJs === "object" ? migrateFromDraftJs.inlineStyleMap : undefined;

    if (migrateFromDraftJs) {
        assertDraftJsHeadingsAreUnambiguous({ resolvedOptions, textBlockMap: draftJsTextBlockMap });
    }

    // The vendor chain has to be gapless, so the text block node migration takes the version the
    // DraftJS migration leaves free. A block never gains or loses migrateFromDraftJs after it has
    // stored content, so the version a given block counts with doesn't change either.
    const migrateVendor: MigrateVendorOptions = {
        version: 2,
        migrations: [
            // Version 1 belongs to the DraftJS migration, so a block without it holds the version
            // rather than shifting everything after it up by one.
            migrateFromDraftJs
                ? buildDraftJsToTipTapMigration({
                      schema,
                      resolvedOptions,
                      link: LinkBlock,
                      maxTextBlocks,
                      listLevelMax,
                      textBlockMap: draftJsTextBlockMap,
                      listItemMap: draftJsListItemMap,
                      inlineStyleMap: draftJsInlineStyleMap,
                  })
                : buildNoopMigration(1),
            buildTextBlockNodeMigration({ resolvedOptions }),
        ],
        // The DraftJS migration was version 1 of the block before it moved into the vendor chain.
        // A block without it counted no vendor version there, so its `$$version` stays untouched.
        ...(migrateFromDraftJs ? { legacyVersions: 1 } : {}),
    };

    @BlockDataMigrationVersion({ version: migrate?.version, vendorVersion: migrateVendor?.version })
    class TipTapRichTextBlockData extends BlockData implements TipTapRichTextBlockDataInterface {
        @BlockField({ type: "tipTapRichTextBlock", childBlocks, linkBlock: LinkBlock, tipTap })
        tipTapContent: JSONContent;

        searchText(): SearchText[] {
            if (!indexSearchText) {
                return [];
            }

            const entries = extractTextEntries(this.tipTapContent, resolvedOptions.textBlocks);
            return entries.map(({ text, headingLevel }): SearchText => {
                if (headingLevel && headingLevel >= 1 && headingLevel <= 6) {
                    return { weight: `h${headingLevel}` as WeightedSearchText["weight"], text };
                }
                return text;
            });
        }

        childBlocksInfo(): ChildBlockInfo[] {
            const info: ChildBlockInfo[] = [];

            if (LinkBlock) {
                for (const { data, path } of collectLinkMarks(this.tipTapContent)) {
                    info.push({
                        visible: true,
                        relJsonPath: path,
                        block: data as BlockDataInterface,
                        name: LinkBlock.name,
                    });
                }
            }

            if (hasChildBlocks) {
                for (const { blockType, data, path } of collectCmsBlockNodes(this.tipTapContent)) {
                    const childBlock = childBlocks[blockType];
                    if (childBlock) {
                        info.push({
                            visible: true,
                            relJsonPath: path,
                            block: data as BlockDataInterface,
                            name: childBlock.name,
                        });
                    }
                }
            }

            return info;
        }
    }

    const allowedPlaceholderNames = placeholders.length > 0 ? placeholders.map((p) => p.name) : undefined;

    class TipTapRichTextBlockInput implements TipTapRichTextBlockInputInterface {
        @IsTipTapContent(schema, {
            inlineStyles,
            findLinkDataError: LinkBlock
                ? async (data) => {
                      // eslint-disable-next-line @typescript-eslint/no-explicit-any
                      const validationErrors = await validate(LinkBlock.blockInputFactory(data as any), {
                          forbidNonWhitelisted: true,
                          whitelist: true,
                      });
                      return validationErrors.length > 0
                          ? `no valid input of the link block: ${describeValidationErrors(validationErrors)}`
                          : undefined;
                  }
                : undefined,
            childBlocks: hasChildBlocks ? childBlocks : undefined,
            maxTextBlocks,
            allowedPlaceholderNames,
            listLevelMax,
            textBlocks: resolvedOptions.textBlocks,
            defaultTextBlock: resolvedOptions.defaultTextBlock,
            orderedList: resolvedOptions.orderedList,
            unorderedList: resolvedOptions.unorderedList,
            textAlign: resolvedOptions.textAlign,
            emptyContent: buildEmptyTipTapDoc(resolvedOptions),
        })
        @BlockField({ type: "tipTapRichTextBlock", childBlocks, linkBlock: LinkBlock, tipTap })
        tipTapContent: JSONContent;

        transformToBlockData(): TipTapRichTextBlockData {
            let tipTapContent = this.tipTapContent;
            if (LinkBlock) {
                tipTapContent = mapLinkMarksData(tipTapContent, (data) =>
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    LinkBlock.blockInputFactory(data as any).transformToBlockData(),
                );
            }
            if (hasChildBlocks) {
                tipTapContent = mapCmsBlockNodesData(tipTapContent, (blockType, data) =>
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    childBlocks[blockType].blockInputFactory(data as any).transformToBlockData(),
                );
            }
            return plainToInstance(TipTapRichTextBlockData, { tipTapContent });
        }

        toPlain() {
            return { tipTapContent: this.tipTapContent };
        }
    }

    const blockDataFactory: BlockDataFactory<TipTapRichTextBlockData> = (o) => {
        let tipTapContent = o.tipTapContent;
        if (LinkBlock) {
            tipTapContent = mapLinkMarksData(tipTapContent, (data) => LinkBlock.blockDataFactory(data));
        }
        if (hasChildBlocks) {
            tipTapContent = mapCmsBlockNodesData(tipTapContent, (blockType, data) => childBlocks[blockType].blockDataFactory(data));
        }
        tipTapContent = applyDefaultTextBlockStyles(tipTapContent, resolvedOptions);
        return plainToInstance(TipTapRichTextBlockData, { tipTapContent });
    };
    const blockInputFactory: BlockInputFactory<TipTapRichTextBlockInputInterface> = (o) => plainToInstance(TipTapRichTextBlockInput, o);

    // Decorate BlockDataFactory
    let decorateBlockDataFactory = blockDataFactory;
    if (migrate || migrateVendor) {
        const blockDataFactoryDecorator1 = createAppliedMigrationsBlockDataFactoryDecorator({ migrate, migrateVendor, blockName });
        decorateBlockDataFactory = blockDataFactoryDecorator1(decorateBlockDataFactory);
    }
    decorateBlockDataFactory = strictBlockDataFactoryDecorator(decorateBlockDataFactory);

    // Decorate BlockInputFactory
    const decorateBlockInputFactory = strictBlockInputFactoryDecorator(blockInputFactory);

    const TipTapRichTextBlock: Block<TipTapRichTextBlockDataInterface, TipTapRichTextBlockInputInterface> = {
        name: blockName,
        description: blockDescription,
        blockDataFactory: decorateBlockDataFactory,
        blockInputFactory: decorateBlockInputFactory,
        blockMeta: new AnnotationBlockMeta(TipTapRichTextBlockData),
        blockInputMeta: new AnnotationBlockMeta(TipTapRichTextBlockInput),
    };

    return TipTapRichTextBlock;
}
