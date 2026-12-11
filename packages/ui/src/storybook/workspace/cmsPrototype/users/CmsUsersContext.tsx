import { createContext, type PropsWithChildren, useContext, useState } from "react";

import { allSites } from "./contentScope";
import { type CmsUser, cmsUsers, currentUserId, type PermissionOverride, type RoleAssignment, type RoleId } from "./usersData";

interface CmsUsers {
    users: CmsUser[];
    currentUser: CmsUser;
    /** The user the signed-in user views the CMS as, if any. */
    impersonatedUser?: CmsUser;
    startImpersonation: (userId: string) => void;
    endImpersonation: () => void;
    setRoles: (userId: string, roles: RoleAssignment[]) => void;
    /** Allows or denies a right for one user; `undefined` goes back to what their roles say. */
    setOverride: (userId: string, permissionId: string, effect: PermissionOverride["effect"] | undefined) => void;
    inviteUser: (user: { name: string; email: string; roleId: RoleId }) => string;
}

const CmsUsersContext = createContext<CmsUsers | null>(null);

function today() {
    return new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function slug(text: string) {
    return text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

/** Keeps the users, their roles and rights, and whom the signed-in user views the CMS as, while moving between pages. */
export function CmsUsersProvider({ children }: PropsWithChildren) {
    const [users, setUsers] = useState(cmsUsers);
    const [impersonatedUserId, setImpersonatedUserId] = useState<string | null>(null);
    const currentUser = users.find((user) => user.id === currentUserId) as CmsUser;

    const updateUser = (userId: string, update: (user: CmsUser) => CmsUser) =>
        setUsers((current) => current.map((user) => (user.id === userId ? update(user) : user)));

    const value: CmsUsers = {
        users,
        currentUser,
        impersonatedUser: users.find((user) => user.id === impersonatedUserId),
        startImpersonation: setImpersonatedUserId,
        endImpersonation: () => setImpersonatedUserId(null),
        setRoles: (userId, roles) => updateUser(userId, (user) => ({ ...user, roles })),
        setOverride: (userId, permissionId, effect) =>
            updateUser(userId, (user) => {
                const others = user.overrides.filter((override) => override.permissionId !== permissionId);
                return {
                    ...user,
                    overrides: effect == null ? others : [...others, { permissionId, effect, by: currentUser.name, date: today() }],
                };
            }),
        inviteUser: ({ name, email, roleId }) => {
            const id = `${slug(name) || "user"}-${users.length + 1}`;
            setUsers((current) => [
                ...current,
                { id, name, email, source: "zitadel", status: "invited", roles: [{ roleId, scope: allSites }], overrides: [], created: today() },
            ]);
            return id;
        },
    };

    return <CmsUsersContext.Provider value={value}>{children}</CmsUsersContext.Provider>;
}

export function useCmsUsers() {
    const users = useContext(CmsUsersContext);
    if (users == null) {
        throw new Error("useCmsUsers needs a CmsUsersProvider around it.");
    }
    return users;
}

export function useCmsUser(userId: string) {
    return useCmsUsers().users.find((user) => user.id === userId);
}
