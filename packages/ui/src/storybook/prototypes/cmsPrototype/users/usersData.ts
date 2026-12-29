import type { IconName } from "../../../../components/icon/iconRegistry";
import { allSites, type ContentScope, formatCaslCondition, formatScope, getScopeSites, layers, pickedSites, type Site } from "./contentScope";

/** A CASL subject, as the API checks it. */
type PermissionSubject = "Page" | "News" | "Asset" | "Redirect" | "MainNavigation" | "Translation" | "User" | "Settings";

/** A CASL action. */
type PermissionAction = "read" | "update" | "publish" | "delete" | "manage" | "impersonate";

export interface Permission {
    /** `<subject>.<action>`, e.g. `Page.publish`. */
    id: string;
    subject: PermissionSubject;
    action: PermissionAction;
    /** The action as people say it, e.g. "Publish". */
    label: string;
    /** What it allows, as a sentence, e.g. "Publish pages and take them offline". */
    description: string;
}

/** The permissions of one subject, as the views group them. */
export interface PermissionArea {
    subject: PermissionSubject;
    label: string;
    icon: IconName;
    permissions: Permission[];
}

function area(subject: PermissionSubject, label: string, icon: IconName, actions: [PermissionAction, string, string][]): PermissionArea {
    return {
        subject,
        label,
        icon,
        permissions: actions.map(([action, actionLabel, description]) => ({
            id: `${subject}.${action}`,
            subject,
            action,
            label: actionLabel,
            description,
        })),
    };
}

export const permissionAreas: PermissionArea[] = [
    area("Page", "Pages", "sitemap", [
        ["read", "View", "See the page tree and open pages"],
        ["update", "Edit", "Create pages, change their content, and move them"],
        ["publish", "Publish", "Put pages online and take them offline"],
        ["delete", "Delete", "Delete pages and the pages below them"],
    ]),
    area("News", "News & structured data", "braces", [
        ["read", "View", "See news, events, and products"],
        ["update", "Edit", "Create entries and change them"],
        ["publish", "Publish", "Put entries online and take them offline"],
        ["delete", "Delete", "Delete entries"],
    ]),
    area("Asset", "Assets", "images", [
        ["read", "View", "See the asset library"],
        ["update", "Upload & edit", "Upload files, crop images, and change alt texts"],
        ["delete", "Delete", "Delete files, also ones used on pages"],
    ]),
    area("Redirect", "Redirects", "forward", [
        ["read", "View", "See the redirects"],
        ["update", "Create & edit", "Create redirects and change them"],
    ]),
    area("MainNavigation", "Main navigation", "menu", [["update", "Edit", "Change the website's main navigation"]]),
    area("Translation", "Translations", "translate", [["update", "Edit", "Translate the website's texts"]]),
    area("User", "Users", "user", [
        ["read", "View", "See the users and their roles"],
        ["manage", "Manage", "Invite users and change their roles and rights"],
        ["impersonate", "View as user", "See the CMS as another user sees it, to help them"],
    ]),
    area("Settings", "Settings", "gear", [["manage", "Change", "Change the project's settings"]]),
];

const allPermissions = permissionAreas.flatMap((permissionArea) => permissionArea.permissions);

export function findPermission(id: string) {
    return allPermissions.find((permission) => permission.id === id);
}

export function findPermissionArea(permissionId: string) {
    return permissionAreas.find((permissionArea) => permissionArea.permissions.some((permission) => permission.id === permissionId));
}

export type RoleId = "administrator" | "editor" | "author" | "translator" | "viewer";

export interface Role {
    id: RoleId;
    label: string;
    /** Who the role is for, in one sentence. */
    summary: string;
    icon: IconName;
    permissionIds: string[];
    /** The Entra ID group whose members get the role. */
    externalGroup: string;
}

const readAll = ["Page.read", "News.read", "Asset.read", "Redirect.read"];

export const roles: Role[] = [
    {
        id: "administrator",
        label: "Administrator",
        summary: "Can do everything, including managing users and settings.",
        icon: "key",
        permissionIds: allPermissions.map((permission) => permission.id),
        externalGroup: "CMS-Admins",
    },
    {
        id: "editor",
        label: "Editor",
        summary: "Writes and publishes content, and keeps the navigation and redirects up to date.",
        icon: "edit",
        permissionIds: [
            ...readAll,
            "Page.update",
            "Page.publish",
            "Page.delete",
            "News.update",
            "News.publish",
            "News.delete",
            "Asset.update",
            "Asset.delete",
            "Redirect.update",
            "MainNavigation.update",
        ],
        externalGroup: "CMS-Editors",
    },
    {
        id: "author",
        label: "Author",
        summary: "Writes content; an editor puts it online.",
        icon: "pencil-line",
        permissionIds: [...readAll, "Page.update", "News.update", "Asset.update"],
        externalGroup: "CMS-Authors",
    },
    {
        id: "translator",
        label: "Translator",
        summary: "Translates the texts of pages and the website.",
        icon: "translate",
        permissionIds: ["Page.read", "News.read", "Translation.update"],
        externalGroup: "CMS-Translators",
    },
    {
        id: "viewer",
        label: "Viewer",
        summary: "Looks at everything, changes nothing.",
        icon: "eye",
        permissionIds: readAll,
        externalGroup: "CMS-Viewers",
    },
];

export function findRole(id: RoleId) {
    return roles.find((role) => role.id === id) as Role;
}

/** A right given or taken away on one access, on top of its role. */
export interface PermissionOverride {
    permissionId: string;
    effect: "grant" | "revoke";
    by: string;
    date: string;
}

/** An access of a user: a role as the base, the sites it applies to, and the rights adjusted for exactly this combination. */
export interface RoleAssignment {
    roleId: RoleId;
    scope: ContentScope;
    overrides: PermissionOverride[];
}

export type UserSource = "zitadel" | "entra";

export const sourceLabels: Record<UserSource, string> = { zitadel: "Dextinity", entra: "Microsoft Entra ID" };

type UserStatus = "active" | "invited" | "deactivated";

export interface CmsUser {
    id: string;
    name: string;
    email: string;
    source: UserSource;
    status: UserStatus;
    roles: RoleAssignment[];
    /** For users from Entra ID: the groups that gave them their roles. */
    groups?: string[];
    lastSignIn?: string;
    created: string;
    lastSync?: string;
}

export function today() {
    return new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** The user who is signed in to the prototype. */
export const currentUserId = "max-mustermann";

export const cmsUsers: CmsUser[] = [
    {
        id: "max-mustermann",
        name: "Max Mustermann",
        email: "max.mustermann@pixelwerk.example",
        source: "zitadel",
        status: "active",
        roles: [{ roleId: "administrator", scope: allSites, overrides: [] }],
        lastSignIn: "Just now",
        created: "12 Jan 2025",
    },
    {
        id: "anna-klein",
        name: "Anna Klein",
        email: "anna.klein@pixelwerk.example",
        source: "zitadel",
        status: "active",
        roles: [
            {
                roleId: "editor",
                scope: allSites,
                overrides: [{ permissionId: "Page.delete", effect: "revoke", by: "Max Mustermann", date: "3 Nov 2026" }],
            },
        ],
        lastSignIn: "12 min ago",
        created: "4 Mar 2025",
    },
    {
        id: "jonas-weber",
        name: "Jonas Weber",
        email: "jonas.weber@pixelwerk.example",
        source: "zitadel",
        status: "active",
        roles: [
            {
                roleId: "author",
                scope: layers({ country: ["at"] }),
                overrides: [{ permissionId: "News.publish", effect: "grant", by: "Max Mustermann", date: "18 Nov 2026" }],
            },
        ],
        lastSignIn: "Yesterday, 16:40",
        created: "22 Aug 2025",
    },
    {
        id: "sophie-gruber",
        name: "Sophie Gruber",
        email: "sophie.gruber@pixelwerk.example",
        source: "zitadel",
        status: "active",
        roles: [{ roleId: "translator", scope: layers({ country: ["ch"], language: ["fr"] }), overrides: [] }],
        lastSignIn: "2 Dec 2026",
        created: "9 Feb 2026",
    },
    {
        id: "lukas-huber",
        name: "Lukas Huber",
        email: "lukas.huber@pixelwerk.example",
        source: "zitadel",
        status: "active",
        roles: [
            { roleId: "editor", scope: layers({ brand: ["nordlicht"] }), overrides: [] },
            { roleId: "translator", scope: pickedSites("alpina-at-en", "nordlicht-de-en"), overrides: [] },
        ],
        lastSignIn: "28 Nov 2026",
        created: "17 Jun 2025",
    },
    {
        id: "eva-steiner",
        name: "Eva Steiner",
        email: "eva.steiner@kunde.example",
        source: "entra",
        status: "active",
        roles: [{ roleId: "editor", scope: allSites, overrides: [] }],
        groups: ["CMS-Editors"],
        lastSignIn: "Today, 09:12",
        created: "1 Oct 2026",
        lastSync: "Today, 09:12",
    },
    {
        id: "thomas-bauer",
        name: "Thomas Bauer",
        email: "thomas.bauer@kunde.example",
        source: "entra",
        status: "active",
        roles: [{ roleId: "administrator", scope: allSites, overrides: [] }],
        groups: ["CMS-Admins"],
        lastSignIn: "5 Dec 2026",
        created: "1 Oct 2026",
        lastSync: "5 Dec 2026",
    },
    {
        id: "marie-wagner",
        name: "Marie Wagner",
        email: "marie.wagner@kunde.example",
        source: "entra",
        status: "active",
        roles: [
            { roleId: "author", scope: allSites, overrides: [] },
            { roleId: "viewer", scope: allSites, overrides: [] },
        ],
        groups: ["CMS-Authors", "CMS-Viewers"],
        lastSignIn: "1 Dec 2026",
        created: "14 Oct 2026",
        lastSync: "1 Dec 2026",
    },
    {
        id: "felix-lang",
        name: "Felix Lang",
        email: "felix.lang@pixelwerk.example",
        source: "zitadel",
        status: "invited",
        roles: [{ roleId: "author", scope: allSites, overrides: [] }],
        created: "8 Dec 2026",
    },
    {
        id: "clara-hofer",
        name: "Clara Hofer",
        email: "clara.hofer@pixelwerk.example",
        source: "zitadel",
        status: "deactivated",
        roles: [{ roleId: "editor", scope: layers({ brand: ["alpina"], country: ["at"] }), overrides: [] }],
        lastSignIn: "14 Jul 2026",
        created: "3 Mar 2025",
    },
];

/** Whether an access allows a right: by its role, unless the right was adjusted for this access. */
export function getAssignmentGrant(assignment: RoleAssignment, permissionId: string) {
    const roleAllows = findRole(assignment.roleId).permissionIds.includes(permissionId);
    const override = assignment.overrides.find((candidate) => candidate.permissionId === permissionId);
    return { roleAllows, override, allowed: override != null ? override.effect === "grant" : roleAllows };
}

/** Where a user's permission comes from. */
export interface PermissionGrant {
    permission: Permission;
    allowed: boolean;
    /** The accesses that allow it. */
    fromAssignments: RoleAssignment[];
    /** Whether an adjusted right on an access changes the result compared to the roles alone. */
    adjusted: boolean;
}

export function getPermissionGrant(user: CmsUser, permission: Permission): PermissionGrant {
    const grants = user.roles.map((assignment) => ({ assignment, ...getAssignmentGrant(assignment, permission.id) }));
    const fromAssignments = grants.filter((grant) => grant.allowed).map((grant) => grant.assignment);
    const allowed = fromAssignments.length > 0;
    const allowedByRoles = grants.some((grant) => grant.roleAllows);
    return { permission, allowed, fromAssignments, adjusted: grants.some((grant) => grant.override != null) && allowed !== allowedByRoles };
}

// Assets, users, and settings belong to the whole project, not to a site
const projectWideSubjects: PermissionSubject[] = ["Asset", "User", "Settings"];

export function isProjectWide(permission: Permission) {
    return projectWideSubjects.includes(permission.subject);
}

/** Whether a user has a right on a site: through an access that covers the site, or through any access for what the sites share. */
export function canOnSite(user: CmsUser, permissionId: string, site: Site) {
    const permission = findPermission(permissionId);
    const appliesEverywhere = permission != null && isProjectWide(permission);
    return user.roles.some(
        (assignment) => getAssignmentGrant(assignment, permissionId).allowed && (appliesEverywhere || getScopeSites(assignment.scope).includes(site)),
    );
}

function caslConditions(scope: ContentScope) {
    const condition = formatCaslCondition(scope);
    return condition === "" ? "" : `, ${condition}`;
}

/** The user's abilities as the API defines them with CASL: one block per access, its role's rights adjusted for its sites. */
export function getCaslRules(user: CmsUser) {
    const lines: string[] = [];
    for (const assignment of user.roles) {
        const adjusted = assignment.overrides.length > 0 ? `, ${assignment.overrides.length} adjusted` : "";
        lines.push(`// ${findRole(assignment.roleId).label} · ${formatScope(assignment.scope)}${adjusted}`);
        for (const permission of allPermissions) {
            if (getAssignmentGrant(assignment, permission.id).allowed) {
                lines.push(
                    `can("${permission.action}", "${permission.subject}"${isProjectWide(permission) ? "" : caslConditions(assignment.scope)});`,
                );
            }
        }
    }
    return lines.join("\n");
}

/** Why the signed-in user can't view the CMS as this user, or `undefined` when they can. */
export function getImpersonationBlocker(user: CmsUser) {
    if (user.id === currentUserId) {
        return "That's you.";
    }
    if (user.status !== "active") {
        return user.status === "invited" ? `${user.name} hasn’t accepted the invitation yet.` : `${user.name} is deactivated.`;
    }
    if (user.roles.length === 0) {
        return `${user.name} has no access yet.`;
    }
    if (user.roles.some((assignment) => assignment.roleId === "administrator")) {
        return "Administrators can't be viewed as, to keep their rights protected.";
    }
    return undefined;
}

export function getRoleLabels(user: CmsUser) {
    return user.roles.map((assignment) => findRole(assignment.roleId).label).join(", ");
}
