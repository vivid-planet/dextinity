import { useSyncExternalStore } from "react";

import { Field } from "../../../../components/field/Field";
import { Icon } from "../../../../components/icon/Icon";
import { Panel } from "../../../../components/panel/Panel";
import { RadioGroup } from "../../../../components/radioGroup/RadioGroup";
import { Select } from "../../../../components/select/Select";
import { Switch } from "../../../../components/switch/Switch";
import {
    accessibilityOptions,
    accessibilitySettings,
    appearanceOptions,
    clockSetting,
    colorSchemeSetting,
    dateFormatSetting,
    densityOptions,
    densitySetting,
    interfaceLanguageSetting,
    startPageSetting,
    timeZoneSetting,
} from "../../../pageTypes/userSettings";
import styles from "./account.module.scss";
import { SettingReachControl } from "./SettingReachControl";

const appearanceDescriptions: Record<string, string> = {
    light: "Bright surfaces for daylight.",
    dark: "Easy on the eyes in dim light.",
    "high-contrast": "Strong lines and text.",
    system: "Follows your device: dark at night.",
};

const densityDescriptions: Record<string, string> = {
    comfortable: "More room, larger targets for touch.",
    standard: "Balanced for most work.",
    compact: "More rows on the screen.",
};

const dateFormats = { medium: "15 Dec 2026", numeric: "15.12.2026", iso: "2026-12-15" };
const times = { "24": "14:30", "12": "2:30 pm" };

function settingOptions(setting: { options: { value: string; title: string }[] }) {
    return setting.options.map((option) => ({ value: option.value, label: option.title }));
}

function useMediaQuery(query: string | undefined) {
    return useSyncExternalStore(
        (onChange) => {
            if (query == null) {
                return () => undefined;
            }
            const mediaQuery = window.matchMedia(query);
            mediaQuery.addEventListener("change", onChange);
            return () => mediaQuery.removeEventListener("change", onChange);
        },
        () => (query != null ? window.matchMedia(query).matches : false),
        () => false,
    );
}

function AccessibilityRow({ option }: { option: (typeof accessibilityOptions)[number] }) {
    const setting = accessibilitySettings[option.key];
    const value = setting.useValue();
    const isOnForDevice = useMediaQuery(option.deviceQuery?.query);
    return (
        <li className={styles.settingRow}>
            <span className={styles.settingIcon}>
                <Icon name={option.icon} />
            </span>
            <Switch
                className={styles.settingSwitch}
                checked={isOnForDevice || value === "on"}
                disabled={isOnForDevice}
                onChange={(checked) => setting.store(checked ? "on" : "off")}
                description={isOnForDevice ? option.deviceQuery?.reason : option.description}
            >
                {option.label}
            </Switch>
        </li>
    );
}

/** The settings of the user's own CMS. Each group says whether it follows the user to every device or stays on this one. */
export function AccountPreferences() {
    const appearance = colorSchemeSetting.useValue();
    const density = densitySetting.useValue();
    const language = interfaceLanguageSetting.useValue();
    const timeZone = timeZoneSetting.useValue();
    const dateFormat = dateFormatSetting.useValue();
    const clock = clockSetting.useValue();
    const startPage = startPageSetting.useValue();
    const timeZoneLabel = timeZoneSetting.options.find((option) => option.value === timeZone)?.title ?? timeZone;

    return (
        <div className={styles.sections}>
            <Panel
                title="Appearance"
                description="Applies right away, also in the user menu."
                actions={<SettingReachControl setting="appearance" label="appearance" />}
            >
                <RadioGroup
                    name="appearance"
                    aria-label="Appearance"
                    variant="card"
                    orientation="horizontal"
                    value={appearance}
                    onChange={(value) => colorSchemeSetting.storeForFrame(value)}
                    options={appearanceOptions.map((option) => ({
                        value: option.value,
                        label: (
                            <span className={styles.optionLabel}>
                                <Icon name={option.icon} /> {option.label}
                            </span>
                        ),
                        description: appearanceDescriptions[option.value],
                    }))}
                />
            </Panel>
            <Panel title="Density" description="How much fits on the screen." actions={<SettingReachControl setting="density" label="density" />}>
                <RadioGroup
                    name="density"
                    aria-label="Density"
                    variant="card"
                    orientation="horizontal"
                    value={density}
                    onChange={(value) => densitySetting.storeForFrame(value)}
                    options={densityOptions.map((option) => ({
                        value: option.value,
                        label: (
                            <span className={styles.optionLabel}>
                                <Icon name={option.icon} /> {option.label}
                            </span>
                        ),
                        description: densityDescriptions[option.value],
                    }))}
                />
            </Panel>
            <Panel
                title="Accessibility"
                description="Makes the CMS easier to read and use. Applies right away."
                actions={<SettingReachControl setting="accessibility" label="accessibility settings" />}
            >
                <ul className={styles.settingList}>
                    {accessibilityOptions.map((option) => (
                        <AccessibilityRow key={option.key} option={option} />
                    ))}
                </ul>
            </Panel>
            <Panel
                title="Language and region"
                description="The language of the CMS itself; the language of the content is set by the scope."
                actions={<SettingReachControl setting="language" label="language and region" />}
            >
                <div className={styles.formGrid}>
                    <Field label="Language">
                        <Select
                            name="interface-language"
                            value={language}
                            onChange={(value) => interfaceLanguageSetting.store(value)}
                            options={settingOptions(interfaceLanguageSetting)}
                        />
                    </Field>
                    <Field label="Time zone" description="For scheduled publishing and every time the CMS shows.">
                        <Select
                            name="time-zone"
                            value={timeZone}
                            onChange={(value) => timeZoneSetting.store(value)}
                            options={settingOptions(timeZoneSetting)}
                        />
                    </Field>
                    <Field label="Dates" layout="group">
                        <RadioGroup
                            name="date-format"
                            value={dateFormat}
                            onChange={(value) => dateFormatSetting.store(value)}
                            options={settingOptions(dateFormatSetting)}
                        />
                    </Field>
                    <Field label="Times" layout="group">
                        <RadioGroup
                            name="clock"
                            value={clock}
                            onChange={(value) => clockSetting.store(value)}
                            options={settingOptions(clockSetting)}
                        />
                    </Field>
                </div>
                <p className={styles.preview}>
                    <Icon name="calendar" />
                    <span>
                        A page scheduled for next Tuesday shows as{" "}
                        <strong>
                            {dateFormats[dateFormat]}, {times[clock]}
                        </strong>{" "}
                        ({timeZoneLabel}).
                    </span>
                </p>
            </Panel>
            <Panel
                title="Start page"
                description="What opens after you sign in."
                actions={<SettingReachControl setting="startPage" label="start page" />}
            >
                <div className={styles.narrow}>
                    <Select
                        name="start-page"
                        aria-label="Start page"
                        value={startPage}
                        onChange={(value) => startPageSetting.store(value)}
                        options={settingOptions(startPageSetting)}
                    />
                </div>
            </Panel>
        </div>
    );
}
