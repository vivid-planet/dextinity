import { createContext, type ReactNode, useContext, useMemo } from "react";

import type { DialogLabels } from "../dialog/Dialog";
import type { PaginationLabels } from "../pagination/Pagination";

/**
 * The built-in texts of each component that takes a `labels` prop, by component name.
 */
export interface ComponentLabels {
    Dialog: DialogLabels;
    Pagination: PaginationLabels;
}

/**
 * Built-in texts for any of the components, by component name.
 */
export type LabelsByComponent = { [Name in keyof ComponentLabels]?: Partial<ComponentLabels[Name]> };

const LabelsContext = createContext<LabelsByComponent[]>([]);

export interface LabelsProviderProps {
    /**
     * Built-in texts by component name, e.g. `{ Dialog: { close: "Schließen" } }`.
     * Keep the object stable, e.g. in a module or with `useMemo`: a new object re-renders every component that takes `labels`.
     */
    labels: LabelsByComponent;
    /** The application, or the section of it, that uses these texts. */
    children?: ReactNode;
}

/**
 * Sets the built-in texts of the components in its subtree, e.g. to translate them once for an application.
 * A component's own `labels` prop wins over these texts, and the texts of an inner `LabelsProvider` win over those of an outer one.
 */
export function LabelsProvider({ labels, children }: LabelsProviderProps) {
    const outerLabels = useContext(LabelsContext);
    const value = useMemo(() => [...outerLabels, labels], [outerLabels, labels]);
    return <LabelsContext.Provider value={value}>{children}</LabelsContext.Provider>;
}

export function useLabels<Name extends keyof ComponentLabels>(
    name: Name,
    defaultLabels: ComponentLabels[Name],
    ownLabels: Partial<ComponentLabels[Name]> | undefined,
): ComponentLabels[Name] {
    const providedLabels = useContext(LabelsContext);
    const labels = providedLabels.reduce<ComponentLabels[Name]>((merged, layer) => ({ ...merged, ...layer[name] }), defaultLabels);
    return { ...labels, ...ownLabels };
}
