import { Expose, Transform } from "class-transformer";
import { IsBoolean, IsIn } from "class-validator";

import { BlockField } from "../decorators/field";

type TableSetting = { type: "checkbox"; defaultValue: boolean } | { type: "select"; options: readonly string[]; defaultValue: string };

export type TableSettingsDeclaration = Record<string, TableSetting>;

type TableSettingValue<Setting extends TableSetting> = Setting extends { type: "checkbox" }
    ? boolean
    : Setting extends { type: "select"; options: readonly (infer Option)[] }
      ? Option
      : never;

/**
 * The values that a row or column stores for its settings, e.g. `TableSettingsValues<typeof rowSettings>`.
 */
export type TableSettingsValues<Settings extends TableSettingsDeclaration> = { [Key in keyof Settings]: TableSettingValue<Settings[Key]> };

const reservedTableSettingKeys: readonly string[] = ["id", "cellValues"];

type ReservedTableSettingKeys = { id?: never; cellValues?: never };

type DefaultValuesOfOptions<Settings extends TableSettingsDeclaration> = {
    [Key in keyof Settings]: Settings[Key] extends { type: "select" } ? { defaultValue: TableSettingValue<Settings[Key]> } : unknown;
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

const isValidTableSettingValue = (setting: TableSetting, value: unknown): boolean => {
    if (setting.type === "checkbox") {
        return typeof value === "boolean";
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

        // Any setting under this key hides content from the public site, so only the exported setting is allowed, not a look-alike
        if (key === "visible" && setting !== visibilitySetting.visible) {
            throw new Error('The table setting "visible" is reserved for `visibilitySetting`. Spread `visibilitySetting` or use another key');
        }
    }
}

const getValidTableSettingValue = (setting: TableSetting, value: unknown): unknown =>
    isValidTableSettingValue(setting, value) ? value : setting.defaultValue;

const getBlockField = (setting: TableSetting): PropertyDecorator => {
    if (setting.type === "checkbox") {
        return BlockField({ type: "boolean" });
    }

    return BlockField({ type: "enum", enum: [...setting.options] });
};

const getInputValidator = (setting: TableSetting): PropertyDecorator => {
    if (setting.type === "checkbox") {
        return IsBoolean();
    }

    return IsIn([...setting.options]);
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

        blockField(inputClass.prototype, key);
        getInputValidator(setting)(inputClass.prototype, key);
    }
}
