import { Fragment } from "react";

import { Banner } from "../../../components/banner/Banner";
import { Button } from "../../../components/button/Button";
import { EmptyState } from "../../../components/emptyState/EmptyState";
import { Icon } from "../../../components/icon/Icon";
import type { SideNavGroup, SideNavItem } from "../../../components/sideNav/SideNav";
import { PageTypeShell } from "../../pageTypes/PageTypeShell";
import { usePrototypeNavigation } from "../../pageTypes/prototypeNavigation";
import { type PrototypeSession, PrototypeSessionContext } from "../../pageTypes/prototypeSession";
import { useScenario } from "../../scenario";
import { PrototypeApp } from "../PrototypeApp";
import { cmsPrototype } from "../prototypes";
import { CmsAccountProvider } from "./account/AccountContext";
import { accountSections, CmsAccount } from "./account/CmsAccount";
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
import { CmsAccessProvider, useCmsAccess } from "./users/CmsAccessContext";
import { CmsUserDetail } from "./users/CmsUserDetail";
import { CmsUsers } from "./users/CmsUsers";
import { CmsUsersProvider, useCmsUsers } from "./users/CmsUsersContext";
import { formatSite, getSiteValue, scopeDimensions } from "./users/contentScope";
import { type CmsUser, getRoleLabels } from "./users/usersData";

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

function filterNavItems(items: SideNavItem[], canOpen: (pageId: string) => boolean): SideNavItem[] {
    return items
        .filter((item) => canOpen(item.id))
        .map((item) => (item.children ? { ...item, children: filterNavItems(item.children, canOpen) } : item));
}

/** The navigation as a user sees it: only the entries their rights allow. */
function getNavGroups(canOpen: (pageId: string) => boolean): SideNavGroup[] {
    return cmsNavGroups.map((group) => ({ ...group, items: filterNavItems(group.items, canOpen) })).filter((group) => group.items.length > 0);
}

/** Doesn't say whether the page exists, so that users don't learn about parts of the CMS they have no access to. */
function PageNotAvailable() {
    return (
        <PageTypeShell currentId="">
            <EmptyState
                icon={<Icon name="page-search" />}
                title="This page isn’t available"
                description="It doesn’t exist, or you don’t have access to it in this scope."
                actions={<Button href="#dashboard">Go to the overview</Button>}
            />
        </PageTypeShell>
    );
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
                    onClick={() =>
                        prototype?.confirmLeave?.(() => {
                            endImpersonation();
                            prototype.navigate(`users/${user.id}`);
                        })
                    }
                >
                    End
                </Button>
            }
        >
            You're viewing the CMS as <strong>{user.name}</strong> ({getRoleLabels(user)}). Your changes are saved under your name.
        </Banner>
    );
}

// The page tree and the users change while the prototype runs, so their pages, e.g. of a user just invited, open from the current state
function CmsApp() {
    const { pages, initialPages } = useCmsSite();
    const { users, impersonatedUser } = useCmsUsers();
    const { user, site, sites, setSite, canOpen, getAccessKey } = useCmsAccess();
    const findSite = (value: string[]) => sites.find((candidate) => getSiteValue(candidate).join() === value.join());
    const session: PrototypeSession = {
        userName: user.name,
        userRole: getRoleLabels(user),
        banner: impersonatedUser && <ImpersonationBanner user={impersonatedUser} />,
        scope: {
            dimensions: scopeDimensions,
            scopes: sites.map(getSiteValue),
            value: getSiteValue(site),
            onChange: (value) => {
                const nextSite = findSite(value);
                if (nextSite != null) {
                    setSite(nextSite.id);
                }
            },
            replacesPage: (value, pageId) => getAccessKey(pageId) !== getAccessKey(pageId, findSite(value)),
        },
        assistant: {
            app: "website",
            scope: formatSite(site),
            suggestions: ["What changed since yesterday?", "Which pages haven't been reviewed for long?", "Summarize the latest news"],
        },
        accountPageId: "account",
        userMenuLinks: [{ label: "MCP connections", icon: "hub", pageId: "account/connections" }],
    };
    return (
        <PrototypeSessionContext.Provider value={session}>
            <PrototypeApp
                prototype={cmsPrototype}
                navGroups={getNavGroups(canOpen)}
                canOpen={canOpen}
                // The account's sections are tabs of one page, so the focus stays on the tab
                getPageKey={(pageId) => (pageId.startsWith("account/") ? "account" : pageId)}
                renderPage={(pageId) => {
                    if (!canOpen(pageId)) {
                        return <PageNotAvailable />;
                    }
                    const page = renderPage(pages, initialPages, pageId);
                    // Starts afresh when the rights change, so that no draft, selection, or undo stays that the user may not have anymore
                    return page != null ? <Fragment key={getAccessKey(pageId)}>{page}</Fragment> : undefined;
                }}
                getPageLabel={(pageId) => {
                    if (!canOpen(pageId)) {
                        return "Page not available";
                    }
                    const [section, id] = pageId.split("/");
                    if (section === "page-tree" && id != null) {
                        return (findTreePage(pages, pageId) ?? findOmittedSamplePage(initialPages, pageId))?.label;
                    }
                    if (section === "users" && id != null) {
                        return users.find((candidate) => candidate.id === id)?.name;
                    }
                    return getCmsPageLabel(pageId);
                }}
            />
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
            <CmsUsersProvider>
                <CmsAccessProvider>
                    <AssetLibraryProvider key={scenario} scenario={scenario}>
                        <CmsAccountProvider>
                            <CmsApp />
                        </CmsAccountProvider>
                    </AssetLibraryProvider>
                </CmsAccessProvider>
            </CmsUsersProvider>
        </CmsSiteProvider>
    );
}
