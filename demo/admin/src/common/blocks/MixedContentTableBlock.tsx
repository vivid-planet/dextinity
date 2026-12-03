import { RteHighlight } from "@dextinity/admin-icons";
import { columnWidthSetting, createTableBlock, createTableSettings, type TableCellSettingsValues, visibilitySetting } from "@dextinity/cms-admin";
import type { SxProps, Theme } from "@mui/material/styles";
import { FormattedMessage } from "react-intl";

import { createResponsiveTableBlock } from "./table/createResponsiveTableBlock";
import { MixedContentTableCellBlock } from "./table/MixedContentTableCellBlock";

const settings = createTableSettings({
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

const getThickBorder = (theme: Theme) => `2px solid ${theme.palette.grey[900]}`;

const getHighlightBackground = ({ rowSettings, columnSettings }: TableCellSettingsValues) => {
    if (rowSettings.highlight === "prominent" || columnSettings.highlight === "prominent") {
        return (theme: Theme) => theme.palette.grey[100];
    }

    if (rowSettings.highlight === "subtle" || columnSettings.highlight === "subtle") {
        return (theme: Theme) => theme.palette.grey[50];
    }

    return undefined;
};

const getCellStyle = ({ rowSettings, columnSettings }: TableCellSettingsValues): SxProps<Theme> => ({
    boxSizing: "border-box",
    backgroundColor: getHighlightBackground({ rowSettings, columnSettings }),
    ...(rowSettings.thickBorders === true && { borderTop: getThickBorder, borderBottom: getThickBorder }),
    ...(columnSettings.thickBorders === true && { borderLeft: getThickBorder, borderRight: getThickBorder }),
});

const MixedContentTableContentBlock = createTableBlock({
    cellBlock: MixedContentTableCellBlock,
    name: "MixedContentTableContent",
    rowSettings: createTableSettings({ ...settings, ...visibilitySetting }),
    columnSettings: createTableSettings({ ...columnWidthSetting, ...settings, ...visibilitySetting }),
    getCellStyle,
});

export const MixedContentTableBlock = createResponsiveTableBlock({
    name: "MixedContentTable",
    displayName: <FormattedMessage id="mixedContentTableBlock.displayName" defaultMessage="Table (Mixed Content)" />,
    tableContentBlock: MixedContentTableContentBlock,
});
