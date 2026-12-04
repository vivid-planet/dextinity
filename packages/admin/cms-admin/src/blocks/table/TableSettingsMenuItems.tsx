import { RowActionsItem, RowActionsMenu } from "@dextinity/admin";
import { Settings } from "@dextinity/admin-icons";

import type { TableSetting, TableSettingsDeclaration, TableSettingsValuesRecord, TableSettingTarget } from "./createTableSettings";

type Props = {
    settings: TableSettingsDeclaration;
    values: TableSettingsValuesRecord;
    onChange: (key: string, value: unknown) => void;
    target: TableSettingTarget;
};

export const TableSettingsMenuItems = ({ settings, values, onChange, target }: Props) =>
    Object.entries(settings).map(([key, setting]) => (
        <TableSettingMenuItem key={key} setting={setting} value={values[key]} onChange={(value) => onChange(key, value)} target={target} />
    ));

type TableSettingMenuItemProps<Setting extends TableSetting> = {
    setting: Setting;
    value: unknown;
    onChange: (value: unknown) => void;
    target: TableSettingTarget;
};

const TableSettingMenuItem = ({ setting, ...props }: TableSettingMenuItemProps<TableSetting>) => {
    if (setting.type === "checkbox") {
        return <CheckboxSettingMenuItem setting={setting} {...props} />;
    }

    return <SelectSettingMenu setting={setting} {...props} />;
};

type CheckboxTableSetting = Extract<TableSetting, { type: "checkbox" }>;

const CheckboxSettingMenuItem = ({ setting, value, onChange, target }: TableSettingMenuItemProps<CheckboxTableSetting>) => {
    const isChecked = value === true;
    const toggleState = { isChecked, target };
    const icon = typeof setting.icon === "function" ? setting.icon(toggleState) : setting.icon;

    return (
        <RowActionsItem icon={icon} onClick={() => onChange(!isChecked)}>
            {setting.label(toggleState)}
        </RowActionsItem>
    );
};

type SelectTableSetting = Extract<TableSetting, { type: "select" }>;

const SelectSettingMenu = ({ setting, value, onChange }: TableSettingMenuItemProps<SelectTableSetting>) => (
    <RowActionsMenu text={setting.label} icon={setting.icon ?? <Settings />}>
        {setting.options.map((option) => {
            const isSelected = value === option.value;

            return (
                <RowActionsItem
                    key={option.value}
                    onClick={() => onChange(option.value)}
                    componentsProps={{ menuItem: { selected: isSelected, role: "menuitemradio", "aria-checked": isSelected } }}
                >
                    {option.label}
                </RowActionsItem>
            );
        })}
    </RowActionsMenu>
);
