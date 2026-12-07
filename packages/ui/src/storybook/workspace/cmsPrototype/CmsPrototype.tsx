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
import { findInTree, findTrail } from "./pageTreeState";

function findTreePage(pages: SitePage[], pageId: string) {
    const [section, id] = pageId.split("/");
    return section === "page-tree" && id != null ? findInTree(pages, id) : undefined;
}

// A link to a page the tree doesn't have, e.g. the newsroom in the scenario with few entries, opens the page of the sample data
function renderPage(pages: SitePage[], pageId: string) {
    const [section, id] = pageId.split("/");
    const treePage = findTreePage(pages, pageId);
    if (treePage) {
        return <CmsPageEditor page={treePage} trail={findTrail(pages, treePage.id) ?? []} />;
    }
    const samplePage = section === "page-tree" && id != null ? findPage(id) : undefined;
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
    const { pages } = useCmsSite();
    return (
        <PrototypeApp
            prototype={cmsPrototype}
            navGroups={cmsNavGroups}
            renderPage={(pageId) => renderPage(pages, pageId)}
            getPageLabel={(pageId) => findTreePage(pages, pageId)?.label ?? getCmsPageLabel(pageId)}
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
