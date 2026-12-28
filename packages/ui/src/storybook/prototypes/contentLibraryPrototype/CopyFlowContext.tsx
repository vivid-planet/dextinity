import { createContext, type PropsWithChildren, useContext, useState } from "react";

import { ToastViewport } from "../../../components/toast/ToastViewport";
import { type NewToast, useToasts } from "../../../components/toast/useToasts";
import { usePrototypeNavigation } from "../../pageTypes/prototypeNavigation";
import { initialLibraryLocation } from "../cmsPrototype/assetLibrary/AssetLibraryContext";
import { useContentLibrary } from "./ContentLibraryContext";
import { CopyAssetsDialog } from "./CopyAssetsDialog";
import type { AssetsCopyResult, AssetSelection, CopyResult } from "./copyContent";
import { type CopySubject, CopyToDialog } from "./CopyToDialog";

type CopyFlowSubject = CopySubject | { kind: "assets"; selection: AssetSelection };

interface CopyFlow {
    /** `onCopied` runs once the copy is done, e.g. to clear the selection. */
    openCopyDialog: (subject: CopyFlowSubject, onCopied?: () => void) => void;
    canCopy: boolean;
    /** Shows other messages in the same place. */
    addToast: (toast: NewToast) => string;
}

const CopyFlowContext = createContext<CopyFlow | null>(null);

let dialogKey = 0;

/** Why "Copy to…" is off when the user can't edit any regular scope. */
export const noWritableScopeReason = "You can’t edit any scope to copy into. Ask an administrator for write access.";

/**
 * "Copy to…" of the library's pages, blocks, and assets: opens the dialog, and reports the result in a snackbar that opens the copy.
 * The user stays in the library, to copy more.
 */
export function CopyFlowProvider({ children }: PropsWithChildren) {
    const { setScopeId, setHighlightedBlockId, setHighlightedPageId, setAssetLocation, writableScopeIds } = useContentLibrary();
    const navigation = usePrototypeNavigation();
    const { toasts, add: addToast, dismiss } = useToasts();
    const [dialog, setDialog] = useState<{ key: number; open: boolean; subject: CopyFlowSubject; onCopied?: () => void } | null>(null);

    function reportCopy(message: string, label: string, onView: () => void) {
        dialog?.onCopied?.();
        addToast({
            message,
            color: "success",
            duration: 8000,
            action: {
                label, // A page with unsaved changes asks first
                onClick: () => navigation?.leave?.(onView),
            },
        });
    }

    function handlePagesCopied(targetScopeId: string, { blockId, pageId, pageCount, hasSeveralTopPages }: CopyResult) {
        const isBlock = blockId != null;
        reportCopy(
            isBlock ? "Block copied successfully." : pageCount > 1 ? `${pageCount} pages copied successfully.` : "Page copied successfully.",
            isBlock ? "View block" : hasSeveralTopPages ? "View pages" : "View page",
            () => {
                setScopeId(targetScopeId);
                setHighlightedBlockId(blockId ?? null);
                setHighlightedPageId(hasSeveralTopPages ? pageId : null);
                navigation?.navigate(hasSeveralTopPages ? "page-tree" : `page-tree/${pageId}`);
            },
        );
    }

    function handleAssetsCopied(targetScopeId: string, { assetIds, folderId }: AssetsCopyResult) {
        const isSingle = assetIds.length === 1;
        reportCopy(
            isSingle ? "File copied successfully." : `${assetIds.length} files copied successfully.`,
            isSingle ? "View file" : "View files",
            () => {
                setScopeId(targetScopeId);
                // The files of copied folders are in subfolders
                setAssetLocation(targetScopeId, { ...initialLibraryLocation, folderId, flat: !isSingle });
                navigation?.navigate(isSingle ? `assets/${assetIds[0]}` : "assets");
            },
        );
    }

    const dialogProps = {
        open: dialog?.open ?? false,
        onOpenChange: (open: boolean) => setDialog((current) => current && { ...current, open }),
        onFailed: () =>
            addToast({
                message: "Content could not be copied.",
                color: "error",
                action: { label: "Try again", onClick: () => setDialog((current) => current && { ...current, open: true }) },
            }),
    };

    return (
        <CopyFlowContext.Provider
            value={{
                openCopyDialog: (subject, onCopied) => {
                    dialogKey += 1;
                    setDialog({ key: dialogKey, open: true, subject, onCopied });
                },
                canCopy: writableScopeIds.length > 0,
                addToast,
            }}
        >
            {children}
            {dialog != null &&
                (dialog.subject.kind === "assets" ? (
                    <CopyAssetsDialog key={dialog.key} {...dialogProps} selection={dialog.subject.selection} onCopied={handleAssetsCopied} />
                ) : (
                    <CopyToDialog key={dialog.key} {...dialogProps} subject={dialog.subject} onCopied={handlePagesCopied} />
                ))}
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
