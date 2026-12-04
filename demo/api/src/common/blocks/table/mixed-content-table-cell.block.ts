import { createOneOfBlock, DamImageBlock } from "@dextinity/cms-api";

import { TipTapRichTextBlock } from "../tip-tap-rich-text.block";
import { PriceCellBlock } from "./price-cell.block";

export const MixedContentTableCellBlock = createOneOfBlock(
    {
        supportedBlocks: {
            text: TipTapRichTextBlock,
            image: DamImageBlock,
            price: PriceCellBlock,
        },
        allowEmpty: false,
    },
    "MixedContentTableCell",
);
