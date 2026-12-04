import { Add, DensityStandard, Remove } from "@dextinity/admin-icons";
import { FormattedMessage } from "react-intl";

import { createTableSettings, type TableSettingsValuesRecord } from "./createTableSettings";

export const columnWidthSetting = createTableSettings({
    size: {
        type: "select",
        label: <FormattedMessage id="dextinity.tableBlock.columnWidth" defaultMessage="Column width" />,
        icon: <DensityStandard />,
        options: [
            { value: "extraSmall", label: <FormattedMessage id="dextinity.tableBlock.columnSize.extraSmall" defaultMessage="Extra small" /> },
            { value: "small", label: <FormattedMessage id="dextinity.tableBlock.columnSize.small" defaultMessage="Small" /> },
            { value: "standard", label: <FormattedMessage id="dextinity.tableBlock.columnSize.standard" defaultMessage="Standard" /> },
            { value: "large", label: <FormattedMessage id="dextinity.tableBlock.columnSize.large" defaultMessage="Large" /> },
            { value: "extraLarge", label: <FormattedMessage id="dextinity.tableBlock.columnSize.extraLarge" defaultMessage="Extra large" /> },
        ],
        defaultValue: "standard",
    },
});

export const highlightSetting = createTableSettings({
    highlighted: {
        type: "checkbox",
        label: ({ isChecked, target }) => {
            if (isChecked) {
                return <FormattedMessage id="dextinity.tableBlock.removeHighlighting" defaultMessage="Remove highlighting" />;
            }

            return target === "row" ? (
                <FormattedMessage id="dextinity.tableBlock.highlightRow" defaultMessage="Highlight row" />
            ) : (
                <FormattedMessage id="dextinity.tableBlock.highlightColumn" defaultMessage="Highlight column" />
            );
        },
        icon: ({ isChecked }) => (isChecked ? <Remove /> : <Add />),
        defaultValue: false,
    },
});

export const defaultTableRowSettings = highlightSetting;

export const defaultTableColumnSettings = createTableSettings({ ...columnWidthSetting, ...highlightSetting });

export const isHighlighted = (values: TableSettingsValuesRecord | undefined) => values?.highlighted === true;

type ColumnSize = (typeof columnWidthSetting.size.options)[number]["value"];

const columnWidths: Record<ColumnSize, { minWidth: number; flex: number }> = {
    extraSmall: { minWidth: 100, flex: 1 },
    small: { minWidth: 200, flex: 2 },
    standard: { minWidth: 300, flex: 3 },
    large: { minWidth: 400, flex: 4 },
    extraLarge: { minWidth: 500, flex: 5 },
};

const isColumnSize = (value: unknown): value is ColumnSize => typeof value === "string" && Object.keys(columnWidths).includes(value);

export const getColumnWidth = (column: TableSettingsValuesRecord) => columnWidths[isColumnSize(column.size) ? column.size : "standard"];
