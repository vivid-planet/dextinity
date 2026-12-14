import { useScenario } from "../../scenario";
import { PrototypeApp } from "../PrototypeApp";
import { cmsPrototype } from "../prototypes";
import { AssetDetail } from "./assetLibrary/AssetDetail";
import { AssetLibrary } from "./assetLibrary/AssetLibrary";
import { AssetLibraryProvider } from "./assetLibrary/AssetLibraryContext";
import { CmsDashboard } from "./CmsDashboard";
import { cmsNavGroups, findArticle, findPage, getCmsPageLabel, type SitePage, siteTree } from "./cmsData";
import { CmsNews } from "./CmsNews";
import { CmsNewsEditor } from "./CmsNewsEditor";
import { CmsPageEditor } from "./CmsPageEditor";
import { CmsPageTree } from "./CmsPageTree";
import { CmsRedirects } from "./CmsRedirects";
import { CmsSiteProvider, useCmsSite } from "./CmsSiteContext";
import { CmsNewsV1 } from "./newsGrid/CmsNewsV1";
import { CmsNewsV1b } from "./newsGrid/CmsNewsV1b";
import { CmsNewsV2, CmsNewsV3, CmsNewsV4 } from "./newsGrid/CmsNewsV2";
import { findInTree, findTrail } from "./pageTreeState";

function findTreePage(pages: SitePage[], pageId: string) {
    const [section, id] = pageId.split("/");
    return section === "page-tree" && id != null ? findInTree(pages, id) : undefined;
}

// A link to a page the scenario leaves out, e.g. the newsroom with few entries, opens the page of the sample data; a page deleted in the
// tree doesn't open
function findOmittedSamplePage(initialPages: SitePage[], pageId: string) {
    const [section, id] = pageId.split("/");
    return section === "page-tree" && id != null && findInTree(initialPages, id) == null ? findPage(id) : undefined;
}

function renderPage(pages: SitePage[], initialPages: SitePage[], pageId: string) {
    const [section, id] = pageId.split("/");
    const treePage = findTreePage(pages, pageId);
    if (treePage) {
        return <CmsPageEditor page={treePage} trail={findTrail(pages, treePage.id) ?? []} />;
    }
    const samplePage = findOmittedSamplePage(initialPages, pageId);
    if (samplePage) {
        return <CmsPageEditor page={samplePage} trail={findTrail(siteTree, samplePage.id) ?? []} />;
    }
    if (section === "assets" && id != null) {
        return <AssetDetail assetId={id} />;
    }
    if (section === "news" && id != null) {
        return <CmsNewsEditor article={findArticle(id)} />;
    }
    switch (pageId) {
        case "dashboard":
            return <CmsDashboard />;
        case "page-tree":
            return <CmsPageTree />;
        case "news":
            return <CmsNews />;
        case "news-v1":
            return <CmsNewsV1 />;
        case "news-v1b":
            return <CmsNewsV1b />;
        case "news-v2":
            return <CmsNewsV2 />;
        case "news-v3":
            return <CmsNewsV3 />;
        case "news-v4":
            return <CmsNewsV4 />;
        case "assets":
            return <AssetLibrary />;
        case "redirects":
            return <CmsRedirects />;
        default:
            return undefined;
    }
}

// The page tree changes while the prototype runs, so its pages, e.g. one just added, open from the tree's current state
function CmsApp() {
    const { pages, initialPages } = useCmsSite();
    return (
        <PrototypeApp
            prototype={cmsPrototype}
            navGroups={cmsNavGroups}
            renderPage={(pageId) => renderPage(pages, initialPages, pageId)}
            getPageLabel={(pageId) =>
                pageId.startsWith("page-tree/")
                    ? (findTreePage(pages, pageId) ?? findOmittedSamplePage(initialPages, pageId))?.label
                    : getCmsPageLabel(pageId)
            }
        />
    );
}

/**
 * A classic website CMS: the overview, the page tree with the page editor, structured data (news) with list and form, and the asset
 * library with the detail page of an asset, and the redirects that moving pages creates.
 */
export function CmsPrototype() {
    const scenario = useScenario();
    return (
        <CmsSiteProvider key={scenario} scenario={scenario}>
            <AssetLibraryProvider key={scenario} scenario={scenario}>
                <CmsApp />
            </AssetLibraryProvider>
        </CmsSiteProvider>
    );
}
