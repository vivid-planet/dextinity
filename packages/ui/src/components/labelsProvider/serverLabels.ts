// A named import of `cache` fails to load with React 18, which has no `cache`
// eslint-disable-next-line no-restricted-imports
import * as React from "react";

import { type AllUiLabels, mergeLabels, type UiLabels } from "./uiLabels";

type ServerLabelsStore = { labels: UiLabels };

let getServerLabelsStoreForRequest: (() => ServerLabelsStore) | undefined;

// `cache` keeps one store per server request, so the texts of one visitor never reach another
function getServerLabelsStore(): ServerLabelsStore {
    getServerLabelsStoreForRequest ??= React.cache((): ServerLabelsStore => ({ labels: {} }));
    return getServerLabelsStoreForRequest();
}

/**
 * Sets the built-in texts of the components that render in Server Components, for the current request.
 * Server Components can't read the context of `LabelsProvider`, so call it in every page, before the components render.
 * Layouts and pages render in parallel, so a call in a layout doesn't reach the page.
 */
export function setServerLabels(labels: UiLabels): void {
    getServerLabelsStore().labels = labels;
}

export function useLabels<Name extends keyof AllUiLabels>(
    name: Name,
    defaultLabels: AllUiLabels[Name],
    ownLabels: Partial<AllUiLabels[Name]> | undefined,
): AllUiLabels[Name] {
    return mergeLabels(name, defaultLabels, [getServerLabelsStore().labels], ownLabels);
}
