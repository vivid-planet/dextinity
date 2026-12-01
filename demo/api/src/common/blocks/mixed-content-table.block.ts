import { columnWidthSetting, createTableBlock, createTableSettings, highlightSetting } from "@dextinity/cms-api";

import { createResponsiveTableBlock } from "./table/create-responsive-table-block";
import { MixedContentTableCellBlock } from "./table/mixed-content-table-cell.block";

const thickBordersSetting = createTableSettings({ thickBorders: { type: "checkbox", defaultValue: false } });

const MixedContentTableContentBlock = createTableBlock(
    {
        cellBlock: MixedContentTableCellBlock,
        rowSettings: createTableSettings({ ...highlightSetting, ...thickBordersSetting }),
        columnSettings: createTableSettings({ ...columnWidthSetting, ...highlightSetting, ...thickBordersSetting }),
    },
    "MixedContentTableContent",
);

export const MixedContentTableBlock = createResponsiveTableBlock({
    tableContentBlock: MixedContentTableContentBlock,
    name: "MixedContentTable",
});
