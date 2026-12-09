import { useState } from "react";

import { Button } from "../../../../components/button/Button";
import { Chip } from "../../../../components/chip/Chip";
import { Icon } from "../../../../components/icon/Icon";
import { Panel } from "../../../../components/panel/Panel";
import { Switch } from "../../../../components/switch/Switch";
import { Tooltip } from "../../../../components/tooltip/Tooltip";
import { useCmsUsers } from "./CmsUsersContext";
import { formatScope, formatScopeShort, isAllSites } from "./contentScope";
import styles from "./users.module.scss";
import {
    type CmsUser,
    findPermission,
    findPermissionArea,
    findRole,
    getCaslRules,
    getPermissionGrant,
    type PermissionArea,
    permissionAreas,
    type PermissionGrant,
} from "./usersData";

function firstName(user: CmsUser) {
    return user.name.split(" ")[0];
}

function joinWords(words: string[]) {
    return words.length <= 1 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
}

/** What a user can do in an area, as a sentence, e.g. "Can view, edit, and publish · can't delete". */
/** Where a right applies, e.g. "Germany"; empty when it applies on all sites. */
function describeGrantScope(grant: PermissionGrant) {
    if (grant.override?.effect === "grant" || grant.fromRoles.some((assignment) => isAllSites(assignment.scope))) {
        return "";
    }
    return [...new Set(grant.fromRoles.map((assignment) => formatScopeShort(assignment.scope)))].join(" or ");
}

function describeArea(user: CmsUser, permissionArea: PermissionArea) {
    const grants = permissionArea.permissions.map((permission) => getPermissionGrant(user, permission));
    const allowedGrants = grants.filter((grant) => grant.allowed);
    const allowed = allowedGrants.map((grant) => grant.permission.label.toLowerCase());
    const denied = grants.filter((grant) => !grant.allowed).map((grant) => grant.permission.label.toLowerCase());
    if (allowed.length === 0) {
        return "No access";
    }
    const where = new Set(allowedGrants.map(describeGrantScope));
    const whereText = where.size > 1 ? " · depends on the site" : [...where][0] !== "" ? ` · only ${[...where][0]}` : "";
    if (denied.length === 0) {
        return `${grants.length === 1 ? "Allowed" : "Full access"}${whereText}`;
    }
    return `Can ${joinWords(allowed)} · can't ${joinWords(denied)}${whereText}`;
}

function describeGrant(user: CmsUser, grant: PermissionGrant) {
    const roleNames = joinWords(grant.fromRoles.map((assignment) => `${findRole(assignment.roleId).label} (${formatScope(assignment.scope)})`));
    if (grant.override?.effect === "grant") {
        return `Allowed for ${firstName(user)} only, by ${grant.override.by} on ${grant.override.date}.`;
    }
    if (grant.override?.effect === "revoke") {
        return `${roleNames} would allow it; taken away for ${firstName(user)} by ${grant.override.by} on ${grant.override.date}.`;
    }
    return grant.allowed ? `Allowed by the role ${roleNames}.` : "None of the roles allows it.";
}

function PermissionToggle({ user, grant, readOnly }: { user: CmsUser; grant: PermissionGrant; readOnly: boolean }) {
    const { setOverride } = useCmsUsers();
    const { permission, allowed, override } = grant;
    const roleAllows = grant.fromRoles.length > 0;
    const isIndividual = override != null;
    const hint = readOnly ? "" : allowed ? " Click to take it away." : " Click to allow it.";
    return (
        <Tooltip
            content={
                <span className={styles.tooltip}>
                    <strong>{permission.description}</strong>
                    <span>
                        {describeGrant(user, grant)}
                        {hint}
                    </span>
                </span>
            }
        >
            <Chip
                size="small"
                variant={override?.effect === "grant" ? "contained" : "outlined"}
                color={allowed ? "success" : isIndividual ? "error" : "secondary"}
                startIcon={<Icon name={allowed ? "check" : isIndividual ? "close" : "minus"} />}
                endIcon={isIndividual ? <Icon name="user" /> : undefined}
                className={styles.permissionChip}
                data-state={isIndividual ? override.effect : allowed ? "role" : "none"}
                render={
                    readOnly ? undefined : (
                        <button
                            type="button"
                            aria-pressed={allowed}
                            onClick={() => {
                                const nextAllowed = !allowed;
                                setOverride(user.id, permission.id, nextAllowed === roleAllows ? undefined : nextAllowed ? "grant" : "revoke");
                            }}
                        />
                    )
                }
            >
                {permission.label}
            </Chip>
        </Tooltip>
    );
}

/**
 * What a user can do, area by area, with where each right comes from. Clicking a right allows it or takes it away for this user only, on
 * top of their roles; for users from an external identity provider it only shows them.
 */
export function UserPermissions({ user, readOnly }: { user: CmsUser; readOnly: boolean }) {
    const { setOverride } = useCmsUsers();
    const [showRules, setShowRules] = useState(false);
    const name = firstName(user);

    return (
        <Panel
            title={`What ${name} can do`}
            description={
                readOnly
                    ? "Follows from the roles. Individual rights are set in Microsoft Entra ID, too."
                    : `Follows from the roles. Click a right to allow it or take it away for ${name} only.`
            }
            actions={
                <Switch size="small" checked={showRules} onChange={setShowRules}>
                    Technical view
                </Switch>
            }
        >
            {showRules ? (
                <div className={styles.rules}>
                    <p className={styles.muted}>The rules the API checks every request against, as CASL abilities.</p>
                    <pre className={styles.code}>{getCaslRules(user)}</pre>
                </div>
            ) : (
                <>
                    <ul className={styles.areas}>
                        {permissionAreas.map((permissionArea) => (
                            <li key={permissionArea.subject} className={styles.area}>
                                <span className={styles.areaIcon}>
                                    <Icon name={permissionArea.icon} />
                                </span>
                                <span className={styles.areaText}>
                                    <span className={styles.strong}>{permissionArea.label}</span>
                                    <span className={styles.muted}>{describeArea(user, permissionArea)}</span>
                                </span>
                                <span className={styles.areaPermissions}>
                                    {permissionArea.permissions.map((permission) => (
                                        <PermissionToggle
                                            key={permission.id}
                                            user={user}
                                            grant={getPermissionGrant(user, permission)}
                                            readOnly={readOnly}
                                        />
                                    ))}
                                </span>
                            </li>
                        ))}
                    </ul>
                    <div className={styles.legend} aria-hidden>
                        <span>
                            <Icon name="check" /> Allowed by a role
                        </span>
                        <span>
                            <Icon name="minus" /> Not allowed
                        </span>
                        {!readOnly && (
                            <span>
                                <Icon name="user" /> Set for {name} only
                            </span>
                        )}
                    </div>
                </>
            )}
            {!showRules && user.overrides.length > 0 && (
                <div className={styles.overrides}>
                    <h3 className={styles.subheading}>Set for {name} only</h3>
                    <ul className={styles.overrideList}>
                        {user.overrides.map((override) => {
                            const permission = findPermission(override.permissionId);
                            const permissionArea = findPermissionArea(override.permissionId);
                            return (
                                <li key={override.permissionId} className={styles.overrideRow}>
                                    <Icon name={override.effect === "grant" ? "plus-circle" : "minus-circle"} />
                                    <span className={styles.overrideText}>
                                        <span>
                                            <span className={styles.strong}>
                                                {override.effect === "grant" ? "Allowed" : "Taken away"}: {permission?.label} ·{" "}
                                                {permissionArea?.label}
                                            </span>
                                        </span>
                                        <span className={styles.muted}>
                                            By {override.by} on {override.date}
                                        </span>
                                    </span>
                                    {!readOnly && (
                                        <Button
                                            size="small"
                                            variant="text"
                                            color="secondary"
                                            onClick={() => setOverride(user.id, override.permissionId, undefined)}
                                        >
                                            Back to role
                                        </Button>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </div>
            )}
        </Panel>
    );
}
