import { useEffect, useRef, useState } from "react";

import { ConfirmDialog } from "../../../components/confirmDialog/ConfirmDialog";
import { usePrototypeNavigation } from "../../pageTypes/prototypeNavigation";

/** Asks whether to save or discard a page's changes before the user leaves it, or before a change of scope replaces it. */
export function UnsavedChangesDialog({
    dirty = false,
    description,
    onSave,
    onDiscard,
}: {
    dirty?: boolean;
    description: string;
    /** Returns `false` when the changes can't be saved, e.g. because a field is invalid. The user then stays on the page. */
    onSave: () => boolean;
    onDiscard?: () => void;
}) {
    const prototype = usePrototypeNavigation();
    const [leave, setLeave] = useState<(() => void) | null>(null);
    // The page stays for a moment after the answer, and must not ask again then
    const leavingRef = useRef(false);

    useEffect(() => {
        if (!leavingRef.current) {
            prototype?.setLeaveGuard?.(dirty ? (leavePage) => setLeave(() => leavePage) : null);
        }
    }, [dirty, prototype]);

    function leavePage() {
        leavingRef.current = true;
        leave?.();
        setLeave(null);
    }

    return (
        <ConfirmDialog
            open={leave != null}
            onOpenChange={(open) => {
                if (!open) {
                    setLeave(null);
                }
            }}
            title="Unsaved changes"
            description={description}
            confirmLabel="Save and continue"
            onConfirm={() => {
                if (onSave()) {
                    leavePage();
                } else {
                    setLeave(null);
                }
            }}
            secondaryLabel="Discard"
            onSecondary={() => {
                onDiscard?.();
                leavePage();
            }}
        />
    );
}
