import { createToolbarSetting } from "../../toolbarSetting";
import type { PrototypeMenu } from "../prototypes";
import type { Role } from "./contentLibraryData";

export const contentLibraryStoryId = "prototypes--content-library";

// The Workbench keeps a prototype's menus under this key, so its menus and Storybook's toolbar switch the same settings
const storageKeyPrefix = `workbench-menu-${contentLibraryStoryId}`;

export const roleTitles: Record<Role, string> = { editor: "Redakteur", libraryAdmin: "Library Admin" };

export const roleSetting = createToolbarSetting({
    storageKey: `${storageKeyPrefix}-role`,
    titles: roleTitles,
    defaultValue: "editor",
});

export const writableScopesSetting = createToolbarSetting({
    storageKey: `${storageKeyPrefix}-writable-scopes`,
    titles: { several: "Can copy to 3 scopes", one: "Can copy to 1 scope", none: "Can’t copy to any scope" },
    defaultValue: "several",
});

export const copyResultSetting = createToolbarSetting({
    storageKey: `${storageKeyPrefix}-copy-result`,
    titles: { success: "Copying succeeds", error: "Copying fails" },
    defaultValue: "success",
});

/** Not part of the design: the cases of the concept, switched in Storybook's toolbar or in the Workbench. */
export const contentLibraryMenus: PrototypeMenu[] = [
    { key: "role", label: "Role", setting: roleSetting },
    { key: "writable-scopes", label: "Copy destinations", setting: writableScopesSetting },
    { key: "copy-result", label: "Copying", setting: copyResultSetting },
];
