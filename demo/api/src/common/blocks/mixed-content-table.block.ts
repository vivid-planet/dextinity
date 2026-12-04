import { columnWidthSetting, createTableBlock, createTableSettings } from "@dextinity/cms-api";

import { createResponsiveTableBlock } from "./table/create-responsive-table-block";
import { MixedContentTableCellBlock } from "./table/mixed-content-table-cell.block";

export const mixedContentTableHighlightAndBorderSettings = createTableSettings({
    highlight: { type: "select", options: ["plain", "subtle", "prominent"], defaultValue: "plain" },
    thickBorders: { type: "checkbox", defaultValue: false },
});

export const mixedContentTableColumnSettings = createTableSettings({ ...columnWidthSetting, ...mixedContentTableHighlightAndBorderSettings });

const MixedContentTableContentBlock = createTableBlock(
    {
        cellBlock: MixedContentTableCellBlock,
        rowSettings: mixedContentTableHighlightAndBorderSettings,
        columnSettings: mixedContentTableColumnSettings,
    },
    "MixedContentTableContent",
);

export const MixedContentTableBlock = createResponsiveTableBlock({
    tableContentBlock: MixedContentTableContentBlock,
    name: "MixedContentTable",
});
