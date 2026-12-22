import { createContext, type PropsWithChildren, useContext, useState } from "react";

import { ToastViewport } from "../../../components/toast/ToastViewport";
import { useToasts } from "../../../components/toast/useToasts";
import { useContentLibrary } from "./ContentLibraryContext";
import { type CopySubject, CopyToDialog } from "./CopyToDialog";

let dialogKey = 0;

/** Why "Copy to…" is off when the user can't edit any regular scope. */
export const noWritableScopeReason = "You can’t edit any scope to copy into. Ask an administrator for write access.";

interface CopyFlow {
    openCopyDialog: (subject: CopySubject) => void;
    canCopy: boolean;
}

const CopyFlowContext = createContext<CopyFlow | null>(null);

/**
 * "Copy to…" of the library's pages and blocks, from the page tree and from a page: opens the dialog, and reports the result in a
 * snackbar that opens the copy. The user stays in the library, to copy more.
 */
export function CopyFlowProvider({ children }: PropsWithChildren) {
    const { setScopeId, setHighlightedBlockId, writableScopeIds } = useContentLibrary();
    const { toasts, add: addToast, dismiss } = useToasts();
    const [dialog, setDialog] = useState<{ key: number; open: boolean; subject: CopySubject } | null>(null);

    function openCopyDialog(subject: CopySubject) {
        dialogKey += 1;
        setDialog({ key: dialogKey, open: true, subject });
    }

    return (
        <CopyFlowContext.Provider value={{ openCopyDialog, canCopy: writableScopeIds.length > 0 }}>
            {children}
            {dialog != null && (
                <CopyToDialog
                    key={dialog.key}
                    open={dialog.open}
                    onOpenChange={(open) => setDialog((current) => current && { ...current, open })}
                    subject={dialog.subject}
                    onCopied={(targetScopeId, result) => {
                        if (result.assetIds != null) {
                            const { assetIds } = result;
                            addToast({
                                message: assetIds.length > 1 ? `${assetIds.length} assets copied successfully.` : "Asset copied successfully.",
                                color: "success",
                                duration: 8000,
                                action: {
                                    label: assetIds.length > 1 ? "View assets" : "View asset",
                                    onClick: () => {
                                        setScopeId(targetScopeId, { assetFolderId: result.folderId });
                                        window.location.hash = assetIds.length > 1 ? "assets" : `assets/${assetIds[0]}`;
                                    },
                                },
                            });
                            return;
                        }
                        const isBlock = result.blockId != null;
                        addToast({
                            message: isBlock
                                ? "Block copied successfully."
                                : result.pageCount > 1
                                  ? `${result.pageCount} pages copied successfully.`
                                  : "Page copied successfully.",
                            color: "success",
                            duration: 8000,
                            action: {
                                label: isBlock ? "View block" : "View page",
                                onClick: () => {
                                    setScopeId(targetScopeId);
                                    setHighlightedBlockId(result.blockId ?? null);
                                    window.location.hash = `page-tree/${result.pageId ?? ""}`;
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
        </CopyFlowContext.Provider>
    );
}

export function useCopyFlow() {
    const flow = useContext(CopyFlowContext);
    if (flow == null) {
        throw new Error("useCopyFlow needs a CopyFlowProvider around it.");
    }
    return flow;
}
