import { createToolbarSetting } from "../../toolbarSetting";
import type { PrototypeMenu } from "../prototypes";

export const historyStoryId = "prototypes--change-history";

export const savesSetting = createToolbarSetting({
    // The Workbench keeps a prototype's menus under this key, so its menus and Storybook's toolbar switch the same setting
    storageKey: `workbench-menu-${historyStoryId}-saves`,
    titles: { grouped: "Quick saves grouped", single: "Every save on its own" },
    defaultValue: "grouped",
});

/** Two ways to keep the date and the time of a change next to each other. */
export const whenSetting = createToolbarSetting({
    storageKey: `workbench-menu-${historyStoryId}-when`,
    titles: { column: "Time in a column on the left", line: "Date and time below the name" },
    defaultValue: "column",
});

/** Not part of the design: the cases of the concept, switched in Storybook's toolbar or in the Workbench. */
export const historyMenus: PrototypeMenu[] = [
    { key: "when", label: "Date and time", setting: whenSetting },
    { key: "saves", label: "Quick saves", setting: savesSetting },
];
