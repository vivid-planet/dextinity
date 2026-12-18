import type { TreeViewLabels } from "./TreeView";

export const defaultTreeViewLabels: TreeViewLabels = {
    hiddenInMenu: "Hidden in menu",
    count: (count) => (count === 1 ? "1 item inside" : `${count} items inside`),
};
