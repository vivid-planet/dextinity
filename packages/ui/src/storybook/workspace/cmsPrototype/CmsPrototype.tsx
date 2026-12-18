import { Banner } from "../../../components/banner/Banner";
import { Button } from "../../../components/button/Button";
import { Icon } from "../../../components/icon/Icon";
import type { SideNavGroup, SideNavItem } from "../../../components/sideNav/SideNav";
import { usePrototypeNavigation } from "../../pageTypes/prototypeNavigation";
import { type PrototypeSession, PrototypeSessionContext } from "../../pageTypes/prototypeSession";
import { useScenario } from "../../scenario";
import { PrototypeApp } from "../PrototypeApp";
import { cmsEditorV2Prototype, cmsPrototype } from "../prototypes";
import { accountSections, CmsAccount } from "./account/CmsAccount";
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
import { CmsNewsV1 } from "./newsGrid/CmsNewsV1";
import { CmsNewsV1b } from "./newsGrid/CmsNewsV1b";
import { CmsNewsV2, CmsNewsV3, CmsNewsV4 } from "./newsGrid/CmsNewsV2";
import { findInTree, findTrail } from "./pageTreeState";
import { CmsUserDetail } from "./users/CmsUserDetail";
import { CmsUsers } from "./users/CmsUsers";
import { CmsUsersProvider, useCmsUsers } from "./users/CmsUsersContext";
import { getScopeSites, scopeDimensions, sites } from "./users/contentScope";
import { can, type CmsUser, getRoleLabels } from "./users/usersData";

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
    if (section === "account") {
        const accountSection = accountSections.find((candidate) => candidate.value === (id ?? "profile"));
        return accountSection != null ? <CmsAccount section={accountSection.value} /> : undefined;
    }
    if (section === "users" && id != null) {
        return <CmsUserDetail userId={id} />;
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
        case "users":
            return <CmsUsers />;
        default:
            return undefined;
    }
}

/** The right a user needs to see an entry of the navigation. */
const navPermissions: Record<string, string> = {
    "page-tree": "Page.read",
    "structured-data": "News.read",
    assets: "Asset.read",
    "main-navigation": "MainNavigation.update",
    redirects: "Redirect.read",
    translations: "Translation.update",
    users: "User.read",
    settings: "Settings.manage",
};

function filterNavItems(items: SideNavItem[], user: CmsUser): SideNavItem[] {
    return items
        .filter((item) => navPermissions[item.id] == null || can(user, navPermissions[item.id]))
        .map((item) => (item.children ? { ...item, children: filterNavItems(item.children, user) } : item));
}

/** The navigation as a user sees it: only the entries their rights allow. */
function getNavGroups(user: CmsUser): SideNavGroup[] {
    return cmsNavGroups.map((group) => ({ ...group, items: filterNavItems(group.items, user) })).filter((group) => group.items.length > 0);
}

/** The site the scope switcher starts in: the first one the user has a role for. */
function getFirstSite(user: CmsUser) {
    return user.roles.flatMap((assignment) => getScopeSites(assignment.scope))[0] ?? sites[0];
}

function ImpersonationBanner({ user }: { user: CmsUser }) {
    const { endImpersonation } = useCmsUsers();
    const prototype = usePrototypeNavigation();
    return (
        <Banner
            color="warning"
            icon={<Icon name="impersonate" />}
            action={
                <Button
                    size="small"
                    variant="outlined"
                    color="secondary"
                    onClick={() => {
                        endImpersonation();
                        prototype?.navigate(`users/${user.id}`);
                    }}
                >
                    End
                </Button>
            }
        >
            You're viewing the CMS as <strong>{user.name}</strong> ({getRoleLabels(user)}). Your changes are saved under your name.
        </Banner>
    );
}

// The page tree changes while the prototype runs, so its pages, e.g. one just added, open from the tree's current state
function CmsApp({ editorVersion }: { editorVersion: EditorVersion }) {
    const { pages, initialPages } = useCmsSite();
    const { currentUser, impersonatedUser } = useCmsUsers();
    const user = impersonatedUser ?? currentUser;
    const session: PrototypeSession = {
        userName: user.name,
        userRole: getRoleLabels(user),
        banner: impersonatedUser && <ImpersonationBanner user={impersonatedUser} />,
        scope: { dimensions: scopeDimensions, initialValue: Object.values(getFirstSite(user).values) },
        accountPageId: "account",
        userMenuLinks: [{ label: "MCP connections", icon: "hub", pageId: "account/connections" }],
    };
    return (
        <PrototypeSessionContext.Provider value={session}>
            <PrototypeApp
                prototype={editorVersion === "v2" ? cmsEditorV2Prototype : cmsPrototype}
                navGroups={getNavGroups(user)}
                renderPage={(pageId) => renderPage(pages, initialPages, pageId, editorVersion)}
                getPageLabel={(pageId) =>
                    pageId.startsWith("page-tree/")
                        ? (findTreePage(pages, pageId) ?? findOmittedSamplePage(initialPages, pageId))?.label
                        : getCmsPageLabel(pageId)
                }
            />
        </PrototypeSessionContext.Provider>
    );
}

/**
 * A classic website CMS: the overview, the page tree with the page editor, structured data (news) with list and form, and the asset
 * library with the detail page of an asset, the redirects that moving pages creates, and the users with their roles and rights.
 */
export function CmsPrototype({ editorVersion = "v1" }: { editorVersion?: EditorVersion }) {
    const scenario = useScenario();
    return (
        <CmsSiteProvider key={scenario} scenario={scenario}>
            <AssetLibraryProvider key={scenario} scenario={scenario}>
                <CmsUsersProvider>
                    <CmsApp editorVersion={editorVersion} />
                </CmsUsersProvider>
            </AssetLibraryProvider>
        </CmsSiteProvider>
    );
}
