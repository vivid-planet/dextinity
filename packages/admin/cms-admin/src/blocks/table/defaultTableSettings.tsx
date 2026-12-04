import { Add, DensityStandard } from "@dextinity/admin-icons";
import { FormattedMessage } from "react-intl";

import { createTableSettings, type TableSettingsDeclaration, type TableSettingsValues } from "./createTableSettings";

/**
 * Lets the editor choose the width of a column in the grid.
 * Part of the column settings of a table without own `columnSettings`.
 */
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

/**
 * Lets the editor highlight a row or column, which gives its cells a grey background in the grid.
 * Part of the row and column settings of a table without own settings.
 */
export const highlightSetting = createTableSettings({
    highlighted: {
        type: "checkbox",
        label: <FormattedMessage id="dextinity.tableBlock.highlight" defaultMessage="Highlight" />,
        icon: <Add />,
        defaultValue: false,
    },
});

/**
 * Lets the editor hide a row or column. The grid shows the cells of a hidden row or column with stripes and less contrast, the site doesn't get them.
 * Not part of the default settings: add it to the row or column settings of a table.
 * The row and column menus show "Hide" and "Show" items for it instead of a checkbox with the label.
 */
export const visibilitySetting = createTableSettings({
    visible: {
        type: "checkbox",
        label: <FormattedMessage id="dextinity.tableBlock.visible" defaultMessage="Visible" />,
        defaultValue: true,
    },
});

export const defaultTableColumnSettings = createTableSettings({ ...columnWidthSetting, ...highlightSetting });

export const defaultTableRowSettings = highlightSetting;

// Recognizes a setting of the library by its declaration, so it also works when a project stores it under another key
const getValueOfSetting = (settings: TableSettingsDeclaration, values: TableSettingsValues | undefined, setting: object): unknown => {
    const key = Object.keys(settings).find((settingKey) => settings[settingKey] === setting);
    return key && values ? values[key] : undefined;
};

export const isHighlightSetting = (setting: object) => setting === highlightSetting.highlighted;

export const isHighlighted = (settings: TableSettingsDeclaration, values: TableSettingsValues | undefined) =>
    getValueOfSetting(settings, values, highlightSetting.highlighted) === true;

export const isVisibilitySetting = (setting: object) => setting === visibilitySetting.visible;

export const hasVisibilitySetting = (settings: TableSettingsDeclaration) => Object.values(settings).some(isVisibilitySetting);

export const isHidden = (settings: TableSettingsDeclaration, values: TableSettingsValues | undefined) =>
    getValueOfSetting(settings, values, visibilitySetting.visible) === false;

type ColumnSize = (typeof columnWidthSetting.size.options)[number]["value"];

const columnWidths: Record<ColumnSize, { minWidth: number; flex: number }> = {
    extraSmall: { minWidth: 100, flex: 1 },
    small: { minWidth: 200, flex: 2 },
    standard: { minWidth: 300, flex: 3 },
    large: { minWidth: 400, flex: 4 },
    extraLarge: { minWidth: 500, flex: 5 },
};

const isColumnSize = (value: unknown): value is ColumnSize => typeof value === "string" && Object.keys(columnWidths).includes(value);

/**
 * A table without `columnWidthSetting` shows all columns as wide as a standard column.
 */
export const getColumnWidth = (columnSettings: TableSettingsDeclaration, column: TableSettingsValues) => {
    const size = getValueOfSetting(columnSettings, column, columnWidthSetting.size);
    return columnWidths[isColumnSize(size) ? size : "standard"];
};
