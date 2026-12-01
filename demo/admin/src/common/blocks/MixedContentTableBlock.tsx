import { createTableBlock, createTableSettings, type TableCellSettingsValues } from "@dextinity/cms-admin";
import type { SxProps, Theme } from "@mui/material/styles";
import { FormattedMessage } from "react-intl";

import { createResponsiveTableBlock } from "./table/createResponsiveTableBlock";
import { MixedContentTableCellBlock } from "./table/MixedContentTableCellBlock";

const thickBordersSettings = createTableSettings({
    thickBorders: {
        type: "checkbox",
        label: <FormattedMessage id="mixedContentTableBlock.thickBorders" defaultMessage="Thick borders" />,
        defaultValue: false,
    },
});

const getThickBorder = (theme: Theme) => `2px solid ${theme.palette.grey[900]}`;

const getCellStyle = ({ rowSettings, columnSettings }: TableCellSettingsValues): SxProps<Theme> => ({
    boxSizing: "border-box",
    ...(rowSettings.thickBorders === true && { borderTop: getThickBorder, borderBottom: getThickBorder }),
    ...(columnSettings.thickBorders === true && { borderLeft: getThickBorder, borderRight: getThickBorder }),
});

const MixedContentTableContentBlock = createTableBlock({
    cellBlock: MixedContentTableCellBlock,
    name: "MixedContentTableContent",
    rowSettings: thickBordersSettings,
    columnSettings: thickBordersSettings,
    getCellStyle,
});

export const MixedContentTableBlock = createResponsiveTableBlock({
    name: "MixedContentTable",
    displayName: <FormattedMessage id="mixedContentTableBlock.displayName" defaultMessage="Table (Mixed Content)" />,
    tableContentBlock: MixedContentTableContentBlock,
});
