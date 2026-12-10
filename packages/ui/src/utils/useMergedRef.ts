import { type Ref, type RefObject, useCallback } from "react";

/**
 * A ref callback that sets the component's own ref and a ref that a consumer passed.
 */
export function useMergedRef<T>(ownRef: RefObject<T | null> | undefined, consumerRef: Ref<T> | undefined) {
    return useCallback(
        (node: T | null) => {
            if (ownRef != null) {
                ownRef.current = node;
            }
            const consumerCleanup = typeof consumerRef === "function" ? consumerRef(node) : undefined;
            if (consumerRef != null && typeof consumerRef !== "function") {
                consumerRef.current = node;
            }

            return () => {
                if (ownRef != null) {
                    ownRef.current = null;
                }
                if (typeof consumerCleanup === "function") {
                    consumerCleanup();
                } else if (typeof consumerRef === "function") {
                    consumerRef(null);
                } else if (consumerRef != null) {
                    consumerRef.current = null;
                }
            };
        },
        [ownRef, consumerRef],
    );
}
