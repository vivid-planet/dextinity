import { createContext, type PropsWithChildren, useContext, useState } from "react";

import { allSites } from "./contentScope";
import { type CmsUser, cmsUsers, currentUserId, type RoleAssignment, type RoleId, today } from "./usersData";

interface CmsUsers {
    users: CmsUser[];
    currentUser: CmsUser;
    /** The user the signed-in user views the CMS as, if any. */
    impersonatedUser?: CmsUser;
    startImpersonation: (userId: string) => void;
    endImpersonation: () => void;
    setRoles: (userId: string, roles: RoleAssignment[]) => void;
    inviteUser: (user: { name: string; email: string; roleId: RoleId }) => string;
}

const CmsUsersContext = createContext<CmsUsers | null>(null);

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
        inviteUser: ({ name, email, roleId }) => {
            const id = `${slug(name) || "user"}-${users.length + 1}`;
            setUsers((current) => [
                ...current,
                { id, name, email, source: "zitadel", status: "invited", roles: [{ roleId, scope: allSites, overrides: [] }], created: today() },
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
