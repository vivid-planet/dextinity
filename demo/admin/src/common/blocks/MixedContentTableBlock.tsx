import { columnWidthSetting, createTableBlock, createTableSettings, highlightSetting, visibilitySetting } from "@dextinity/cms-admin";
import type { Theme } from "@mui/material/styles";
import { FormattedMessage } from "react-intl";

import { createResponsiveTableBlock } from "./table/createResponsiveTableBlock";
import { MixedContentTableCellBlock } from "./table/MixedContentTableCellBlock";

const thickBordersSetting = createTableSettings({
    thickBorders: {
        type: "checkbox",
        label: <FormattedMessage id="mixedContentTableBlock.thickBorders" defaultMessage="Thick borders" />,
        defaultValue: false,
    },
});

const getThickBorder = (theme: Theme) => `2px solid ${theme.palette.grey[900]}`;

const MixedContentTableContentBlock = createTableBlock({
    cellBlock: MixedContentTableCellBlock,
    name: "MixedContentTableContent",
    rowSettings: createTableSettings({ ...highlightSetting, ...thickBordersSetting, ...visibilitySetting }),
    columnSettings: createTableSettings({ ...columnWidthSetting, ...highlightSetting, ...thickBordersSetting, ...visibilitySetting }),
    getCellStyle: ({ row, column }) => ({
        boxSizing: "border-box",
        ...(row.thickBorders && { borderTop: getThickBorder, borderBottom: getThickBorder }),
        ...(column.thickBorders && { borderLeft: getThickBorder, borderRight: getThickBorder }),
    }),
});

export const MixedContentTableBlock = createResponsiveTableBlock({
    name: "MixedContentTable",
    displayName: <FormattedMessage id="mixedContentTableBlock.displayName" defaultMessage="Table (Mixed Content)" />,
    tableContentBlock: MixedContentTableContentBlock,
});
