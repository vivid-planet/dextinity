import { columnWidthSetting, createTableBlock, createTableSettings, highlightSetting, visibilitySetting } from "@dextinity/cms-api";

import { createResponsiveTableBlock } from "./table/create-responsive-table-block";
import { MixedContentTableCellBlock } from "./table/mixed-content-table-cell.block";

const thickBordersSetting = createTableSettings({
    thickBorders: { type: "checkbox", defaultValue: false },
});

export const mixedContentTableRowSettings = createTableSettings({ ...highlightSetting, ...thickBordersSetting, ...visibilitySetting });

export const mixedContentTableColumnSettings = createTableSettings({
    ...columnWidthSetting,
    ...highlightSetting,
    ...thickBordersSetting,
    ...visibilitySetting,
});

const MixedContentTableContentBlock = createTableBlock(
    {
        cellBlock: MixedContentTableCellBlock,
        rowSettings: mixedContentTableRowSettings,
        columnSettings: mixedContentTableColumnSettings,
    },
    "MixedContentTableContent",
);

export const MixedContentTableBlock = createResponsiveTableBlock({
    tableContentBlock: MixedContentTableContentBlock,
    name: "MixedContentTable",
});
