import { createOneOfBlock, DamImageBlock } from "@dextinity/cms-admin";
import { FormattedMessage } from "react-intl";

import { TipTapRichTextBlock } from "../TipTapRichTextBlock";
import { PriceCellBlock } from "./PriceCellBlock";

export const MixedContentTableCellBlock = createOneOfBlock({
    supportedBlocks: { text: TipTapRichTextBlock, image: DamImageBlock, price: PriceCellBlock },
    name: "MixedContentTableCell",
    displayName: <FormattedMessage id="mixedContentTableCellBlock.displayName" defaultMessage="Cell" />,
    allowEmpty: false,
});
