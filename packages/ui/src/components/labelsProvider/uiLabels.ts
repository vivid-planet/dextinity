import type { DialogLabels } from "../dialog/Dialog";
import type { PaginationLabels } from "../pagination/Pagination";
import type { StatTileLabels } from "../statTile/StatTile";
import type { UndoToastLabels } from "../undoToast/useUndoToast";

/**
 * The built-in texts of each component and hook that takes `labels`, by component or hook name.
 */
export interface AllUiLabels {
    Dialog: DialogLabels;
    Pagination: PaginationLabels;
    StatTile: StatTileLabels;
    useUndoToast: UndoToastLabels;
}

/**
 * Built-in texts for any of the components and hooks, by component or hook name.
 */
export type UiLabels = { [Name in keyof AllUiLabels]?: Partial<AllUiLabels[Name]> };

export function mergeLabels<Name extends keyof AllUiLabels>(
    name: Name,
    defaultLabels: AllUiLabels[Name],
    providedLabels: UiLabels[],
    ownLabels: Partial<AllUiLabels[Name]> | undefined,
): AllUiLabels[Name] {
    const labels = providedLabels.reduce<AllUiLabels[Name]>((merged, layer) => ({ ...merged, ...layer[name] }), defaultLabels);
    return { ...labels, ...ownLabels };
}
