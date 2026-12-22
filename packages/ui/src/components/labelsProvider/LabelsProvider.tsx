"use client";

import { createContext, type ReactNode, useContext, useMemo } from "react";

import { type AllUiLabels, mergeLabels, type UiLabels } from "./uiLabels";

const LabelsContext = createContext<UiLabels[]>([]);

export interface LabelsProviderProps {
    /**
     * Built-in texts by component name, e.g. `{ Dialog: { close: "Schließen" } }`.
     * Keep the object stable, e.g. in a module or with `useMemo`: a new object re-renders every component that takes `labels`.
     */
    labels: UiLabels;
    /** The application, or the section of it, that uses these texts. */
    children?: ReactNode;
}

/**
 * Sets the built-in texts of the components in its subtree, e.g. to translate them once for an application.
 * A component's own `labels` prop wins over these texts, and the texts of an inner `LabelsProvider` win over those of an outer one.
 * Components that render in a Server Component read the texts of `setServerLabels` instead.
 */
export function LabelsProvider({ labels, children }: LabelsProviderProps) {
    const outerLabels = useContext(LabelsContext);
    const value = useMemo(() => [...outerLabels, labels], [outerLabels, labels]);
    return <LabelsContext.Provider value={value}>{children}</LabelsContext.Provider>;
}

export function useLabels<Name extends keyof AllUiLabels>(
    name: Name,
    defaultLabels: AllUiLabels[Name],
    ownLabels: Partial<AllUiLabels[Name]> | undefined,
): AllUiLabels[Name] {
    return mergeLabels(name, defaultLabels, useContext(LabelsContext), ownLabels);
}
