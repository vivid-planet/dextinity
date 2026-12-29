import { useState } from "react";

import { Chip } from "../../../../components/chip/Chip";
import { Icon } from "../../../../components/icon/Icon";
import { Panel } from "../../../../components/panel/Panel";
import { Switch } from "../../../../components/switch/Switch";
import { Tooltip } from "../../../../components/tooltip/Tooltip";
import { formatScope, formatScopeShort, isAllSites } from "./contentScope";
import styles from "./users.module.scss";
import {
    type CmsUser,
    findRole,
    getCaslRules,
    getPermissionGrant,
    isProjectWide,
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

/** Where a right applies, e.g. "Germany"; empty when it applies on all sites. */
function describeGrantScope(grant: PermissionGrant) {
    if (isProjectWide(grant.permission) || grant.fromAssignments.some((assignment) => isAllSites(assignment.scope))) {
        return "";
    }
    return [...new Set(grant.fromAssignments.map((assignment) => formatScopeShort(assignment.scope)))].join(" or ");
}

/** What a user can do in an area, as a sentence, e.g. "Can view, edit, and publish · can't delete". */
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

function describeGrant(grant: PermissionGrant) {
    if (!grant.allowed) {
        return "None of the accesses allows it.";
    }
    const accesses = joinWords(grant.fromAssignments.map((assignment) => `${findRole(assignment.roleId).label} · ${formatScope(assignment.scope)}`));
    return `Allowed by ${accesses}${grant.adjusted ? ", adjusted against the role" : ""}.${isProjectWide(grant.permission) ? " All sites share it." : ""}`;
}

function PermissionState({ grant }: { grant: PermissionGrant }) {
    const { permission, allowed, adjusted } = grant;
    return (
        <Tooltip
            content={
                <span className={styles.tooltip}>
                    <strong>{permission.description}</strong>
                    <span>{describeGrant(grant)}</span>
                </span>
            }
        >
            <Chip
                size="small"
                variant="outlined"
                color={allowed ? "success" : "secondary"}
                startIcon={<Icon name={allowed ? "check" : "minus"} />}
                endIcon={adjusted ? <Icon name="edit" /> : undefined}
                className={styles.permissionChip}
                render={<span tabIndex={0} />}
            >
                {permission.label}
            </Chip>
        </Tooltip>
    );
}

/** What a user can do, combined from all their accesses, area by area; the rights themselves are changed on an access. */
export function UserPermissions({ user, readOnly = false }: { user: CmsUser; readOnly?: boolean }) {
    const [showRules, setShowRules] = useState(false);
    const name = firstName(user);

    return (
        <Panel
            title={`What ${name} can do`}
            description={
                user.source === "entra"
                    ? "Combined from all accesses. Individual rights are set in Microsoft Entra ID, too."
                    : readOnly
                      ? "Combined from all accesses."
                      : "Combined from all accesses. To change a right, edit the access it belongs to."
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
                                        <PermissionState key={permission.id} grant={getPermissionGrant(user, permission)} />
                                    ))}
                                </span>
                            </li>
                        ))}
                    </ul>
                    <div className={styles.legend} aria-hidden>
                        <span>
                            <Icon name="check" /> Allowed
                        </span>
                        <span>
                            <Icon name="minus" /> Not allowed
                        </span>
                        <span>
                            <Icon name="edit" /> Adjusted on an access
                        </span>
                    </div>
                </>
            )}
        </Panel>
    );
}
