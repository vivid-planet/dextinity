import { type Ref, type RefObject, useCallback } from "react";

/**
 * A ref callback that sets the component's own ref and the ref a consumer passed through `slotProps`.
 */
export function useMergedRef<T>(ownRef: RefObject<T | null>, slotRef: Ref<T> | undefined) {
    return useCallback(
        (node: T | null) => {
            ownRef.current = node;
            const slotCleanup = typeof slotRef === "function" ? slotRef(node) : undefined;
            if (slotRef != null && typeof slotRef !== "function") {
                slotRef.current = node;
            }

            return () => {
                ownRef.current = null;
                if (typeof slotCleanup === "function") {
                    slotCleanup();
                } else if (typeof slotRef === "function") {
                    slotRef(null);
                } else if (slotRef != null) {
                    slotRef.current = null;
                }
            };
        },
        [ownRef, slotRef],
    );
}
