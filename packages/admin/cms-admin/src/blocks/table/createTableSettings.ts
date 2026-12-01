import type { ReactNode } from "react";

type TableSettingOption = {
    value: string;
    label: ReactNode;
};

type TableSetting = {
    label: ReactNode;
    /** The icon of the menu item, or of the submenu that lists the options. */
    icon?: ReactNode;
} & (
    | { type: "checkbox"; defaultValue: boolean }
    | { type: "select"; options: readonly TableSettingOption[]; defaultValue: string }
    | { type: "multiSelect"; options: readonly TableSettingOption[]; defaultValue: readonly string[] }
);

export type TableSettingsDeclaration = Record<string, TableSetting>;

export type TableSettingsValues = Record<string, unknown>;

// The table stores the settings next to these fields of a row or column
type ReservedTableSettingKeys = { id?: never; cellValues?: never; size?: never; highlighted?: never };

/**
 * Declares the settings of a table's rows or columns, shown in the row and column menus.
 * Pass the result as `rowSettings` or `columnSettings` to `createTableBlock`.
 * The API must declare the same settings with the same options and defaults.
 */
export function createTableSettings<const Settings extends TableSettingsDeclaration>(settings: Settings & ReservedTableSettingKeys): Settings {
    return settings;
}

const isValidTableSettingValue = (setting: TableSetting, value: unknown): boolean => {
    if (setting.type === "checkbox") {
        return typeof value === "boolean";
    }

    const isOption = (optionValue: unknown) => setting.options.some((option) => option.value === optionValue);

    if (setting.type === "multiSelect") {
        return Array.isArray(value) && value.every(isOption);
    }

    return isOption(value);
};

/**
 * Returns the values of the declared settings, with the default value of a setting that is missing or invalid,
 * e.g. in a row pasted from another table.
 */
export const getTableSettingsValues = (settings: TableSettingsDeclaration, values: TableSettingsValues = {}): TableSettingsValues =>
    Object.fromEntries(
        Object.entries(settings).map(([key, setting]) => [
            key,
            isValidTableSettingValue(setting, values[key])
                ? values[key]
                : Array.isArray(setting.defaultValue)
                  ? [...setting.defaultValue]
                  : setting.defaultValue,
        ]),
    );
