import type { BulkActionBarLabels } from "./BulkActionBar";

export const defaultBulkActionBarLabels: BulkActionBarLabels = {
    count: (count) => `${count} selected`,
    clear: "Clear selection",
    toolbar: "Bulk actions",
};
