import { Expose, Transform } from "class-transformer";
import { IsArray, IsBoolean, IsIn } from "class-validator";

import { IsUndefinable } from "../../common/validators/is-undefinable";
import { BlockField } from "../decorators/field";

type TableSetting =
    | { type: "checkbox"; defaultValue: boolean }
    | { type: "select"; options: readonly string[]; defaultValue: string }
    | { type: "multiSelect"; options: readonly string[]; defaultValue: readonly string[] };

export type TableSettingsDeclaration = Record<string, TableSetting>;

// The table stores the settings next to these fields of a row or column
const reservedTableSettingKeys = ["id", "cellValues"] as const;

type ReservedTableSettingKeys = { [Key in (typeof reservedTableSettingKeys)[number]]?: never };

/**
 * Declares the settings of a table's rows or columns, e.g. `{ thickBorders: { type: "checkbox", defaultValue: false } }`.
 * Pass the result as `rowSettings` or `columnSettings` to `createTableBlock`.
 */
export function createTableSettings<const Settings extends TableSettingsDeclaration>(settings: Settings & ReservedTableSettingKeys): Settings {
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
 * Lets the editor hide a row or column. The API outputs a hidden row or column, and its cells, only with `includeInvisibleContent`.
 * Not part of the default settings: add it to the row or column settings of a table.
 */
export const visibilitySetting = createTableSettings({
    visible: { type: "checkbox", defaultValue: true },
});

// Recognizes a library setting by its declaration, so it also works when a project stores it under another key
export const getKeyOfTableSetting = (settings: TableSettingsDeclaration, setting: TableSetting): string | undefined =>
    Object.keys(settings).find((key) => settings[key] === setting);

export function assertNoReservedTableSettingKeys(settings: TableSettingsDeclaration): void {
    const reservedKeys = Object.keys(settings).filter((key) => (reservedTableSettingKeys as readonly string[]).includes(key));

    if (reservedKeys.length > 0) {
        throw new Error(`The table settings must not use the reserved keys ${reservedKeys.map((key) => `"${key}"`).join(", ")}`);
    }
}

// Hiding works only with the exported setting, so a look-alike `visible` checkbox must not let an editor believe that content is hidden
export function assertVisibleKeyIsVisibilitySetting(settings: TableSettingsDeclaration): void {
    if (settings.visible !== undefined && settings.visible !== visibilitySetting.visible) {
        throw new Error(
            'The table setting "visible" must be the `visibilitySetting` of @dextinity/cms-api, because only this setting hides rows and columns',
        );
    }
}

const isValidTableSettingValue = (setting: TableSetting, value: unknown): boolean => {
    if (setting.type === "checkbox") {
        return typeof value === "boolean";
    }

    if (setting.type === "multiSelect") {
        return Array.isArray(value) && value.every((item) => setting.options.includes(item));
    }

    return typeof value === "string" && setting.options.includes(value);
};

const getValidTableSettingValue = (setting: TableSetting, value: unknown): unknown => {
    if (isValidTableSettingValue(setting, value)) {
        return value;
    }

    return Array.isArray(setting.defaultValue) ? [...setting.defaultValue] : setting.defaultValue;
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

const getBlockField = (setting: TableSetting): PropertyDecorator => {
    if (setting.type === "checkbox") {
        return BlockField({ type: "boolean" });
    }

    if (setting.type === "multiSelect") {
        return BlockField({ type: "enum", enum: [...setting.options], array: true });
    }

    return BlockField({ type: "enum", enum: [...setting.options] });
};

/**
 * Adds the settings as fields to the data and input classes of a row or column.
 * Loaded data gets the default value of a setting that is missing or invalid, e.g. because an option was removed.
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
        // Without `@Expose()`, the transformation doesn't run for a setting that is missing in the data
        Expose()(dataClass.prototype, key);
        Transform(({ value }) => getValidTableSettingValue(setting, value), { toClassOnly: true })(dataClass.prototype, key);

        for (const decorator of [blockField, IsUndefinable(), ...getInputValidators(setting)]) {
            decorator(inputClass.prototype, key);
        }
    }
}

export const pickTableFields = (value: unknown, fieldNames: string[]): unknown => {
    if (value === null || typeof value !== "object") {
        return value;
    }

    return Object.fromEntries(Object.entries(value).filter(([key]) => fieldNames.includes(key)));
};
