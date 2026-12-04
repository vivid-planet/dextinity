import { columnWidthSetting, createTableBlock, createTableSettings, visibilitySetting } from "@dextinity/cms-api";

import { createResponsiveTableBlock } from "./table/create-responsive-table-block";
import { MixedContentTableCellBlock } from "./table/mixed-content-table-cell.block";

const highlightAndBorderSettings = createTableSettings({
    highlight: { type: "select", options: ["plain", "subtle", "prominent"], defaultValue: "plain" },
    thickBorders: { type: "checkbox", defaultValue: false },
});

export const mixedContentTableRowSettings = createTableSettings({ ...highlightAndBorderSettings, ...visibilitySetting });

export const mixedContentTableColumnSettings = createTableSettings({
    ...columnWidthSetting,
    ...highlightAndBorderSettings,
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
