import { createTableBlock, createTableSettings } from "@dextinity/cms-api";

import { createResponsiveTableBlock } from "./table/create-responsive-table-block";
import { MixedContentTableCellBlock } from "./table/mixed-content-table-cell.block";

const thickBordersSettings = createTableSettings({ thickBorders: { type: "checkbox", defaultValue: false } });

const MixedContentTableContentBlock = createTableBlock(
    { cellBlock: MixedContentTableCellBlock, rowSettings: thickBordersSettings, columnSettings: thickBordersSettings },
    "MixedContentTableContent",
);

export const MixedContentTableBlock = createResponsiveTableBlock({
    tableContentBlock: MixedContentTableContentBlock,
    name: "MixedContentTable",
});
