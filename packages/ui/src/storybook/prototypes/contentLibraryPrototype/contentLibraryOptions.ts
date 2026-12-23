import { createToolbarSetting } from "../../toolbarSetting";

/** Not part of the design: the cases of the concept, which the Workbench switches with the settings of its configuration. */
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
