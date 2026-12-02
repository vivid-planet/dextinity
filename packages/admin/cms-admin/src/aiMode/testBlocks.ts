import { createBlocksBlock } from "../blocks/factories/createBlocksBlock";
import { createCompositeBlock } from "../blocks/factories/createCompositeBlock";
import { createListBlock } from "../blocks/factories/createListBlock";
import { createOneOfBlock } from "../blocks/factories/createOneOfBlock";
import { createOptionalBlock } from "../blocks/factories/createOptionalBlock";
import { createBlockSkeleton } from "../blocks/helpers/createBlockSkeleton";
import { BlockCategory, type BlockInterface } from "../blocks/types";
import type { AiModeBlockRoot } from "./blockRoutes";

/**
 * A block with the fields "text" and "alignment". Like a real block, it drops the fields it doesn't declare on the way in.
 * `onConvert` runs while the conversion is awaited, e.g. to change the content meanwhile.
 */
const createTextBlock = (name: string, onConvert: () => void = () => undefined, previewElement?: unknown) =>
    ({
        ...createBlockSkeleton(),
        name,
        displayName: name,
        category: BlockCategory.TextAndContent,
        defaultValues: () => ({ text: "", alignment: "left" }),
        output2State: async (output: Record<string, unknown>) => {
            onConvert();
            return { text: output.text, alignment: output.alignment, ...(previewElement ? { preview: previewElement } : {}) };
        },
        extractTextContents: (state: { text: string }) => [state.text],
    }) as unknown as BlockInterface;

/**
 * The blocks of a page, built with the factories of Dextinity: a content of text and teaser blocks, a teaser with a title,
 * a list of items, and a media one-of block, and a stage that shows a single item. `onConvert` is that of `createTextBlock`, and
 * `withPreviewElement` is put into the state of the text blocks, as a React element in a block's state, e.g. of a layout.
 */
export function createTestBlocks({ onConvert, withPreviewElement }: { onConvert?: () => void; withPreviewElement?: unknown } = {}) {
    const TextBlock = createTextBlock("Text", onConvert, withPreviewElement);
    const QuoteBlock = createTextBlock("Quote", onConvert);
    const TeaserItemsBlock = createListBlock({ name: "TeaserItems", block: TextBlock, minVisibleBlocks: 1 });
    const MediaBlock = createOneOfBlock({ name: "Media", supportedBlocks: { text: TextBlock, quote: QuoteBlock } });
    const TeaserBlock = createCompositeBlock({
        name: "Teaser",
        displayName: "Teaser",
        blocks: {
            title: { block: TextBlock },
            items: { block: TeaserItemsBlock },
            media: { block: MediaBlock },
            caption: { block: createOptionalBlock(TextBlock) },
        },
    });
    const ContentBlock = createBlocksBlock({
        name: "Content",
        supportedBlocks: { text: TextBlock, quote: QuoteBlock, teaser: TeaserBlock },
        additionalItemFields: { userGroup: { defaultValue: "all" } },
    });
    const StageBlock = createListBlock({ name: "Stage", block: TextBlock, maxVisibleBlocks: 1 });

    const roots: AiModeBlockRoot[] = [
        { name: "content", block: ContentBlock, schemaBlockName: "PageContent" },
        { name: "stage", block: StageBlock, schemaBlockName: "Stage" },
    ];

    return { TextBlock, QuoteBlock, TeaserBlock, ContentBlock, StageBlock, roots };
}

export const textItem = (key: string, { type = "text", visible = true, text = key } = {}) => ({
    key,
    type,
    visible,
    selected: false,
    slideIn: false,
    props: { text, alignment: "left" },
    userGroup: "all",
});

export const teaserItem = (key: string) => ({
    key,
    type: "teaser",
    visible: true,
    selected: false,
    slideIn: false,
    props: {
        title: { text: "Title", alignment: "left" },
        items: {
            blocks: [
                { key: "item1", visible: true, selected: false, slideIn: false, props: { text: "Item 1", alignment: "left" } },
                { key: "item2", visible: true, selected: false, slideIn: false, props: { text: "Item 2", alignment: "left" } },
            ],
        },
        media: { attachedBlocks: [{ type: "quote", props: { text: "Quote", alignment: "left" } }], activeType: "quote" },
        caption: { visible: false, block: undefined },
    },
    userGroup: "all",
});

export const stageItem = (key: string, visible = true) => ({
    key,
    visible,
    selected: false,
    slideIn: false,
    props: { text: key, alignment: "left" },
});
