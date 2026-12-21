import { Fragment } from "react";

import { Banner } from "../../../components/banner/Banner";
import { Icon } from "../../../components/icon/Icon";
import { useScenario } from "../../scenario";
import { AssetDetail } from "../cmsPrototype/assetLibrary/AssetDetail";
import { AssetLibrary } from "../cmsPrototype/assetLibrary/AssetLibrary";
import { AssetLibraryProvider } from "../cmsPrototype/assetLibrary/AssetLibraryContext";
import { CmsPageTree } from "../cmsPrototype/CmsPageTree";
import { type CmsScope, CmsScopeContext } from "../cmsPrototype/CmsScopeContext";
import { CmsSiteProvider } from "../cmsPrototype/CmsSiteContext";
import { PrototypeApp } from "../PrototypeApp";
import { contentLibraryPrototype } from "../prototypes";
import { ContentLibraryProvider, useContentLibrary } from "./ContentLibraryContext";
import {
    contentLibraryNavGroups,
    findPageInTree,
    findPageTrail,
    findScope,
    getContentLibraryPageLabel,
    libraryScopeId,
    type ScopeContent,
} from "./contentLibraryData";
import { ContentLibraryPageView } from "./ContentLibraryPageView";
import { ContentLibraryScopeSwitcher } from "./ContentLibraryScopeSwitcher";
import { CopyFlowProvider, noWritableScopeReason, useCopyFlow } from "./useCopyFlow";

function renderPage(scopeContent: ScopeContent, pageId: string) {
    const [section, id] = pageId.split("/");
    if (section === "page-tree" && id != null) {
        const page = findPageInTree(scopeContent.pages, id);
        return page != null ? <ContentLibraryPageView page={page} trail={findPageTrail(scopeContent.pages, id) ?? []} /> : undefined;
    }
    if (section === "assets" && id != null) {
        return <AssetDetail assetId={id} />;
    }
    switch (pageId) {
        case "page-tree":
            return <CmsPageTree />;
        case "assets":
            return <AssetLibrary />;
        default:
            return undefined;
    }
}

/** What the CMS's page tree and asset library show of the current scope: in the library, "Copy to…", and for editors no changes. */
function useCmsScopeOfLibrary(): CmsScope {
    const { scopeId, settings } = useContentLibrary();
    const copyFlow = useCopyFlow();
    const scope = findScope(scopeId);
    if (scopeId !== libraryScopeId) {
        return { label: scope.label, assetsInScope: true };
    }
    const readOnly = settings.role === "editor";
    return {
        label: scope.label,
        pageTreeTitle: "Content Library",
        pageTreeSubtitle: "Pages and blocks provided centrally. Copy them into your scope and edit them there independently.",
        pageTreeNotice: readOnly ? (
            <Banner color="info" icon={<Icon name="lock" />}>
                You can view and copy the library’s content. Only library editors can change it.
            </Banner>
        ) : undefined,
        readOnly,
        onlyPublished: readOnly,
        assetsReadOnly: readOnly,
        assetsInScope: true,
        pageActions: [
            {
                label: "Copy to…",
                icon: "copy",
                onClick: (pages) => copyFlow.openCopyDialog({ kind: "pages", pages }),
                disabled: !copyFlow.canCopy,
                disabledReason: noWritableScopeReason,
            },
        ],
        assetActions: [
            {
                label: "Copy to…",
                icon: "copy",
                onClick: (assets) => copyFlow.openCopyDialog({ kind: "assets", assets }),
                disabled: !copyFlow.canCopy,
                disabledReason: noWritableScopeReason,
            },
        ],
    };
}

// The scope decides the content, so a page opens anew in another scope, and a page copied into a scope opens from that scope's content
function ContentLibraryApp() {
    const { scopeId, content } = useContentLibrary();
    const scopeContent = content[scopeId];
    return (
        <CmsScopeContext.Provider value={useCmsScopeOfLibrary()}>
            <PrototypeApp
                prototype={contentLibraryPrototype}
                navGroups={contentLibraryNavGroups}
                scopeSwitcher={<ContentLibraryScopeSwitcher />}
                renderPage={(pageId) => {
                    const page = renderPage(scopeContent, pageId);
                    return page != null ? <Fragment key={scopeId}>{page}</Fragment> : undefined;
                }}
                getPageLabel={(pageId) => {
                    const [section, id] = pageId.split("/");
                    if (section === "page-tree" && id != null) {
                        return Object.values(content)
                            .map((candidate) => findPageInTree(candidate.pages, id)?.label)
                            .find((label) => label != null);
                    }
                    if (section === "assets" && id != null) {
                        return scopeContent.assets.find((asset) => asset.id === id)?.name;
                    }
                    return getContentLibraryPageLabel(pageId);
                }}
            />
        </CmsScopeContext.Provider>
    );
}

// The CMS's page tree and asset library keep their state per scope here, so they start anew in another scope
function ScopeProviders() {
    const scenario = useScenario();
    const { scopeId, content, updateCurrentScope, assetFolderId } = useContentLibrary();
    const scopeContent = content[scopeId];
    return (
        <CmsSiteProvider
            key={`${scenario}-${scopeId}`}
            scenario={scenario}
            scopePages={{ pages: scopeContent.pages, setPages: (action) => updateCurrentScope("pages", action) }}
        >
            <AssetLibraryProvider
                key={`${scenario}-${scopeId}`}
                scenario={scenario}
                initial={assetFolderId != null ? { folderId: assetFolderId } : undefined}
                scopeAssets={{
                    assets: scopeContent.assets,
                    setAssets: (action) => updateCurrentScope("assets", action),
                    folders: scopeContent.folders,
                    setFolders: (action) => updateCurrentScope("folders", action),
                }}
            >
                <ContentLibraryApp />
            </AssetLibraryProvider>
        </CmsSiteProvider>
    );
}

/**
 * The Content Library: a scope of centrally provided pages and blocks that editors copy into their own scopes, where the copies are
 * independent of the library. Uses the page tree and the asset library of the CMS prototype.
 */
export function ContentLibraryPrototype() {
    return (
        <ContentLibraryProvider>
            <CopyFlowProvider>
                <ScopeProviders />
            </CopyFlowProvider>
        </ContentLibraryProvider>
    );
}
