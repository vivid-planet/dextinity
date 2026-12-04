import { IsBoolean, IsIn } from "class-validator";

import { BlockField } from "../decorators/field";

type TableSetting = { type: "checkbox"; defaultValue: boolean } | { type: "select"; options: readonly string[]; defaultValue: string };

export type TableSettingsDeclaration = Record<string, TableSetting>;

export function createTableSettings<const Settings extends TableSettingsDeclaration>(settings: Settings): Settings {
    return settings;
}

export const columnWidthSetting = createTableSettings({
    size: { type: "select", options: ["extraSmall", "small", "standard", "large", "extraLarge"], defaultValue: "standard" },
});

export const highlightSetting = createTableSettings({
    highlighted: { type: "checkbox", defaultValue: false },
});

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
        blockField(inputClass.prototype, key);
        getInputValidator(setting)(inputClass.prototype, key);
    }
}
