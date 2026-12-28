import { createToolbarSetting } from "../../toolbarSetting";

/** Not part of the design: the cases of the concept, switched in Storybook's toolbar. */
export const roleSetting = createToolbarSetting({
    storageKey: "dextinity-ui-content-library-role",
    titles: { editor: "Editor", libraryEditor: "Library editor" },
    defaultValue: "editor",
});

export const writableScopesSetting = createToolbarSetting({
    storageKey: "dextinity-ui-content-library-writable-scopes",
    titles: { several: "Can edit 3 scopes", one: "Can edit 1 scope", none: "Can edit no scope" },
    defaultValue: "several",
});

export const copyResultSetting = createToolbarSetting({
    storageKey: "dextinity-ui-content-library-copy-result",
    titles: { success: "Copying succeeds", error: "Copying fails" },
    defaultValue: "success",
});
