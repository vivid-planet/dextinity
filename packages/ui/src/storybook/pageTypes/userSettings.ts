import type { IconName } from "../../components/icon/iconRegistry";
import type { KeyboardShortcutListItem } from "../../components/keyboardShortcutList/KeyboardShortcutList";
import type { ThemeColorScheme, ThemeDensity } from "../../theme/types";
import { colorSchemeSetting } from "../colorScheme";
import { densitySetting } from "../density";
import { createToolbarSetting } from "../toolbarSetting";

/** The user settings that the user menu and the account page share; they change the prototype's look right away. */
export const appearanceOptions: { value: ThemeColorScheme | "system"; label: string; icon: IconName }[] = [
    { value: "light", label: "Light", icon: "sun" },
    { value: "dark", label: "Dark", icon: "moon" },
    { value: "high-contrast", label: "High contrast", icon: "contrast" },
    { value: "system", label: "Automatic", icon: "clock" },
];

export const densityOptions: { value: ThemeDensity; label: string; icon: IconName }[] = [
    { value: "comfortable", label: "Comfortable", icon: "density-comfortable" },
    { value: "standard", label: "Standard", icon: "density-standard" },
    { value: "compact", label: "Compact", icon: "density-compact" },
];

export const interfaceLanguageSetting = createToolbarSetting<"en" | "de" | "fr">({
    storageKey: "dextinity-ui-prototype-interface-language",
    titles: { en: "English", de: "Deutsch", fr: "Français" },
    defaultValue: "en",
});

export { colorSchemeSetting, densitySetting };

export const appVersion = { version: "10.17.0", date: "24 Nov 2026" };

export const identityProvider = { label: "Zitadel", href: "https://login.pixelwerk.example/ui/console/users/me" };

export const documentationHref = "https://docs.dextinity.example";

export const keyboardShortcutGroups: { label: string; keyboardShortcuts: KeyboardShortcutListItem[] }[] = [
    {
        label: "Everywhere",
        keyboardShortcuts: [
            { keyboardShortcut: "mod+k", description: "Search, jump to a page, or run a command" },
            { keyboardShortcut: "mod+j", description: "Show or hide the AI assistant" },
            { keyboardShortcut: "mod+b", description: "Collapse or expand the navigation" },
            { keyboardShortcut: "?", description: "Show the keyboard shortcuts" },
        ],
    },
    {
        label: "Lists",
        keyboardShortcuts: [
            { keyboardShortcut: ["ArrowUp", "ArrowDown"], description: "Move between rows" },
            { keyboardShortcut: "Enter", description: "Open the row" },
            { keyboardShortcut: "mod+a", description: "Select all rows" },
            { keys: ["⇧", "Click"], description: "Select a range of rows" },
        ],
    },
    {
        label: "Editing",
        keyboardShortcuts: [
            { keyboardShortcut: "mod+s", description: "Save" },
            { keyboardShortcut: "mod+z", description: "Undo" },
            { keyboardShortcut: "mod+shift+z", description: "Redo" },
            { keyboardShortcut: "mod+shift+p", description: "Preview the page" },
        ],
    },
];

function booleanSetting(storageKey: string) {
    return createToolbarSetting<"on" | "off">({ storageKey, titles: { on: "On", off: "Off" }, defaultValue: "off" });
}

/** Accessibility needs that go beyond the theme; `useAccessibilitySettings` applies them to the whole page. */
export const accessibilitySettings = {
    reduceMotion: booleanSetting("dextinity-ui-prototype-reduce-motion"),
    underlineLinks: booleanSetting("dextinity-ui-prototype-underline-links"),
    largerText: booleanSetting("dextinity-ui-prototype-larger-text"),
    alwaysShowFocus: booleanSetting("dextinity-ui-prototype-always-show-focus"),
};

export const accessibilityOptions: {
    key: keyof typeof accessibilitySettings;
    label: string;
    description: string;
    icon: IconName;
    /** The device's own setting that already asks for this; the option is then on and can't be turned off here. */
    deviceQuery?: { query: string; reason: string };
}[] = [
    { key: "largerText", label: "Larger text", description: "Shows text and controls about 12% larger.", icon: "heading" },
    { key: "underlineLinks", label: "Underline links", description: "Marks links in texts with a line, not only with color.", icon: "link" },
    {
        key: "alwaysShowFocus",
        label: "Show focus after clicks",
        description: "Keeps the frame around the active element also when you use the mouse, not only the keyboard.",
        icon: "select",
    },
    {
        key: "reduceMotion",
        label: "Reduce motion",
        description: "Opens menus, panels, and dialogs without animation.",
        icon: "pause",
        deviceQuery: { query: "(prefers-reduced-motion: reduce)", reason: "On, because your device asks for less motion." },
    },
];

export const startPageSetting = createToolbarSetting<"dashboard" | "page-tree" | "news" | "last">({
    storageKey: "dextinity-ui-prototype-start-page",
    titles: { dashboard: "Overview", "page-tree": "Page tree", news: "News", last: "The page I had open last" },
    defaultValue: "dashboard",
});

export const timeZoneSetting = createToolbarSetting<"Europe/Vienna" | "Europe/Berlin" | "Europe/Zurich" | "Europe/London" | "America/New_York">({
    storageKey: "dextinity-ui-prototype-time-zone",
    titles: {
        "Europe/Vienna": "Vienna (CET)",
        "Europe/Berlin": "Berlin (CET)",
        "Europe/Zurich": "Zurich (CET)",
        "Europe/London": "London (GMT)",
        "America/New_York": "New York (EST)",
    },
    defaultValue: "Europe/Vienna",
});

export const dateFormatSetting = createToolbarSetting<"medium" | "numeric" | "iso">({
    storageKey: "dextinity-ui-prototype-date-format",
    titles: { medium: "15 Dec 2026", numeric: "15.12.2026", iso: "2026-12-15" },
    defaultValue: "medium",
});

export const clockSetting = createToolbarSetting<"24" | "12">({
    storageKey: "dextinity-ui-prototype-clock",
    titles: { "24": "24 hours (14:30)", "12": "12 hours (2:30 pm)" },
    defaultValue: "24",
});

/** Where a setting applies: everywhere the user signs in, or only on this device, e.g. the density of a small laptop. */
export type SettingReach = "everywhere" | "device";

function reachSetting(storageKey: string, defaultValue: SettingReach) {
    return createToolbarSetting<SettingReach>({ storageKey, titles: { everywhere: "All devices", device: "This device" }, defaultValue });
}

export const settingReach = {
    appearance: reachSetting("dextinity-ui-prototype-reach-appearance", "device"),
    density: reachSetting("dextinity-ui-prototype-reach-density", "device"),
    accessibility: reachSetting("dextinity-ui-prototype-reach-accessibility", "everywhere"),
    language: reachSetting("dextinity-ui-prototype-reach-language", "everywhere"),
    startPage: reachSetting("dextinity-ui-prototype-reach-start-page", "everywhere"),
};
