import { Fragment } from "react";

import { Button } from "../../../components/button/Button";
import { EmptyState } from "../../../components/emptyState/EmptyState";
import { Icon } from "../../../components/icon/Icon";
import { PageTypeShell } from "../../pageTypes/PageTypeShell";
import { PrototypeApp } from "../PrototypeApp";
import { contentLibraryPrototype } from "../prototypes";
import { ContentLibraryAssets } from "./ContentLibraryAssets";
import { ContentLibraryProvider, useContentLibrary } from "./ContentLibraryContext";
import { contentLibraryNavGroups, findPageInTree, findPageTrail, getContentLibraryPageLabel, type ScopeContent } from "./contentLibraryData";
import { ContentLibraryPageTree } from "./ContentLibraryPageTree";
import { ContentLibraryPageView } from "./ContentLibraryPageView";
import { ContentLibraryScopeSwitcher } from "./ContentLibraryScopeSwitcher";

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

function renderPage(scopeContent: ScopeContent, pageId: string) {
    const [section, id] = pageId.split("/");
    if (section === "page-tree" && id != null) {
        const page = findPageInTree(scopeContent.pages, id);
        return page != null ? <ContentLibraryPageView page={page} trail={findPageTrail(scopeContent.pages, id) ?? []} /> : <UnavailablePage />;
    }
    switch (pageId) {
        case "page-tree":
            return <ContentLibraryPageTree />;
        case "assets":
            return <ContentLibraryAssets />;
        default:
            return undefined;
    }
}

// The scope decides the content, so a page opens anew in another scope, and a page copied into a scope opens from that scope's content
function ContentLibraryApp() {
    const { scopeId, content, user } = useContentLibrary();
    const scopeContent = content[scopeId];
    return (
        <PrototypeApp
            prototype={contentLibraryPrototype}
            navGroups={contentLibraryNavGroups}
            scopeSwitcher={<ContentLibraryScopeSwitcher />}
            user={user}
            renderPage={(pageId) => {
                const page = renderPage(scopeContent, pageId);
                return page != null ? <Fragment key={scopeId}>{page}</Fragment> : undefined;
            }}
            getPageLabel={(pageId) =>
                pageId.startsWith("page-tree/")
                    ? (Object.values(content)
                          .map((candidate) => findPageInTree(candidate.pages, pageId.slice("page-tree/".length))?.label)
                          .find((label) => label != null) ?? "Page not available")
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
