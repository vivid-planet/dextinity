import type { PropsWithChildren } from "react";

import { Banner } from "../../../components/banner/Banner";
import { Icon } from "../../../components/icon/Icon";
import { AssetLibraryProvider } from "../cmsPrototype/assetLibrary/AssetLibraryContext";
import { useContentLibrary } from "./ContentLibraryContext";
import { findScope, libraryScopeId } from "./contentLibraryData";
import { noWritableScopeReason, useCopyFlow } from "./CopyFlowContext";

/**
 * Feeds the CMS's asset library with the assets of the current scope. In the library, editors view and copy the files, and only
 * Library Admins change them; everywhere else, it works as in the CMS.
 */
export function ContentLibraryAssetProvider({ children }: PropsWithChildren) {
    const { scopeId, settings, assetStore, user } = useContentLibrary();
    const { openCopyDialog, canCopy, addToast } = useCopyFlow();
    const isLibrary = scopeId === libraryScopeId;
    const readOnly = isLibrary && settings.role === "editor";

    return (
        <AssetLibraryProvider
            store={assetStore}
            addToast={addToast}
            scopeLabel={findScope(scopeId).label}
            userName={user.name}
            readOnly={readOnly}
            notice={
                readOnly ? (
                    <Banner color="info" icon={<Icon name="lock" />}>
                        You can view and copy the library’s assets. Only Library Admins can change them.
                    </Banner>
                ) : undefined
            }
            copyTo={
                isLibrary
                    ? {
                          disabled: !canCopy,
                          disabledReason: noWritableScopeReason,
                          onCopy: (items, onCopied) =>
                              openCopyDialog(
                                  {
                                      kind: "assets",
                                      selection: {
                                          assetIds: items.flatMap((item) => (item.type === "file" ? [item.asset.id] : [])),
                                          folderIds: items.flatMap((item) => (item.type === "folder" ? [item.folder.id] : [])),
                                      },
                                  },
                                  onCopied,
                              ),
                      }
                    : undefined
            }
        >
            {children}
        </AssetLibraryProvider>
    );
}
