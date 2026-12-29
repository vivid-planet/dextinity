import { useState } from "react";

import { Avatar } from "../../../../components/avatar/Avatar";
import { Button } from "../../../../components/button/Button";
import { Chip } from "../../../../components/chip/Chip";
import { EmptyState } from "../../../../components/emptyState/EmptyState";
import { FilterBar } from "../../../../components/filterBar/FilterBar";
import { FilterChip } from "../../../../components/filterChip/FilterChip";
import { Icon } from "../../../../components/icon/Icon";
import { ListLayout } from "../../../../components/listLayout/ListLayout";
import { MenuItem } from "../../../../components/menu/MenuItem";
import { PageHeader } from "../../../../components/pageHeader/PageHeader";
import { Panel } from "../../../../components/panel/Panel";
import { TableActionsCell } from "../../../../components/table/TableActionsCell";
import { TableBody } from "../../../../components/table/TableBody";
import { TableCell } from "../../../../components/table/TableCell";
import { TableHeader } from "../../../../components/table/TableHeader";
import { TableHeaderCell } from "../../../../components/table/TableHeaderCell";
import { type TableColumnWidth, TableRoot } from "../../../../components/table/TableRoot";
import { TableRow } from "../../../../components/table/TableRow";
import { TableRowLink } from "../../../../components/table/TableRowLink";
import { PageTypeShell } from "../../../pageTypes/PageTypeShell";
import { usePrototypeNavigation } from "../../../pageTypes/prototypeNavigation";
import { useCanImpersonate, useCmsAccess } from "./CmsAccessContext";
import { useCmsUsers } from "./CmsUsersContext";
import { formatScopeShort } from "./contentScope";
import { ImpersonateDialog } from "./ImpersonateDialog";
import { InviteUserDialog } from "./InviteUserDialog";
import { RolesDialog } from "./RolesDialog";
import styles from "./users.module.scss";
import { type CmsUser, findRole, getImpersonationBlocker, sourceLabels, type UserSource } from "./usersData";

export function UserStatusChip({ user }: { user: CmsUser }) {
    if (user.status === "invited") {
        return (
            <Chip size="small" color="info" variant="outlined">
                Invited
            </Chip>
        );
    }
    if (user.status === "deactivated") {
        return (
            <Chip size="small" color="secondary" variant="outlined">
                Deactivated
            </Chip>
        );
    }
    return null;
}

export function UserSourceLabel({ source }: { source: UserSource }) {
    return (
        <span className={styles.source}>
            <Icon name={source === "entra" ? "globe-lock" : "shield-check"} />
            {sourceLabels[source]}
        </span>
    );
}

export function UserRoleChips({ user }: { user: CmsUser }) {
    return (
        <span className={styles.roleChips}>
            {user.roles.map((assignment, index) => (
                <Chip key={index} size="small" variant="outlined" color="secondary" startIcon={<Icon name={findRole(assignment.roleId).icon} />}>
                    {findRole(assignment.roleId).label}
                    {formatScopeShort(assignment.scope) !== "" && <span className={styles.muted}> · {formatScopeShort(assignment.scope)}</span>}
                </Chip>
            ))}
        </span>
    );
}

const columnWidths: TableColumnWidth[] = [
    { minWidth: 240 },
    { minWidth: 240 },
    { width: 160 },
    { width: 160 },
    { width: "var(--dextinity-table-root-actions-column-width)" },
];

function UserActionsCell({ user, onImpersonate }: { user: CmsUser; onImpersonate: () => void }) {
    const [open, setOpen] = useState(false);
    const prototype = usePrototypeNavigation();
    const blocker = getImpersonationBlocker(user);
    const canImpersonate = useCanImpersonate();
    return (
        <TableActionsCell label={`Actions for ${user.name}`} open={open} onOpenChange={setOpen}>
            <MenuItem label="Roles and rights" icon={<Icon name="key" />} onClick={() => prototype?.navigate(`users/${user.id}`)} />
            {canImpersonate && (
                <MenuItem
                    label={`View as ${user.name.split(" ")[0]}`}
                    icon={<Icon name="impersonate" />}
                    disabled={blocker != null}
                    disabledReason={blocker}
                    onClick={onImpersonate}
                />
            )}
        </TableActionsCell>
    );
}

const sourceFilters: { value: UserSource | "all"; label: string }[] = [
    { value: "all", label: "All" },
    { value: "zitadel", label: sourceLabels.zitadel },
    { value: "entra", label: sourceLabels.entra },
];

/** The users of the project, with their roles and where they are managed. */
export function CmsUsers() {
    const { users } = useCmsUsers();
    const { can } = useCmsAccess();
    const [search, setSearch] = useState("");
    const [source, setSource] = useState<UserSource | "all">("all");
    const [roleId, setRoleId] = useState<string | null>(null);
    const [impersonating, setImpersonating] = useState<CmsUser | null>(null);
    const [inviteOpen, setInviteOpen] = useState(false);
    const [rolesOpen, setRolesOpen] = useState(false);

    const matches = users.filter(
        (user) =>
            `${user.name} ${user.email}`.toLowerCase().includes(search.trim().toLowerCase()) &&
            (roleId == null || user.roles.some((assignment) => assignment.roleId === roleId)),
    );
    const rows = matches.filter((user) => source === "all" || user.source === source);
    const roleIds = [...new Set(users.flatMap((user) => user.roles.map((assignment) => assignment.roleId)))];
    const entraCount = users.filter((user) => user.source === "entra").length;

    return (
        <PageTypeShell
            currentId="users"
            overlay={
                <>
                    <ImpersonateDialog user={impersonating} onOpenChange={(open) => !open && setImpersonating(null)} />
                    <InviteUserDialog open={inviteOpen} onOpenChange={setInviteOpen} />
                    <RolesDialog open={rolesOpen} onOpenChange={setRolesOpen} />
                </>
            }
        >
            <ListLayout
                header={
                    <PageHeader
                        eyebrow="Administration"
                        title="Users"
                        subtitle={`${users.length} users · ${entraCount} from Microsoft Entra ID`}
                        secondaryActions={[{ label: "Roles", icon: <Icon name="key" />, onClick: () => setRolesOpen(true) }]}
                        primaryAction={
                            can("User.manage") ? { label: "Invite user", icon: <Icon name="plus" />, onClick: () => setInviteOpen(true) } : undefined
                        }
                    />
                }
                toolbar={
                    <FilterBar
                        searchValue={search}
                        onSearchChange={setSearch}
                        labels={{ search: "Filter users", searchPlaceholder: "Filter by name or email" }}
                        resultCount={rows.length}
                    >
                        {sourceFilters.map((filter) => (
                            <FilterChip
                                key={filter.value}
                                selected={source === filter.value}
                                onClick={() => setSource(filter.value)}
                                count={matches.filter((user) => filter.value === "all" || user.source === filter.value).length}
                            >
                                {filter.label}
                            </FilterChip>
                        ))}
                        {roleIds.map((value) => (
                            <FilterChip key={value} selected={roleId === value} onClick={() => setRoleId(roleId === value ? null : value)}>
                                {findRole(value).label}
                            </FilterChip>
                        ))}
                    </FilterBar>
                }
            >
                <Panel>
                    {rows.length > 0 ? (
                        <TableRoot aria-label="Users" columnWidths={columnWidths} hideSkipLink>
                            <TableHeader>
                                <TableHeaderCell>Name</TableHeaderCell>
                                <TableHeaderCell>Roles</TableHeaderCell>
                                <TableHeaderCell>Managed in</TableHeaderCell>
                                <TableHeaderCell>Last sign-in</TableHeaderCell>
                                <TableHeaderCell aria-label="Actions">{null}</TableHeaderCell>
                            </TableHeader>
                            <TableBody>
                                {rows.map((user) => (
                                    <TableRow key={user.id}>
                                        <TableCell>
                                            <span className={styles.userCell}>
                                                <Avatar name={user.name} size="small" />
                                                <span className={styles.userText}>
                                                    <span className={styles.strong}>
                                                        <TableRowLink href={`#users/${user.id}`}>{user.name}</TableRowLink>{" "}
                                                        <UserStatusChip user={user} />
                                                    </span>
                                                    <span className={styles.muted}>{user.email}</span>
                                                </span>
                                            </span>
                                        </TableCell>
                                        <TableCell>
                                            <UserRoleChips user={user} />
                                        </TableCell>
                                        <TableCell>
                                            <UserSourceLabel source={user.source} />
                                        </TableCell>
                                        <TableCell>
                                            <span className={styles.muted}>{user.lastSignIn ?? "Never"}</span>
                                        </TableCell>
                                        <UserActionsCell user={user} onImpersonate={() => setImpersonating(user)} />
                                    </TableRow>
                                ))}
                            </TableBody>
                        </TableRoot>
                    ) : (
                        <EmptyState
                            icon={<Icon name="search" />}
                            title="No matching users"
                            actions={
                                <Button
                                    variant="outlined"
                                    color="secondary"
                                    size="small"
                                    onClick={() => {
                                        setSearch("");
                                        setSource("all");
                                        setRoleId(null);
                                    }}
                                >
                                    Clear filter
                                </Button>
                            }
                        />
                    )}
                </Panel>
            </ListLayout>
        </PageTypeShell>
    );
}
