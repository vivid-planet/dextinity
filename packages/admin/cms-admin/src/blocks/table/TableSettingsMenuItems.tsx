import { RowActionsItem, RowActionsMenu } from "@dextinity/admin";
import { Add, Check, Invisible, Remove, Settings, Visible } from "@dextinity/admin-icons";
import { FormattedMessage } from "react-intl";

import type { TableSettingsDeclaration, TableSettingsValues } from "./createTableSettings";
import { isHighlightSetting, isVisibilitySetting } from "./defaultTableSettings";

type Props = {
    settings: TableSettingsDeclaration;
    values: TableSettingsValues;
    onChange: (key: string, value: unknown) => void;
    settingsOf: "row" | "column";
};

export const TableSettingsMenuItems = ({ settings, values, onChange, settingsOf }: Props) =>
    Object.entries(settings).map(([key, setting]) => {
        const value = values[key];

        if (isHighlightSetting(setting)) {
            const isHighlighted = value === true;

            return (
                <RowActionsItem key={key} icon={isHighlighted ? <Remove /> : <Add />} onClick={() => onChange(key, !isHighlighted)}>
                    {isHighlighted ? (
                        <FormattedMessage id="dextinity.tableBlock.removeHighlighting" defaultMessage="Remove highlighting" />
                    ) : settingsOf === "row" ? (
                        <FormattedMessage id="dextinity.tableBlock.highlightRow" defaultMessage="Highlight row" />
                    ) : (
                        <FormattedMessage id="dextinity.tableBlock.highlightColumn" defaultMessage="Highlight column" />
                    )}
                </RowActionsItem>
            );
        }

        if (isVisibilitySetting(setting)) {
            const isVisible = value !== false;

            return (
                <RowActionsItem key={key} icon={isVisible ? <Invisible /> : <Visible />} onClick={() => onChange(key, !isVisible)}>
                    {settingsOf === "row" ? (
                        isVisible ? (
                            <FormattedMessage id="dextinity.tableBlock.hideRow" defaultMessage="Hide row" />
                        ) : (
                            <FormattedMessage id="dextinity.tableBlock.showRow" defaultMessage="Show row" />
                        )
                    ) : isVisible ? (
                        <FormattedMessage id="dextinity.tableBlock.hideColumn" defaultMessage="Hide column" />
                    ) : (
                        <FormattedMessage id="dextinity.tableBlock.showColumn" defaultMessage="Show column" />
                    )}
                </RowActionsItem>
            );
        }

        if (setting.type === "checkbox") {
            const isChecked = value === true;

            return (
                <RowActionsItem
                    key={key}
                    icon={setting.icon ?? <CheckMark isChecked={isChecked} />}
                    endIcon={setting.icon && isChecked ? <Check /> : undefined}
                    onClick={() => onChange(key, !isChecked)}
                    componentsProps={{ menuItem: { role: "menuitemcheckbox", "aria-checked": isChecked } }}
                >
                    {setting.label}
                </RowActionsItem>
            );
        }

        if (setting.type === "multiSelect") {
            const selectedValues: unknown[] = Array.isArray(value) ? value : [];

            return (
                <RowActionsMenu key={key} text={setting.label} icon={setting.icon ?? <Settings />}>
                    {setting.options.map((option) => {
                        const isChecked = selectedValues.includes(option.value);

                        return (
                            <RowActionsItem
                                key={option.value}
                                icon={<CheckMark isChecked={isChecked} />}
                                onClick={() =>
                                    onChange(
                                        key,
                                        isChecked
                                            ? selectedValues.filter((selectedValue) => selectedValue !== option.value)
                                            : [...selectedValues, option.value],
                                    )
                                }
                                componentsProps={{ menuItem: { role: "menuitemcheckbox", "aria-checked": isChecked } }}
                            >
                                {option.label}
                            </RowActionsItem>
                        );
                    })}
                </RowActionsMenu>
            );
        }

        return (
            <RowActionsMenu key={key} text={setting.label} icon={setting.icon ?? <Settings />}>
                {setting.options.map((option) => (
                    <RowActionsItem
                        key={option.value}
                        onClick={() => onChange(key, option.value)}
                        componentsProps={{ menuItem: { selected: value === option.value } }}
                    >
                        {option.label}
                    </RowActionsItem>
                ))}
            </RowActionsMenu>
        );
    });

// Takes up the space of the icon when unchecked, so the label lines up with the labels of the other items
const CheckMark = ({ isChecked }: { isChecked: boolean }) => <Check sx={{ visibility: isChecked ? "visible" : "hidden" }} />;
