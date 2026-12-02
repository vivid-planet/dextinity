import { useSyncExternalStore } from "react";

import type { GQLDependency } from "../../../graphql.generated";

/*
 * Click dummy: the API has no mutation to move dependents to another file yet. Applied changes are kept in the
 * session storage only, so the flow survives navigating between the old and the new file.
 */

export type DependentToChange = Pick<
    GQLDependency,
    "rootGraphqlObjectType" | "rootId" | "rootColumnName" | "jsonPath" | "name" | "secondaryInformation" | "visible"
> &
    Partial<Pick<GQLDependency, "scope">>;

export type CropMode = "custom" | "smart";

export interface ChangedDependent extends DependentToChange {
    key: string;
    cropModeBeforeChange: CropMode;
    isReviewed: boolean;
}

export interface ChangedFile {
    id: string;
    name: string;
    previewUrl?: string;
    editUrl: string;
}

export interface DependentsChange {
    id: string;
    fromFile: ChangedFile;
    toFile: ChangedFile;
    dependents: ChangedDependent[];
}

const storageKey = "dextinity.dam.changeDependentsPrototype";

const listeners = new Set<() => void>();
let changes: DependentsChange[] = readFromStorage();

function readFromStorage(): DependentsChange[] {
    try {
        const stored = window.sessionStorage.getItem(storageKey);
        return stored ? (JSON.parse(stored) as DependentsChange[]) : [];
    } catch {
        return [];
    }
}

function setChanges(newChanges: DependentsChange[]) {
    changes = newChanges;
    try {
        window.sessionStorage.setItem(storageKey, JSON.stringify(newChanges));
    } catch {
        // Storage can be unavailable (e.g. private mode). The click dummy then only works until the next reload.
    }
    for (const listener of listeners) {
        listener();
    }
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function getDependentKey(dependent: Pick<DependentToChange, "rootId" | "rootColumnName" | "jsonPath">) {
    return `${dependent.rootId}_${dependent.rootColumnName}_${dependent.jsonPath}`;
}

/**
 * Click dummy: the dependents query doesn't expose the crop of the image block yet, so it is derived from the key
 * to get a stable mix of custom and smart crops.
 */
export function getSimulatedCropMode(dependent: Pick<DependentToChange, "rootId" | "rootColumnName" | "jsonPath">): CropMode {
    const key = getDependentKey(dependent);
    let hash = 0;
    for (const character of key) {
        hash = (hash * 31 + character.charCodeAt(0)) | 0;
    }
    return Math.abs(hash) % 2 === 0 ? "custom" : "smart";
}

export const changeDependentsPrototypeStore = {
    applyChange({ fromFile, toFile, dependents }: { fromFile: ChangedFile; toFile: ChangedFile; dependents: DependentToChange[] }) {
        const change: DependentsChange = {
            id: `${Date.now()}`,
            fromFile,
            toFile,
            dependents: dependents.map((dependent) => ({
                ...dependent,
                key: getDependentKey(dependent),
                cropModeBeforeChange: getSimulatedCropMode(dependent),
                isReviewed: false,
            })),
        };
        setChanges([...changes, change]);
        return change;
    },
    markAsReviewed(changeId: string, dependentKey: string) {
        setChanges(
            changes.map((change) =>
                change.id === changeId
                    ? {
                          ...change,
                          dependents: change.dependents.map((dependent) =>
                              dependent.key === dependentKey ? { ...dependent, isReviewed: true } : dependent,
                          ),
                      }
                    : change,
            ),
        );
    },
    reset() {
        setChanges([]);
    },
};

export function useDependentsChanges() {
    return useSyncExternalStore(subscribe, () => changes);
}

export type StepIndicatorVariant = "stepper" | "title" | "footer" | "dots" | "separateDialogs";

const variantListeners = new Set<() => void>();
let stepIndicatorVariant: StepIndicatorVariant = "stepper";

function setStepIndicatorVariant(variant: StepIndicatorVariant) {
    stepIndicatorVariant = variant;
    for (const listener of variantListeners) {
        listener();
    }
}

export function useStepIndicatorVariant() {
    return useSyncExternalStore(
        (listener) => {
            variantListeners.add(listener);
            return () => {
                variantListeners.delete(listener);
            };
        },
        () => stepIndicatorVariant,
    );
}

/*
 * The click dummy's prototype bar lives outside of this package and controls the prototype through these events.
 */
export const changeDependentsPrototypeEvents = {
    setStepIndicatorVariant: "changeDependentsPrototype:setStepIndicatorVariant",
    reset: "changeDependentsPrototype:reset",
};

if (typeof window !== "undefined") {
    window.addEventListener(changeDependentsPrototypeEvents.setStepIndicatorVariant, (event) => {
        setStepIndicatorVariant((event as CustomEvent<StepIndicatorVariant>).detail);
    });
    window.addEventListener(changeDependentsPrototypeEvents.reset, () => {
        changeDependentsPrototypeStore.reset();
        setStepIndicatorVariant("stepper");
    });
}
