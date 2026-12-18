import type { UiLabels } from "@dextinity/ui";
import type { IntlShape } from "react-intl";

export function createUiLabels(intl: IntlShape): UiLabels {
    return {
        Dialog: {
            close: intl.formatMessage({ id: "ui.dialog.close", defaultMessage: "Close" }),
        },
        Pagination: {
            page: (page) => intl.formatMessage({ id: "ui.pagination.page", defaultMessage: "Page {page}" }, { page }),
        },
        StatTile: {
            trendUp: intl.formatMessage({ id: "ui.statTile.trendUp", defaultMessage: "Rising" }),
            trendDown: intl.formatMessage({ id: "ui.statTile.trendDown", defaultMessage: "Falling" }),
            trendFlat: intl.formatMessage({ id: "ui.statTile.trendFlat", defaultMessage: "Steady" }),
        },
        useUndoToast: {
            undo: intl.formatMessage({ id: "ui.undoToast.undo", defaultMessage: "Undo" }),
        },
    };
}
