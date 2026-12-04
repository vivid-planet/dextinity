import { Expose, Transform } from "class-transformer";
import { IsArray, IsBoolean, IsIn } from "class-validator";

import { BlockField } from "../decorators/field";

type TableSetting =
    | { type: "checkbox"; defaultValue: boolean }
    | { type: "select"; options: readonly string[]; defaultValue: string }
    | { type: "multiSelect"; options: readonly string[]; defaultValue: readonly string[] };

export type TableSettingsDeclaration = Record<string, TableSetting>;

type TableSettingValue<Setting extends TableSetting> = Setting extends { type: "checkbox" }
    ? boolean
    : Setting extends { type: "select"; options: readonly (infer Option)[] }
      ? Option
      : Setting extends { type: "multiSelect"; options: readonly (infer Option)[] }
        ? Option[]
        : never;

/**
 * The values that a row or column stores for its settings, e.g. `TableSettingsValues<typeof rowSettings>`.
 */
export type TableSettingsValues<Settings extends TableSettingsDeclaration> = { [Key in keyof Settings]: TableSettingValue<Settings[Key]> };

const reservedTableSettingKeys: readonly string[] = ["id", "cellValues"];

type ReservedTableSettingKeys = { id?: never; cellValues?: never };

type DefaultValuesOfOptions<Settings extends TableSettingsDeclaration> = {
    [Key in keyof Settings]: Settings[Key] extends { type: "select" | "multiSelect" }
        ? { defaultValue: Readonly<TableSettingValue<Settings[Key]>> }
        : unknown;
};

/**
 * Declares the settings of a table's rows or columns, e.g. `{ thickBorders: { type: "checkbox", defaultValue: false } }`.
 * Pass the result as `rowSettings` or `columnSettings` to `createTableBlock`.
 */
export function createTableSettings<const Settings extends TableSettingsDeclaration>(
    settings: Settings & ReservedTableSettingKeys & NoInfer<DefaultValuesOfOptions<Settings>>,
): Settings {
    return settings;
}

/**
 * Lets the editor choose the width of a column. Part of the column settings of a table without own `columnSettings`.
 */
export const columnWidthSetting = createTableSettings({
    size: { type: "select", options: ["extraSmall", "small", "standard", "large", "extraLarge"], defaultValue: "standard" },
});

/**
 * Lets the editor highlight a row or column. Part of the row and column settings of a table without own settings.
 */
export const highlightSetting = createTableSettings({
    highlighted: { type: "checkbox", defaultValue: false },
});

/**
 * Lets the editor hide a row or column. Not part of the default settings.
 * The API outputs a hidden row or column, and the cells in it, only with `includeInvisibleContent`, e.g. for the preview in the admin.
 */
export const visibilitySetting = createTableSettings({
    visible: { type: "checkbox", defaultValue: true },
});

const getOptions = (setting: TableSetting): readonly string[] => (setting.type === "checkbox" ? [] : setting.options);

const isSameTableSetting = (setting: TableSetting, otherSetting: TableSetting) =>
    setting.type === otherSetting.type &&
    JSON.stringify(setting.defaultValue) === JSON.stringify(otherSetting.defaultValue) &&
    JSON.stringify(getOptions(setting)) === JSON.stringify(getOptions(otherSetting));

const builtInTableSettings: Record<string, { name: string; isAllowed: (setting: TableSetting) => boolean }> = {
    size: { name: "columnWidthSetting", isAllowed: (setting) => isSameTableSetting(setting, columnWidthSetting.size) },
    highlighted: { name: "highlightSetting", isAllowed: (setting) => isSameTableSetting(setting, highlightSetting.highlighted) },
    // Any setting under this key hides content from the public site, so only the exported setting is allowed, not a look-alike
    visible: { name: "visibilitySetting", isAllowed: (setting) => setting === visibilitySetting.visible },
};

const isValidTableSettingValue = (setting: TableSetting, value: unknown): boolean => {
    if (setting.type === "checkbox") {
        return typeof value === "boolean";
    }

    if (setting.type === "multiSelect") {
        return Array.isArray(value) && value.every((item) => setting.options.includes(item));
    }

    return typeof value === "string" && setting.options.includes(value);
};

export function assertValidTableSettings(settings: TableSettingsDeclaration): void {
    for (const [key, setting] of Object.entries(settings)) {
        if (reservedTableSettingKeys.includes(key)) {
            throw new Error(`The table settings must not use the reserved key "${key}"`);
        }

        if (!isValidTableSettingValue(setting, setting.defaultValue)) {
            throw new Error(`The default value of the table setting "${key}" must be one of its options`);
        }

        const builtInSetting = builtInTableSettings[key];
        if (builtInSetting && !builtInSetting.isAllowed(setting)) {
            throw new Error(
                `The table setting "${key}" is reserved for \`${builtInSetting.name}\`. Spread \`${builtInSetting.name}\` or use another key`,
            );
        }
    }
}

const getValidTableSettingValue = (setting: TableSetting, value: unknown): unknown => {
    // Keeps the other selected options when a project removes one option
    if (setting.type === "multiSelect" && Array.isArray(value)) {
        return value.filter((item) => setting.options.includes(item));
    }

    if (isValidTableSettingValue(setting, value)) {
        return value;
    }

    return Array.isArray(setting.defaultValue) ? [...setting.defaultValue] : setting.defaultValue;
};

const getBlockField = (setting: TableSetting): PropertyDecorator => {
    if (setting.type === "checkbox") {
        return BlockField({ type: "boolean" });
    }

    if (setting.type === "multiSelect") {
        return BlockField({ type: "enum", enum: [...setting.options], array: true });
    }

    return BlockField({ type: "enum", enum: [...setting.options] });
};

const getInputValidators = (setting: TableSetting): PropertyDecorator[] => {
    if (setting.type === "checkbox") {
        return [IsBoolean()];
    }

    if (setting.type === "multiSelect") {
        return [IsArray(), IsIn([...setting.options], { each: true })];
    }

    return [IsIn([...setting.options])];
};

/**
 * Adds the settings as fields to the data and input classes of a row or column.
 * Loaded data gets the default value of a setting that is missing or invalid, e.g. because a project added the setting or removed an option.
 */
export function addTableSettingFields({
    settings,
    dataClass,
    inputClass,
}: {
    settings: TableSettingsDeclaration;
    dataClass: { prototype: object };
    inputClass: { prototype: object };
}): void {
    for (const [key, setting] of Object.entries(settings)) {
        const blockField = getBlockField(setting);

        blockField(dataClass.prototype, key);
        // Without `@Expose()`, class-transformer doesn't run the transformation for a setting that is missing in the data
        Expose()(dataClass.prototype, key);
        Transform(({ value }) => getValidTableSettingValue(setting, value), { toClassOnly: true })(dataClass.prototype, key);

        for (const decorator of [blockField, ...getInputValidators(setting)]) {
            decorator(inputClass.prototype, key);
        }
    }
}

export const pickTableFields = (value: unknown, fieldNames: readonly string[]): unknown => {
    if (value === null || typeof value !== "object") {
        return value;
    }

    return Object.fromEntries(Object.entries(value).filter(([key]) => fieldNames.includes(key)));
};
