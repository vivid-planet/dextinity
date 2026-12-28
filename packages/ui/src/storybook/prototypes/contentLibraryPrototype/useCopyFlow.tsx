import { useState } from "react";

import { ToastViewport } from "../../../components/toast/ToastViewport";
import { useToasts } from "../../../components/toast/useToasts";
import { usePrototypeNavigation } from "../../pageTypes/prototypeNavigation";
import { useContentLibrary } from "./ContentLibraryContext";
import { type CopySubject, CopyToDialog } from "./CopyToDialog";

let dialogKey = 0;

/** Why "Copy to…" is off when the user can't edit any regular scope. */
export const noWritableScopeReason = "You can’t edit any scope to copy into. Ask an administrator for write access.";

/**
 * "Copy to…" of the library's pages and blocks: opens the dialog, and reports the result in a snackbar that opens the copy. The user
 * stays in the library, to copy more. `addToast` shows the page's other messages in the same place.
 */
export function useCopyFlow() {
    const navigation = usePrototypeNavigation();
    const { setScopeId, setHighlightedBlockId, setHighlightedPageId, writableScopeIds } = useContentLibrary();
    const { toasts, add: addToast, dismiss } = useToasts();
    const [dialog, setDialog] = useState<{ key: number; open: boolean; subject: CopySubject; onCopied?: () => void } | null>(null);

    function openCopyDialog(subject: CopySubject, onCopied?: () => void) {
        dialogKey += 1;
        setDialog({ key: dialogKey, open: true, subject, onCopied });
    }

    const element = (
        <>
            {dialog != null && (
                <CopyToDialog
                    key={dialog.key}
                    open={dialog.open}
                    onOpenChange={(open) => setDialog((current) => current && { ...current, open })}
                    subject={dialog.subject}
                    onCopied={(targetScopeId, result) => {
                        const isBlock = result.blockId != null;
                        dialog.onCopied?.();
                        addToast({
                            message: isBlock
                                ? "Block copied successfully."
                                : result.pageCount > 1
                                  ? `${result.pageCount} pages copied successfully.`
                                  : "Page copied successfully.",
                            color: "success",
                            duration: 8000,
                            action: {
                                label: isBlock ? "View block" : result.hasSeveralTopPages ? "View pages" : "View page",
                                onClick: () => {
                                    setScopeId(targetScopeId);
                                    setHighlightedBlockId(result.blockId ?? null);
                                    setHighlightedPageId(result.hasSeveralTopPages ? result.pageId : null);
                                    navigation?.navigate(result.hasSeveralTopPages ? "page-tree" : `page-tree/${result.pageId}`);
                                },
                            },
                        });
                    }}
                    onFailed={() =>
                        addToast({
                            message: "Content could not be copied.",
                            color: "error",
                            action: { label: "Try again", onClick: () => setDialog((current) => current && { ...current, open: true }) },
                        })
                    }
                />
            )}
            <ToastViewport toasts={toasts} onDismiss={dismiss} />
        </>
    );

    return { openCopyDialog, canCopy: writableScopeIds.length > 0, addToast, element };
}
