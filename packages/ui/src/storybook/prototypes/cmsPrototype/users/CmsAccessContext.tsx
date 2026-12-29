import { createContext, type PropsWithChildren, useContext, useState } from "react";

import { useCmsUsers } from "./CmsUsersContext";
import { getScopeSites, type Site, sites } from "./contentScope";
import { canOnSite, type CmsUser, permissionAreas } from "./usersData";

/** The right a user needs to open a section of the CMS; sections that aren't listed are open to everyone. */
const sectionPermissions: Record<string, string> = {
    "page-tree": "Page.read",
    "structured-data": "News.read",
    news: "News.read",
    events: "News.read",
    products: "News.read",
    assets: "Asset.read",
    "main-navigation": "MainNavigation.update",
    redirects: "Redirect.read",
    translations: "Translation.update",
    users: "User.read",
    settings: "Settings.manage",
};

interface CmsAccess {
    /** The user whose rights apply: the one the signed-in user views the CMS as, or else the signed-in user. */
    user: CmsUser;
    /** The site the scope switcher shows. */
    site: Site;
    /** The sites the user has access to. */
    sites: Site[];
    setSite: (siteId: string) => void;
    /** Whether the user has a right on a site, by default the current one. */
    can: (permissionId: string, onSite?: Site) => boolean;
    /** Whether the user may open a page of the prototype, e.g. `news` or `page-tree/home`. */
    canOpen: (pageId: string) => boolean;
    /** Identifies the user and their rights on what a page shows, by default on the current site. */
    getAccessKey: (pageId: string, onSite?: Site) => string;
}

const CmsAccessContext = createContext<CmsAccess | null>(null);

/** Knows what the current user may see and do on the current site. The pages leave out or lock everything else. */
export function CmsAccessProvider({ children }: PropsWithChildren) {
    const { currentUser, impersonatedUser } = useCmsUsers();
    const user = impersonatedUser ?? currentUser;
    // Per user, so that ending “View as” returns to the site chosen before
    const [siteIds, setSiteIds] = useState<Record<string, string>>({});
    const siteId = siteIds[user.id] ?? siteIds[currentUser.id];
    const userSites = [...new Set(user.roles.flatMap((assignment) => getScopeSites(assignment.scope)))];
    const site = userSites.find((candidate) => candidate.id === siteId) ?? userSites[0] ?? sites[0];
    const can = (permissionId: string, onSite = site) => canOnSite(user, permissionId, onSite);

    const value: CmsAccess = {
        user,
        site,
        sites: userSites,
        setSite: (nextSiteId) => setSiteIds((current) => ({ ...current, [user.id]: nextSiteId })),
        can,
        canOpen: (pageId) => {
            const permission = pageId === "news/new" ? "News.update" : sectionPermissions[pageId.split("/")[0]];
            return permission == null || can(permission);
        },
        getAccessKey: (pageId, onSite) => {
            const subject = sectionPermissions[pageId.split("/")[0]]?.split(".")[0];
            const permissions = permissionAreas.find((permissionArea) => permissionArea.subject === subject)?.permissions ?? [];
            return [user.id, ...permissions.map((permission) => permission.id).filter((id) => can(id, onSite))].join(" ");
        },
    };
    return <CmsAccessContext.Provider value={value}>{children}</CmsAccessContext.Provider>;
}

export function useCmsAccess() {
    const access = useContext(CmsAccessContext);
    if (access == null) {
        throw new Error("useCmsAccess needs a CmsAccessProvider around it.");
    }
    return access;
}

/** Whether to offer viewing the CMS as someone; not while already doing so, since that would lead past the viewed user's rights. */
export function useCanImpersonate() {
    const { impersonatedUser } = useCmsUsers();
    return useCmsAccess().can("User.impersonate") && impersonatedUser == null;
}
