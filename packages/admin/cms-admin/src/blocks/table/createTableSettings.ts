import type { ReactNode } from "react";

export type TableSettingTarget = "row" | "column";

type TableSettingToggleState = {
    isChecked: boolean;
    target: TableSettingTarget;
};

type TableSettingOption = {
    value: string;
    label: ReactNode;
};

type CheckboxTableSetting = {
    type: "checkbox";
    /** A function shows the setting as an action whose text changes with the value, e.g. "Highlight row" and "Remove highlighting". */
    label: ReactNode | ((state: TableSettingToggleState) => ReactNode);
    icon?: ReactNode | ((state: TableSettingToggleState) => ReactNode);
    defaultValue: boolean;
};

type SelectTableSetting = {
    type: "select";
    label: ReactNode;
    /** The icon of the submenu that lists the options. */
    icon?: ReactNode;
    options: readonly TableSettingOption[];
    defaultValue: string;
};

type MultiSelectTableSetting = {
    type: "multiSelect";
    label: ReactNode;
    /** The icon of the submenu that lists the options. */
    icon?: ReactNode;
    options: readonly TableSettingOption[];
    defaultValue: readonly string[];
};

export type TableSetting = CheckboxTableSetting | SelectTableSetting | MultiSelectTableSetting;

export type TableSettingsDeclaration = Record<string, TableSetting>;

type TableSettingValue<Setting extends TableSetting> = Setting extends { type: "checkbox" }
    ? boolean
    : Setting extends { type: "select"; options: readonly { value: infer Value }[] }
      ? Value
      : Setting extends { type: "multiSelect"; options: readonly { value: infer Value }[] }
        ? Value[]
        : never;

/**
 * The values that a row or column stores for its settings, e.g. `TableSettingsValues<typeof rowSettings>`.
 */
export type TableSettingsValues<Settings extends TableSettingsDeclaration> = { [Key in keyof Settings]: TableSettingValue<Settings[Key]> };

export type TableSettingsValuesRecord = Record<string, unknown>;

type ReservedTableSettingKeys = { id?: never; cellValues?: never };

type DefaultValuesOfOptions<Settings extends TableSettingsDeclaration> = {
    [Key in keyof Settings]: Settings[Key] extends { type: "select" | "multiSelect" }
        ? { defaultValue: Readonly<TableSettingValue<Settings[Key]>> }
        : unknown;
};

/**
 * Declares the settings of a table's rows or columns, shown in the row and column menus.
 * Pass the result as `rowSettings` or `columnSettings` to `createTableBlock`.
 * The API must declare the same settings with the same options and defaults.
 */
export function createTableSettings<const Settings extends TableSettingsDeclaration>(
    settings: Settings & ReservedTableSettingKeys & NoInfer<DefaultValuesOfOptions<Settings>>,
): Settings {
    return settings;
}

const isOptionOf = (setting: SelectTableSetting | MultiSelectTableSetting, value: unknown) =>
    setting.options.some((option) => option.value === value);

export const isValidTableSettingValue = (setting: TableSetting, value: unknown): boolean => {
    if (setting.type === "checkbox") {
        return typeof value === "boolean";
    }

    if (setting.type === "multiSelect") {
        return Array.isArray(value) && value.every((item) => isOptionOf(setting, item));
    }

    return isOptionOf(setting, value);
};

const getValidTableSettingValue = (setting: TableSetting, value: unknown): unknown => {
    // Keeps the other selected options when a project removes one option
    if (setting.type === "multiSelect" && Array.isArray(value)) {
        return value.filter((item) => isOptionOf(setting, item));
    }

    if (isValidTableSettingValue(setting, value)) {
        return value;
    }

    return Array.isArray(setting.defaultValue) ? [...setting.defaultValue] : setting.defaultValue;
};

/**
 * Returns the values of the declared settings, with the default value of a setting that is missing or invalid,
 * e.g. in a row pasted from another table.
 */
export const getTableSettingsValues = (settings: TableSettingsDeclaration, values: TableSettingsValuesRecord = {}): TableSettingsValuesRecord =>
    Object.fromEntries(Object.entries(settings).map(([key, setting]) => [key, getValidTableSettingValue(setting, values[key])]));

export const hasValidTableSettingsValues = <Settings extends TableSettingsDeclaration>(
    settings: Settings,
    values: TableSettingsValuesRecord,
): values is TableSettingsValuesRecord & TableSettingsValues<Settings> =>
    Object.entries(settings).every(([key, setting]) => isValidTableSettingValue(setting, values[key]));
