import { useState } from "react";

import { Avatar } from "../../../../components/avatar/Avatar";
import { Banner } from "../../../../components/banner/Banner";
import { Breadcrumbs } from "../../../../components/breadcrumbs/Breadcrumbs";
import { Button } from "../../../../components/button/Button";
import { Chip } from "../../../../components/chip/Chip";
import { EmptyState } from "../../../../components/emptyState/EmptyState";
import { Icon } from "../../../../components/icon/Icon";
import { IconButton } from "../../../../components/iconButton/IconButton";
import { KeyValueList } from "../../../../components/keyValueList/KeyValueList";
import { PageHeader } from "../../../../components/pageHeader/PageHeader";
import { Panel } from "../../../../components/panel/Panel";
import { Tooltip } from "../../../../components/tooltip/Tooltip";
import { PageTypeShell } from "../../../pageTypes/PageTypeShell";
import { usePrototypeNavigation } from "../../../pageTypes/prototypeNavigation";
import { useCanImpersonate, useCmsAccess } from "./CmsAccessContext";
import { UserSourceLabel, UserStatusChip } from "./CmsUsers";
import { useCmsUser, useCmsUsers } from "./CmsUsersContext";
import { formatScope } from "./contentScope";
import { ImpersonateDialog } from "./ImpersonateDialog";
import { RoleAssignmentDialog } from "./RoleAssignmentDialog";
import { UserPermissions } from "./UserPermissions";
import styles from "./users.module.scss";
import { type CmsUser, currentUserId, findPermission, findPermissionArea, findRole, getImpersonationBlocker, type RoleAssignment } from "./usersData";

/** What an access adjusts against its role, e.g. "+ Publish news · − Delete pages". */
function describeOverrides(assignment: RoleAssignment) {
    return assignment.overrides
        .map((override) => {
            const permission = findPermission(override.permissionId);
            const permissionArea = findPermissionArea(override.permissionId);
            return `${override.effect === "grant" ? "+" : "−"} ${permission?.label} ${permissionArea?.label.toLowerCase()}`;
        })
        .join(" · ");
}

/** The user's accesses: each a combination of sites and a role as the base, with its rights adjusted for exactly that combination. */
function AccessPanel({ user, readOnly = false }: { user: CmsUser; readOnly?: boolean }) {
    const { setRoles } = useCmsUsers();
    // A dialog closes before the next one opens, so its key changes with each opening and it starts afresh
    const [dialog, setDialog] = useState<{ assignment?: RoleAssignment } | null>(null);
    const openDialog = (assignment?: RoleAssignment) => setDialog({ assignment });
    const name = user.name.split(" ")[0];
    const isExternal = user.source === "entra";
    const isCurrentUser = user.id === currentUserId;
    return (
        <Panel
            title="Access"
            description={
                isExternal
                    ? "From the groups in Microsoft Entra ID."
                    : isCurrentUser
                      ? "Your own access. Another administrator changes it, so that you can't lock yourself out."
                      : `Where ${name} works and with which rights. Each access combines sites with a role as the base, adjusted as needed.`
            }
            actions={
                !readOnly && (
                    <Button size="small" variant="outlined" color="secondary" startIcon={<Icon name="plus" />} onClick={() => openDialog()}>
                        Add access
                    </Button>
                )
            }
        >
            {user.roles.length > 0 ? (
                <ul className={styles.roles}>
                    {user.roles.map((assignment, index) => {
                        const role = findRole(assignment.roleId);
                        const adjustments = describeOverrides(assignment);
                        return (
                            <li key={index} className={styles.roleRow}>
                                <span className={styles.areaIcon}>
                                    <Icon name="globe" />
                                </span>
                                <span className={styles.areaText}>
                                    <span className={styles.strong}>{formatScope(assignment.scope)}</span>
                                    <span className={styles.accessRole}>
                                        <Chip size="small" variant="outlined" color="secondary" startIcon={<Icon name={role.icon} />}>
                                            {role.label}
                                        </Chip>
                                        {assignment.overrides.length > 0 && (
                                            <Chip size="small" variant="outlined" color="info" startIcon={<Icon name="edit" />}>
                                                {assignment.overrides.length} adjusted
                                            </Chip>
                                        )}
                                    </span>
                                    <span className={styles.muted}>
                                        {isExternal
                                            ? `Group “${user.groups?.[index] ?? role.externalGroup}” · ${role.summary}`
                                            : adjustments !== ""
                                              ? adjustments
                                              : role.summary}
                                    </span>
                                </span>
                                {!readOnly && (
                                    <span className={styles.rowActions}>
                                        <Tooltip content="Edit sites, role, and rights">
                                            <IconButton
                                                size="small"
                                                variant="text"
                                                color="secondary"
                                                aria-label={`Edit access ${role.label} · ${formatScope(assignment.scope)}`}
                                                onClick={() => openDialog(assignment)}
                                            >
                                                <Icon name="edit" />
                                            </IconButton>
                                        </Tooltip>
                                        <Tooltip content="Remove access">
                                            <IconButton
                                                size="small"
                                                variant="text"
                                                color="secondary"
                                                aria-label={`Remove access ${role.label} · ${formatScope(assignment.scope)}`}
                                                onClick={() =>
                                                    setRoles(
                                                        user.id,
                                                        user.roles.filter((candidate) => candidate !== assignment),
                                                    )
                                                }
                                            >
                                                <Icon name="close" />
                                            </IconButton>
                                        </Tooltip>
                                    </span>
                                )}
                            </li>
                        );
                    })}
                </ul>
            ) : (
                <EmptyState
                    icon={<Icon name="key" />}
                    title="No access yet"
                    description={`${name} can sign in but sees nothing until an access is added.`}
                />
            )}
            {!readOnly && (
                <RoleAssignmentDialog
                    key={dialog == null ? "closed" : "open"}
                    open={dialog != null}
                    onOpenChange={(open) => !open && setDialog(null)}
                    assignment={dialog?.assignment}
                    onSave={(saved) =>
                        setRoles(
                            user.id,
                            dialog?.assignment != null
                                ? user.roles.map((assignment) => (assignment === dialog.assignment ? saved : assignment))
                                : [...user.roles, saved],
                        )
                    }
                />
            )}
        </Panel>
    );
}

/** A user's roles and rights, where they are managed, and viewing the CMS as them. */
export function CmsUserDetail({ userId }: { userId: string }) {
    const user = useCmsUser(userId);
    const prototype = usePrototypeNavigation();
    const [impersonating, setImpersonating] = useState(false);
    const canImpersonate = useCanImpersonate();
    const canManage = useCmsAccess().can("User.manage");

    if (user == null) {
        return (
            <PageTypeShell currentId="users">
                <EmptyState icon={<Icon name="user" />} title="User not found" actions={<Button href="#users">Back to users</Button>} />
            </PageTypeShell>
        );
    }

    const isExternal = user.source === "entra";
    const name = user.name.split(" ")[0];
    const blocker = getImpersonationBlocker(user);

    return (
        <PageTypeShell currentId="users" overlay={<ImpersonateDialog user={impersonating ? user : null} onOpenChange={setImpersonating} />}>
            <div className={styles.page}>
                <PageHeader
                    back={{ label: "Back to users", onClick: () => prototype?.navigate("users") }}
                    breadcrumbs={
                        <Breadcrumbs
                            variant="label"
                            separator="›"
                            items={[{ label: "Users", href: "#users", onClick: () => prototype?.navigate("users") }, { label: user.name }]}
                        />
                    }
                    title={user.name}
                    status={<UserStatusChip user={user} />}
                    subtitle={user.email}
                    primaryAction={
                        canImpersonate
                            ? {
                                  label: `View as ${name}`,
                                  icon: <Icon name="impersonate" />,
                                  disabled: blocker != null,
                                  tooltip: blocker ?? `See the CMS exactly as ${name} sees it`,
                                  onClick: () => setImpersonating(true),
                              }
                            : undefined
                    }
                    secondaryActions={
                        !canManage
                            ? []
                            : isExternal
                              ? [{ label: "Open in Entra ID", icon: <Icon name="external-link" /> }]
                              : [
                                    { label: "Send password reset", icon: <Icon name="mail" /> },
                                    user.status === "deactivated"
                                        ? { label: "Activate", icon: <Icon name="check" /> }
                                        : { label: "Deactivate …", icon: <Icon name="ban" />, color: "error", separatorBefore: true },
                                ]
                    }
                />
                {isExternal && (
                    <Banner color="info" icon={<Icon name="globe-lock" />}>
                        Roles and rights of {name} come from Microsoft Entra ID, which is leading. Change them there; Dextinity takes them over at the
                        next sign-in.
                    </Banner>
                )}
                <div className={styles.columns}>
                    <div className={styles.main}>
                        <AccessPanel user={user} readOnly={isExternal || !canManage || user.id === currentUserId} />
                        <UserPermissions user={user} readOnly={isExternal || !canManage || user.id === currentUserId} />
                    </div>
                    <aside className={styles.aside}>
                        <Panel title="Account">
                            <div className={styles.account}>
                                <Avatar name={user.name} size="large" />
                                <KeyValueList
                                    items={[
                                        { key: "Managed in", value: <UserSourceLabel source={user.source} /> },
                                        ...(isExternal ? [{ key: "Groups", value: user.groups?.join(", ") ?? "–" }] : []),
                                        ...(user.lastSync != null ? [{ key: "Last synced", value: user.lastSync }] : []),
                                        { key: "Last sign-in", value: user.lastSignIn ?? "Never" },
                                        { key: "Created", value: user.created },
                                        { key: "Sign-in", value: isExternal ? "Single sign-on" : "Password and passkey" },
                                    ]}
                                />
                            </div>
                        </Panel>
                        <Panel title="Viewed as">
                            <p className={styles.muted}>
                                {user.id === "anna-klein"
                                    ? "Max Mustermann viewed the CMS as Anna on 3 Dec 2026 for 12 minutes."
                                    : `Nobody has viewed the CMS as ${name} yet.`}
                            </p>
                        </Panel>
                    </aside>
                </div>
            </div>
        </PageTypeShell>
    );
}
