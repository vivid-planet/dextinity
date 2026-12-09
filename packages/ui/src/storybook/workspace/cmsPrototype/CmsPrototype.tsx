import { Banner } from "../../../components/banner/Banner";
import { Button } from "../../../components/button/Button";
import { Icon } from "../../../components/icon/Icon";
import type { SideNavGroup, SideNavItem } from "../../../components/sideNav/SideNav";
import { usePrototypeNavigation } from "../../pageTypes/prototypeNavigation";
import { type PrototypeSession, PrototypeSessionContext } from "../../pageTypes/prototypeSession";
import { useScenario } from "../../scenario";
import { PrototypeApp } from "../PrototypeApp";
import { cmsPrototype } from "../prototypes";
import { AssetDetail } from "./assetLibrary/AssetDetail";
import { AssetLibrary } from "./assetLibrary/AssetLibrary";
import { AssetLibraryProvider } from "./assetLibrary/AssetLibraryContext";
import { CmsDashboard } from "./CmsDashboard";
import { cmsNavGroups, findArticle, findPage } from "./cmsData";
import { CmsNews } from "./CmsNews";
import { CmsNewsEditor } from "./CmsNewsEditor";
import { CmsPageEditor } from "./CmsPageEditor";
import { CmsPageTree } from "./CmsPageTree";
import { CmsRedirects } from "./CmsRedirects";
import { CmsSiteProvider } from "./CmsSiteContext";
import { CmsRoles } from "./users/CmsRoles";
import { CmsUserDetail } from "./users/CmsUserDetail";
import { CmsUsers } from "./users/CmsUsers";
import { CmsUsersProvider, useCmsUsers } from "./users/CmsUsersContext";
import { getScopeSites, scopeDimensions, sites } from "./users/contentScope";
import { can, type CmsUser, getRoleLabels } from "./users/usersData";

function renderPage(pageId: string) {
    const [section, id] = pageId.split("/");
    const page = section === "page-tree" && id != null ? findPage(id) : undefined;
    if (page) {
        return <CmsPageEditor page={page} />;
    }
    if (section === "assets" && id != null) {
        return <AssetDetail assetId={id} />;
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
        case "assets":
            return <AssetLibrary />;
        case "redirects":
            return <CmsRedirects />;
        case "users":
            return <CmsUsers />;
        case "roles":
            return <CmsRoles />;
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
    roles: "User.read",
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

function CmsApp() {
    const { currentUser, impersonatedUser } = useCmsUsers();
    const user = impersonatedUser ?? currentUser;
    const session: PrototypeSession = {
        userName: user.name,
        userRole: getRoleLabels(user),
        banner: impersonatedUser && <ImpersonationBanner user={impersonatedUser} />,
        scope: { dimensions: scopeDimensions, initialValue: Object.values(getFirstSite(user).values) },
    };
    return (
        <PrototypeSessionContext.Provider value={session}>
            <PrototypeApp prototype={cmsPrototype} navGroups={getNavGroups(user)} renderPage={renderPage} />
        </PrototypeSessionContext.Provider>
    );
}

/**
 * A classic website CMS: the overview, the page tree with the page editor, structured data (news) with list and form, and the asset
 * library with the detail page of an asset, the redirects that moving pages creates, and the users with their roles and rights.
 */
export function CmsPrototype() {
    const scenario = useScenario();
    return (
        <CmsSiteProvider key={scenario} scenario={scenario}>
            <AssetLibraryProvider key={scenario} scenario={scenario}>
                <CmsUsersProvider>
                    <CmsApp />
                </CmsUsersProvider>
            </AssetLibraryProvider>
        </CmsSiteProvider>
    );
}
