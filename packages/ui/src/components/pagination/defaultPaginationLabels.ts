import type { PaginationLabels } from "./Pagination";

export const defaultPaginationLabels: PaginationLabels = {
    navigation: "Pagination",
    pageSize: "Per page",
    range: (from, to, total) => `${from}–${to} of ${total}`,
    rangeWithoutTotal: (from, to) => `${from}–${to}`,
    previous: "Previous page",
    next: "Next page",
    page: (page) => `Page ${page}`,
};
