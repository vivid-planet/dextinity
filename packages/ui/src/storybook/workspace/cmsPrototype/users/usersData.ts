import type { IconName } from "../../../../components/icon/iconRegistry";

/** A CASL subject, as the API checks it. */
export type PermissionSubject = "Page" | "News" | "Asset" | "Redirect" | "MainNavigation" | "Translation" | "User" | "Settings";

/** A CASL action. */
export type PermissionAction = "read" | "update" | "publish" | "delete" | "manage" | "impersonate";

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

export const allPermissions = permissionAreas.flatMap((permissionArea) => permissionArea.permissions);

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

/** One layer of the project's content scope, e.g. country or language; a project can have any number of them. */
export interface ScopeDimension {
    key: string;
    label: string;
    /** For "all …", e.g. "countries". */
    pluralLabel: string;
    options: { value: string; label: string }[];
}

/** The layers of the content scope, as the top bar's scope switcher shows them. */
export const scopeDimensions: ScopeDimension[] = [
    {
        key: "country",
        label: "Country",
        pluralLabel: "countries",
        options: [
            { value: "at", label: "Austria" },
            { value: "de", label: "Germany" },
            { value: "ch", label: "Switzerland" },
        ],
    },
    {
        key: "language",
        label: "Language",
        pluralLabel: "languages",
        options: [
            { value: "de", label: "German" },
            { value: "en", label: "English" },
            { value: "fr", label: "French" },
        ],
    },
];

/** Where a role applies: the chosen values of each layer; a layer that is missing or empty means all its values, also ones added later. */
export type ContentScope = Record<string, string[]>;

export interface RoleAssignment {
    roleId: RoleId;
    scope: ContentScope;
}

function restrictedDimensions(scope: ContentScope) {
    return scopeDimensions.filter((dimension) => (scope[dimension.key] ?? []).length > 0);
}

function formatDimension(dimension: ScopeDimension, scope: ContentScope) {
    const values = scope[dimension.key] ?? [];
    return values.length === 0
        ? `all ${dimension.pluralLabel}`
        : values.map((value) => dimension.options.find((option) => option.value === value)?.label ?? value).join(", ");
}

/** E.g. "All sites", or "Austria · all languages". */
export function formatScope(scope: ContentScope) {
    if (restrictedDimensions(scope).length === 0) {
        return "All sites";
    }
    const text = scopeDimensions.map((dimension) => formatDimension(dimension, scope)).join(" · ");
    return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

/** Only the layers that are restricted, e.g. "Austria"; empty for all sites. */
export function formatScopeShort(scope: ContentScope) {
    return restrictedDimensions(scope)
        .map((dimension) => formatDimension(dimension, scope))
        .join(" · ");
}

/** How many sites, i.e. combinations of all layers, the scope covers. */
export function countScopeSites(scope: ContentScope) {
    return scopeDimensions.reduce((count, dimension) => count * ((scope[dimension.key] ?? []).length || dimension.options.length), 1);
}

/** A right given to or taken from one user, on top of their roles. */
export interface PermissionOverride {
    permissionId: string;
    effect: "grant" | "revoke";
    by: string;
    date: string;
}

export type UserSource = "zitadel" | "entra";

export const sourceLabels: Record<UserSource, string> = { zitadel: "Dextinity", entra: "Microsoft Entra ID" };

export type UserStatus = "active" | "invited" | "deactivated";

export interface CmsUser {
    id: string;
    name: string;
    email: string;
    source: UserSource;
    status: UserStatus;
    roles: RoleAssignment[];
    overrides: PermissionOverride[];
    /** For users from Entra ID: the groups that gave them their roles. */
    groups?: string[];
    lastSignIn?: string;
    created: string;
    lastSync?: string;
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
        roles: [{ roleId: "administrator", scope: {} }],
        overrides: [],
        lastSignIn: "Just now",
        created: "12 Jan 2025",
    },
    {
        id: "anna-klein",
        name: "Anna Klein",
        email: "anna.klein@pixelwerk.example",
        source: "zitadel",
        status: "active",
        roles: [{ roleId: "editor", scope: {} }],
        overrides: [{ permissionId: "Page.delete", effect: "revoke", by: "Max Mustermann", date: "3 Nov 2026" }],
        lastSignIn: "12 min ago",
        created: "4 Mar 2025",
    },
    {
        id: "jonas-weber",
        name: "Jonas Weber",
        email: "jonas.weber@pixelwerk.example",
        source: "zitadel",
        status: "active",
        roles: [{ roleId: "author", scope: { country: ["at"] } }],
        overrides: [{ permissionId: "News.publish", effect: "grant", by: "Max Mustermann", date: "18 Nov 2026" }],
        lastSignIn: "Yesterday, 16:40",
        created: "22 Aug 2025",
    },
    {
        id: "sophie-gruber",
        name: "Sophie Gruber",
        email: "sophie.gruber@pixelwerk.example",
        source: "zitadel",
        status: "active",
        roles: [{ roleId: "translator", scope: { country: ["ch"], language: ["fr"] } }],
        overrides: [],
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
            { roleId: "editor", scope: { country: ["de"] } },
            { roleId: "translator", scope: { language: ["en"] } },
        ],
        overrides: [],
        lastSignIn: "28 Nov 2026",
        created: "17 Jun 2025",
    },
    {
        id: "eva-steiner",
        name: "Eva Steiner",
        email: "eva.steiner@kunde.example",
        source: "entra",
        status: "active",
        roles: [{ roleId: "editor", scope: {} }],
        overrides: [],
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
        roles: [{ roleId: "administrator", scope: {} }],
        overrides: [],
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
            { roleId: "author", scope: {} },
            { roleId: "viewer", scope: {} },
        ],
        overrides: [],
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
        roles: [{ roleId: "author", scope: {} }],
        overrides: [],
        created: "8 Dec 2026",
    },
    {
        id: "clara-hofer",
        name: "Clara Hofer",
        email: "clara.hofer@pixelwerk.example",
        source: "zitadel",
        status: "deactivated",
        roles: [{ roleId: "editor", scope: { country: ["at"], language: ["de"] } }],
        overrides: [],
        lastSignIn: "14 Jul 2026",
        created: "3 Mar 2025",
    },
];

/** Where a user's permission comes from. */
export interface PermissionGrant {
    permission: Permission;
    allowed: boolean;
    /** The user's roles that grant it. */
    fromRoles: RoleAssignment[];
    override?: PermissionOverride;
}

export function getPermissionGrant(user: CmsUser, permission: Permission): PermissionGrant {
    const fromRoles = user.roles.filter((assignment) => findRole(assignment.roleId).permissionIds.includes(permission.id));
    const override = user.overrides.find((candidate) => candidate.permissionId === permission.id);
    const allowed = override != null ? override.effect === "grant" : fromRoles.length > 0;
    return { permission, allowed, fromRoles, override };
}

export function can(user: CmsUser, permissionId: string) {
    const permission = findPermission(permissionId);
    return permission != null && getPermissionGrant(user, permission).allowed;
}

function caslConditions(scope: ContentScope) {
    const conditions = restrictedDimensions(scope).map(
        (dimension) => `${dimension.key}: { $in: [${(scope[dimension.key] ?? []).map((value) => `"${value}"`).join(", ")}] }`,
    );
    return conditions.length === 0 ? "" : `, { scope: { ${conditions.join(", ")} } }`;
}

/** The user's abilities as the API defines them with CASL. */
export function getCaslRules(user: CmsUser) {
    const lines: string[] = [];
    for (const assignment of user.roles) {
        lines.push(`// Role: ${findRole(assignment.roleId).label} · ${formatScope(assignment.scope)}`);
        for (const permissionId of findRole(assignment.roleId).permissionIds) {
            const permission = findPermission(permissionId);
            if (permission != null) {
                lines.push(`can("${permission.action}", "${permission.subject}"${caslConditions(assignment.scope)});`);
            }
        }
    }
    if (user.overrides.length > 0) {
        lines.push(`// Rights of ${user.name} only`);
        for (const override of user.overrides) {
            const permission = findPermission(override.permissionId);
            if (permission != null) {
                lines.push(`${override.effect === "grant" ? "can" : "cannot"}("${permission.action}", "${permission.subject}");`);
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
    if (user.roles.some((assignment) => assignment.roleId === "administrator")) {
        return "Administrators can't be viewed as, to keep their rights protected.";
    }
    return undefined;
}

export function getRoleLabels(user: CmsUser) {
    return user.roles.map((assignment) => findRole(assignment.roleId).label).join(", ");
}
