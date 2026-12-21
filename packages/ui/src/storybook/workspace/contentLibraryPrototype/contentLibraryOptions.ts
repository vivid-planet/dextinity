import { createToolbarSetting } from "../../toolbarSetting";
import type { PrototypeOption } from "../prototypes";

/** Not part of the design: the cases of the concept, switched in the Workbench's Options menu. */
export const roleSetting = createToolbarSetting({
    storageKey: "dextinity-ui-content-library-role",
    titles: { editor: "Editor", libraryEditor: "Library editor" },
    defaultValue: "editor",
});

export const writableScopesSetting = createToolbarSetting({
    storageKey: "dextinity-ui-content-library-writable-scopes",
    titles: { several: "3 scopes", one: "1 scope", none: "No scope" },
    defaultValue: "several",
});

export const copyResultSetting = createToolbarSetting({
    storageKey: "dextinity-ui-content-library-copy-result",
    titles: { success: "Succeeds", error: "Fails" },
    defaultValue: "success",
});

export const contentLibraryOptions: PrototypeOption[] = [
    { key: "role", label: "Role", setting: roleSetting },
    { key: "writableScopes", label: "Scopes the user can edit", setting: writableScopesSetting },
    { key: "copyResult", label: "Copying", setting: copyResultSetting },
];
