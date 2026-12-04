import { columnWidthSetting, createTableBlock, createTableSettings, visibilitySetting } from "@dextinity/cms-api";

import { createResponsiveTableBlock } from "./table/create-responsive-table-block";
import { MixedContentTableCellBlock } from "./table/mixed-content-table-cell.block";

const settings = createTableSettings({
    highlight: { type: "select", options: ["plain", "subtle", "prominent"], defaultValue: "plain" },
    thickBorders: { type: "checkbox", defaultValue: false },
});

const MixedContentTableContentBlock = createTableBlock(
    {
        cellBlock: MixedContentTableCellBlock,
        rowSettings: createTableSettings({ ...settings, ...visibilitySetting }),
        columnSettings: createTableSettings({ ...columnWidthSetting, ...settings, ...visibilitySetting }),
    },
    "MixedContentTableContent",
);

export const MixedContentTableBlock = createResponsiveTableBlock({
    tableContentBlock: MixedContentTableContentBlock,
    name: "MixedContentTable",
});
