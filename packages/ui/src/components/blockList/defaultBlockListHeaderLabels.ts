import type { BlockListHeaderLabels } from "./BlockListHeader";

export const defaultBlockListHeaderLabels: BlockListHeaderLabels = {
    selectAll: "Select all blocks",
    count: (count) => `${count} ${count === 1 ? "block" : "blocks"}`,
    selectedCount: (count) => `${count} selected`,
};
