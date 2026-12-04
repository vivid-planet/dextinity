import { RowActionsItem, RowActionsMenu } from "@dextinity/admin";
import { Check, Settings } from "@dextinity/admin-icons";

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

    if (setting.type === "multiSelect") {
        return <MultiSelectSettingMenu setting={setting} {...props} />;
    }

    return <SelectSettingMenu setting={setting} {...props} />;
};

type CheckboxTableSetting = Extract<TableSetting, { type: "checkbox" }>;

const CheckboxSettingMenuItem = ({ setting, value, onChange, target }: TableSettingMenuItemProps<CheckboxTableSetting>) => {
    const isChecked = value === true;
    const toggleState = { isChecked, target };
    const icon = typeof setting.icon === "function" ? setting.icon(toggleState) : setting.icon;
    const toggle = () => onChange(!isChecked);

    if (typeof setting.label === "function") {
        return (
            <RowActionsItem icon={icon} onClick={toggle}>
                {setting.label(toggleState)}
            </RowActionsItem>
        );
    }

    return (
        <RowActionsItem
            icon={icon ?? <CheckMark isChecked={isChecked} />}
            endIcon={icon && isChecked ? <Check /> : undefined}
            onClick={toggle}
            componentsProps={{ menuItem: { role: "menuitemcheckbox", "aria-checked": isChecked } }}
        >
            {setting.label}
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

type MultiSelectTableSetting = Extract<TableSetting, { type: "multiSelect" }>;

const MultiSelectSettingMenu = ({ setting, value, onChange }: TableSettingMenuItemProps<MultiSelectTableSetting>) => {
    const selectedValues: unknown[] = Array.isArray(value) ? value : [];

    const toggleOption = (optionValue: string) =>
        onChange(
            selectedValues.includes(optionValue)
                ? selectedValues.filter((selectedValue) => selectedValue !== optionValue)
                : [...selectedValues, optionValue],
        );

    return (
        <RowActionsMenu text={setting.label} icon={setting.icon ?? <Settings />}>
            {setting.options.map((option) => {
                const isChecked = selectedValues.includes(option.value);

                return (
                    <RowActionsItem
                        key={option.value}
                        icon={<CheckMark isChecked={isChecked} />}
                        onClick={() => toggleOption(option.value)}
                        componentsProps={{ menuItem: { role: "menuitemcheckbox", "aria-checked": isChecked } }}
                    >
                        {option.label}
                    </RowActionsItem>
                );
            })}
        </RowActionsMenu>
    );
};

// Takes up the space of the icon when unchecked, so the label lines up with the labels of the other items
const CheckMark = ({ isChecked }: { isChecked: boolean }) => <Check sx={{ visibility: isChecked ? "visible" : "hidden" }} />;
