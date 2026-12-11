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
