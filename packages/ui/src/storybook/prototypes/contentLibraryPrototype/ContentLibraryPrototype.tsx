import { Fragment, useLayoutEffect, useRef } from "react";

import { Button } from "../../../components/button/Button";
import { EmptyState } from "../../../components/emptyState/EmptyState";
import { Icon } from "../../../components/icon/Icon";
import { PageTypeShell } from "../../pageTypes/PageTypeShell";
import { AssetDetail } from "../cmsPrototype/assetLibrary/AssetDetail";
import { AssetLibrary } from "../cmsPrototype/assetLibrary/AssetLibrary";
import { PrototypeApp } from "../PrototypeApp";
import { contentLibraryPrototype } from "../prototypes";
import { ContentLibraryAssetProvider } from "./ContentLibraryAssetProvider";
import { ContentLibraryProvider, useContentLibrary } from "./ContentLibraryContext";
import {
    contentLibraryNavGroups,
    findPageInTree,
    findPageTrail,
    getContentLibraryPageLabel,
    type Role,
    type ScopeContent,
    scopes,
} from "./contentLibraryData";
import { ContentLibraryPageTree } from "./ContentLibraryPageTree";
import { ContentLibraryPageView } from "./ContentLibraryPageView";
import { ContentLibraryScopeSwitcher } from "./ContentLibraryScopeSwitcher";
import { CopyFlowProvider } from "./CopyFlowContext";

/** A link to a page that was deleted, or that the library hasn't published and editors therefore don't see. */
function UnavailablePage() {
    return (
        <PageTypeShell currentId="page-tree">
            <EmptyState
                icon={<Icon name="page-search" />}
                title="This page isn’t available"
                description="It was deleted, or it isn’t published in the Content Library yet."
                actions={
                    <Button variant="outlined" color="secondary" href="#page-tree">
                        Back to the page tree
                    </Button>
                }
            />
        </PageTypeShell>
    );
}

function isInScope({ pages, assets }: ScopeContent, pageId: string) {
    const [section, id] = pageId.split("/");
    return id == null || (section === "assets" ? assets.some((asset) => asset.id === id) : findPageInTree(pages, id) != null);
}

/**
 * Opens the scope a page or an asset is in when it opens from outside the current scope, e.g. with the browser's back button after
 * "View file" led to another scope.
 */
function ScopeOfPage({ pageId }: { pageId: string }) {
    const { scopeId, setScopeId, content } = useContentLibrary();
    const open = useRef(() => {
        const scope = isInScope(content[scopeId], pageId) ? undefined : scopes.find(({ id }) => isInScope(content[id], pageId));
        if (scope != null) {
            setScopeId(scope.id);
        }
    });
    // Only when the page opens: switching the scope on a page leaves the page
    useLayoutEffect(() => open.current(), []);
    return null;
}

function renderPage(scopeContent: ScopeContent, role: Role, pageId: string) {
    const [section, id] = pageId.split("/");
    if (section === "page-tree" && id != null) {
        const page = findPageInTree(scopeContent.pages, id);
        return page != null ? <ContentLibraryPageView page={page} trail={findPageTrail(scopeContent.pages, id) ?? []} /> : <UnavailablePage />;
    }
    // Opens anew for another role, as the role decides what can be changed
    if (section === "assets" && id != null) {
        return <AssetDetail key={role} assetId={id} />;
    }
    switch (pageId) {
        case "page-tree":
            return <ContentLibraryPageTree />;
        case "assets":
            return <AssetLibrary key={role} />;
        default:
            return undefined;
    }
}

// The scope decides the content, so a page opens anew in another scope, and a page copied into a scope opens from that scope's content
function ContentLibraryApp() {
    const { scopeId, content, user, settings } = useContentLibrary();
    const scopeContent = content[scopeId];
    return (
        <PrototypeApp
            prototype={contentLibraryPrototype}
            navGroups={contentLibraryNavGroups}
            scopeSwitcher={<ContentLibraryScopeSwitcher />}
            user={user}
            renderPage={(pageId) => {
                const page = renderPage(scopeContent, settings.role, pageId);
                return page != null ? (
                    <>
                        <ScopeOfPage pageId={pageId} />
                        <Fragment key={scopeId}>{page}</Fragment>
                    </>
                ) : undefined;
            }}
            // One copy dialog and one place for messages for all pages, so that a message stays when another page opens
            renderLayout={(page) => (
                <CopyFlowProvider>
                    <ContentLibraryAssetProvider>{page}</ContentLibraryAssetProvider>
                </CopyFlowProvider>
            )}
            getPageLabel={(pageId) =>
                pageId.startsWith("page-tree/")
                    ? (Object.values(content)
                          .map((candidate) => findPageInTree(candidate.pages, pageId.slice("page-tree/".length))?.label)
                          .find((label) => label != null) ?? "Page not available")
                    : pageId.startsWith("assets/")
                      ? (Object.values(content)
                            .flatMap((candidate) => candidate.assets)
                            .find((asset) => asset.id === pageId.slice("assets/".length))?.name ?? "Asset not available")
                      : getContentLibraryPageLabel(pageId)
            }
        />
    );
}

/**
 * The Content Library: a scope of centrally provided pages and blocks that editors copy into their own scopes, where the copies are
 * independent of the library.
 */
export function ContentLibraryPrototype() {
    return (
        <ContentLibraryProvider>
            <ContentLibraryApp />
        </ContentLibraryProvider>
    );
}
