import { RteHighlight } from "@dextinity/admin-icons";
import { columnWidthSetting, createTableBlock, createTableSettings, type TableCellSettingsValues, visibilitySetting } from "@dextinity/cms-admin";
import type { SxProps, Theme } from "@mui/material/styles";
import { FormattedMessage } from "react-intl";

import { createResponsiveTableBlock } from "./table/createResponsiveTableBlock";
import { MixedContentTableCellBlock } from "./table/MixedContentTableCellBlock";

const highlightAndBorderSettings = createTableSettings({
    highlight: {
        type: "select",
        label: <FormattedMessage id="mixedContentTableBlock.highlight" defaultMessage="Highlight" />,
        icon: <RteHighlight />,
        options: [
            { value: "plain", label: <FormattedMessage id="mixedContentTableBlock.highlight.plain" defaultMessage="Plain" /> },
            { value: "subtle", label: <FormattedMessage id="mixedContentTableBlock.highlight.subtle" defaultMessage="Subtle" /> },
            { value: "prominent", label: <FormattedMessage id="mixedContentTableBlock.highlight.prominent" defaultMessage="Prominent" /> },
        ],
        defaultValue: "plain",
    },
    thickBorders: {
        type: "checkbox",
        label: <FormattedMessage id="mixedContentTableBlock.thickBorders" defaultMessage="Thick borders" />,
        defaultValue: false,
    },
});

const rowSettings = createTableSettings({ ...highlightAndBorderSettings, ...visibilitySetting });

const columnSettings = createTableSettings({ ...columnWidthSetting, ...highlightAndBorderSettings, ...visibilitySetting });

type CellSettingsValues = TableCellSettingsValues<typeof rowSettings, typeof columnSettings>;

type Highlight = CellSettingsValues["row"]["highlight"];

const getCellHighlight = ({ row, column }: CellSettingsValues): Highlight => {
    if (row.highlight === "prominent" || column.highlight === "prominent") {
        return "prominent";
    }

    if (row.highlight === "subtle" || column.highlight === "subtle") {
        return "subtle";
    }

    return "plain";
};

const highlightBackgroundColors: Record<Highlight, ((theme: Theme) => string) | undefined> = {
    plain: undefined,
    subtle: (theme) => theme.palette.grey[50],
    prominent: (theme) => theme.palette.grey[100],
};

const getThickBorder = (theme: Theme) => `2px solid ${theme.palette.grey[900]}`;

const getCellStyle = (cell: CellSettingsValues): SxProps<Theme> => ({
    boxSizing: "border-box",
    backgroundColor: highlightBackgroundColors[getCellHighlight(cell)],
    ...(cell.row.thickBorders && { borderTop: getThickBorder, borderBottom: getThickBorder }),
    ...(cell.column.thickBorders && { borderLeft: getThickBorder, borderRight: getThickBorder }),
});

const MixedContentTableContentBlock = createTableBlock({
    cellBlock: MixedContentTableCellBlock,
    name: "MixedContentTableContent",
    rowSettings,
    columnSettings,
    getCellStyle,
});

export const MixedContentTableBlock = createResponsiveTableBlock({
    name: "MixedContentTable",
    displayName: <FormattedMessage id="mixedContentTableBlock.displayName" defaultMessage="Table (Mixed Content)" />,
    tableContentBlock: MixedContentTableContentBlock,
});
