import { useScenario } from "../../scenario";
import { PrototypeApp } from "../PrototypeApp";
import { cmsEditorV2Prototype, cmsPrototype } from "../prototypes";
import { AssetDetail } from "./assetLibrary/AssetDetail";
import { AssetLibrary } from "./assetLibrary/AssetLibrary";
import { AssetLibraryProvider } from "./assetLibrary/AssetLibraryContext";
import { CmsDashboard } from "./CmsDashboard";
import { cmsNavGroups, findArticle, findPage, getCmsPageLabel, type SitePage, siteTree } from "./cmsData";
import { CmsNews } from "./CmsNews";
import { CmsNewsEditor } from "./CmsNewsEditor";
import { CmsPageEditor, type EditorVersion } from "./CmsPageEditor";
import { CmsPageTree } from "./CmsPageTree";
import { CmsRedirects } from "./CmsRedirects";
import { CmsSiteProvider, useCmsSite } from "./CmsSiteContext";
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

function renderPage(pages: SitePage[], initialPages: SitePage[], pageId: string, editorVersion: EditorVersion) {
    const [section, id] = pageId.split("/");
    const treePage = findTreePage(pages, pageId);
    if (treePage) {
        return <CmsPageEditor page={treePage} trail={findTrail(pages, treePage.id) ?? []} version={editorVersion} />;
    }
    const samplePage = findOmittedSamplePage(initialPages, pageId);
    if (samplePage) {
        return <CmsPageEditor page={samplePage} trail={findTrail(siteTree, samplePage.id) ?? []} version={editorVersion} />;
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
function CmsApp({ editorVersion }: { editorVersion: EditorVersion }) {
    const { pages, initialPages } = useCmsSite();
    return (
        <PrototypeApp
            prototype={editorVersion === "v2" ? cmsEditorV2Prototype : cmsPrototype}
            navGroups={cmsNavGroups}
            renderPage={(pageId) => renderPage(pages, initialPages, pageId, editorVersion)}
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
export function CmsPrototype({ editorVersion = "v1" }: { editorVersion?: EditorVersion }) {
    const scenario = useScenario();
    return (
        <CmsSiteProvider key={scenario} scenario={scenario}>
            <AssetLibraryProvider key={scenario} scenario={scenario}>
                <CmsApp editorVersion={editorVersion} />
            </AssetLibraryProvider>
        </CmsSiteProvider>
    );
}
