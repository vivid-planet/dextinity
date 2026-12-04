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

export type TableSetting = CheckboxTableSetting | SelectTableSetting;

export type TableSettingsDeclaration = Record<string, TableSetting>;

export type TableSettingsValuesRecord = Record<string, unknown>;

export function createTableSettings<const Settings extends TableSettingsDeclaration>(settings: Settings): Settings {
    return settings;
}

const isValidTableSettingValue = (setting: TableSetting, value: unknown): boolean => {
    if (setting.type === "checkbox") {
        return typeof value === "boolean";
    }

    return setting.options.some((option) => option.value === value);
};

/**
 * Returns the values of the declared settings, with the default value of a setting that is missing or invalid,
 * e.g. in a row pasted from another table.
 */
export const getTableSettingsValues = (settings: TableSettingsDeclaration, values: TableSettingsValuesRecord = {}): TableSettingsValuesRecord =>
    Object.fromEntries(
        Object.entries(settings).map(([key, setting]) => [key, isValidTableSettingValue(setting, values[key]) ? values[key] : setting.defaultValue]),
    );
