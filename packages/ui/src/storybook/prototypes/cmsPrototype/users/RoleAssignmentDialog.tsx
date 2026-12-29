import { useState } from "react";

import { Button } from "../../../../components/button/Button";
import { Checkbox } from "../../../../components/checkbox/Checkbox";
import { Chip } from "../../../../components/chip/Chip";
import { Dialog } from "../../../../components/dialog/Dialog";
import { Field } from "../../../../components/field/Field";
import { Icon } from "../../../../components/icon/Icon";
import { SegmentedControl } from "../../../../components/segmentedControl/SegmentedControl";
import { Select } from "../../../../components/select/Select";
import { Tooltip } from "../../../../components/tooltip/Tooltip";
import { useCmsUsers } from "./CmsUsersContext";
import {
    allSites,
    type ContentScope,
    formatScope,
    formatSite,
    getOptionLabel,
    getScopeSites,
    scopeDimensions,
    type Site,
    sites,
} from "./contentScope";
import styles from "./users.module.scss";
import { findRole, getAssignmentGrant, permissionAreas, type PermissionOverride, type RoleAssignment, type RoleId, roles, today } from "./usersData";

type ScopeMode = ContentScope["kind"];

const modeOptions = [
    { value: "layers" as const, label: "By layer" },
    { value: "sites" as const, label: "Pick sites" },
];

/** The sites grouped by the layers, broadest first, down to the sites themselves at the narrowest layer. */
function SiteGroup({
    groupSites,
    depth,
    chosenIds,
    onChange,
}: {
    groupSites: Site[];
    depth: number;
    chosenIds: string[];
    onChange: (change: { siteIds: string[]; chosen: boolean }) => void;
}) {
    const dimension = scopeDimensions[depth];
    const values = [...new Set(groupSites.map((candidate) => candidate.values[dimension.key]))];
    const isLeaf = depth === scopeDimensions.length - 1;
    return (
        <ul className={styles.siteGroup}>
            {values.map((value) => {
                const members = groupSites.filter((candidate) => candidate.values[dimension.key] === value);
                const memberIds = members.map((candidate) => candidate.id);
                const chosenCount = memberIds.filter((id) => chosenIds.includes(id)).length;
                return (
                    <li key={value}>
                        <Checkbox
                            checked={chosenCount === memberIds.length}
                            indeterminate={chosenCount > 0 && chosenCount < memberIds.length}
                            onChange={(checked) => onChange({ siteIds: memberIds, chosen: checked })}
                            aria-label={isLeaf ? formatSite(members[0]) : undefined}
                        >
                            {getOptionLabel(dimension, value)}
                            {!isLeaf && (
                                <span className={styles.muted}>
                                    {" "}
                                    · {chosenCount}/{memberIds.length}
                                </span>
                            )}
                        </Checkbox>
                        {!isLeaf && <SiteGroup groupSites={members} depth={depth + 1} chosenIds={chosenIds} onChange={onChange} />}
                    </li>
                );
            })}
        </ul>
    );
}

/**
 * The rights of an access, area by area, starting from its role. Clicking a right allows it or takes it away for exactly this combination of
 * sites and role.
 */
function AccessRights({
    roleId,
    overrides,
    onOverridesChange,
}: {
    roleId: RoleId;
    overrides: PermissionOverride[];
    onOverridesChange: (overrides: PermissionOverride[]) => void;
}) {
    const { currentUser } = useCmsUsers();
    const draft: RoleAssignment = { roleId, scope: { kind: "sites", siteIds: [] }, overrides };
    return (
        <ul className={styles.areas}>
            {permissionAreas.map((permissionArea) => (
                <li key={permissionArea.subject} className={styles.area}>
                    <span className={styles.areaIcon}>
                        <Icon name={permissionArea.icon} />
                    </span>
                    <span className={styles.areaText}>
                        <span className={styles.strong}>{permissionArea.label}</span>
                    </span>
                    <span className={styles.areaPermissions}>
                        {permissionArea.permissions.map((permission) => {
                            const { allowed, roleAllows, override } = getAssignmentGrant(draft, permission.id);
                            const roleLabel = findRole(roleId).label;
                            const origin =
                                override != null
                                    ? `${roleLabel} ${roleAllows ? "allows" : "doesn't allow"} it; adjusted for this access.`
                                    : `${allowed ? "Allowed" : "Not allowed"} by ${roleLabel}.`;
                            return (
                                <Tooltip
                                    key={permission.id}
                                    content={
                                        <span className={styles.tooltip}>
                                            <strong>{permission.description}</strong>
                                            <span>
                                                {origin} {allowed ? "Click to take it away." : "Click to allow it."}
                                            </span>
                                        </span>
                                    }
                                >
                                    <Chip
                                        size="small"
                                        variant={override?.effect === "grant" ? "contained" : "outlined"}
                                        color={allowed ? "success" : override != null ? "error" : "secondary"}
                                        startIcon={<Icon name={allowed ? "check" : override != null ? "close" : "minus"} />}
                                        endIcon={override != null ? <Icon name="edit" /> : undefined}
                                        className={styles.permissionChip}
                                        data-state={override != null ? override.effect : allowed ? "role" : "none"}
                                        render={
                                            <button
                                                type="button"
                                                aria-pressed={allowed}
                                                onClick={() => {
                                                    const others = overrides.filter((candidate) => candidate.permissionId !== permission.id);
                                                    const nextAllowed = !allowed;
                                                    onOverridesChange(
                                                        nextAllowed === roleAllows
                                                            ? others
                                                            : [
                                                                  ...others,
                                                                  {
                                                                      permissionId: permission.id,
                                                                      effect: nextAllowed ? "grant" : "revoke",
                                                                      by: currentUser.name,
                                                                      date: today(),
                                                                  },
                                                              ],
                                                    );
                                                }}
                                            />
                                        }
                                    >
                                        {permission.label}
                                    </Chip>
                                </Tooltip>
                            );
                        })}
                    </span>
                </li>
            ))}
        </ul>
    );
}

/**
 * Adds an access to a user or changes one: first the sites, then a role as the base, then the rights adjusted for exactly this
 * combination. By layer: a choice per layer of the content scope, however many the project has, which also covers sites added later. Pick
 * sites: exactly the chosen sites, for combinations the layers can't express. Remounted for each opening, so it starts from `assignment`.
 */
export function RoleAssignmentDialog({
    open,
    onOpenChange,
    assignment,
    onSave,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    /** The access to change; without it, the dialog adds one. */
    assignment?: RoleAssignment;
    onSave: (assignment: RoleAssignment) => void;
}) {
    const initialScope = assignment?.scope;
    const [roleId, setRoleId] = useState<RoleId | null>(assignment?.roleId ?? null);
    const [overrides, setOverrides] = useState<PermissionOverride[]>(assignment?.overrides ?? []);
    const [mode, setMode] = useState<ScopeMode>(initialScope?.kind ?? "layers");
    const [layerValues, setLayerValues] = useState<Record<string, string[]>>(initialScope?.kind === "layers" ? initialScope.values : {});
    const [siteIds, setSiteIds] = useState<string[]>(getScopeSites(initialScope ?? allSites).map((candidate) => candidate.id));
    const scope: ContentScope = mode === "layers" ? { kind: "layers", values: layerValues } : { kind: "sites", siteIds };
    const coveredSites = getScopeSites(scope);
    const options = roles.map((role) => ({ value: role.id, label: role.label, icon: <Icon name={role.icon} /> }));
    const role = roleId != null ? findRole(roleId) : undefined;

    function changeLayer(key: string, values: string[]) {
        const nextLayerValues = { ...layerValues, [key]: values };
        setLayerValues(nextLayerValues);
        // Picking sites starts from the sites the layers cover. Without a change to the layers, the sites picked before stay
        setSiteIds(getScopeSites({ kind: "layers", values: nextLayerValues }).map((candidate) => candidate.id));
    }

    return (
        <Dialog
            open={open}
            onOpenChange={onOpenChange}
            size="large"
            title={assignment != null ? "Edit access" : "Add access"}
            description="Choose the sites, then a role as the base, and adjust the rights for exactly this combination."
            footer={
                <>
                    <Button variant="outlined" color="secondary" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button
                        disabled={roleId == null || coveredSites.length === 0}
                        onClick={() => {
                            if (roleId != null) {
                                onSave({ roleId, scope, overrides });
                                onOpenChange(false);
                            }
                        }}
                    >
                        {assignment != null ? "Save" : "Add access"}
                    </Button>
                </>
            }
        >
            <div className={styles.form}>
                <h3 className={styles.step}>
                    <span className={styles.stepNumber}>1</span> Sites
                </h3>
                <Field
                    label="Choose by"
                    layout="group"
                    description={
                        mode === "layers"
                            ? "Recommended. Sites added later that match are included."
                            : "For combinations the layers can't express. Sites added later aren't included."
                    }
                >
                    <SegmentedControl aria-label="Choose sites by" options={modeOptions} value={mode} onChange={setMode} />
                </Field>
                {mode === "layers" ? (
                    scopeDimensions.map((dimension) => (
                        <Field key={dimension.key} label={dimension.label}>
                            <Select
                                name={dimension.key}
                                multiple
                                value={layerValues[dimension.key] ?? []}
                                onChange={(values) => changeLayer(dimension.key, values)}
                                options={dimension.options}
                                placeholder={`All ${dimension.pluralLabel}`}
                            />
                        </Field>
                    ))
                ) : (
                    <div className={styles.sitePicker}>
                        <SiteGroup
                            groupSites={sites}
                            depth={0}
                            chosenIds={siteIds}
                            onChange={({ siteIds: ids, chosen }) =>
                                setSiteIds((current) => (chosen ? [...new Set([...current, ...ids])] : current.filter((id) => !ids.includes(id))))
                            }
                        />
                    </div>
                )}
                <div className={styles.scopeSummary}>
                    <Icon name="globe" />
                    <span className={styles.scopeSummaryText}>
                        <span>
                            Applies to <strong>{coveredSites.length === sites.length ? "all sites" : formatScope(scope)}</strong> ·{" "}
                            {coveredSites.length} of {sites.length} sites
                        </span>
                        {coveredSites.length > 0 && coveredSites.length < sites.length && (
                            <span className={styles.scopeSites}>{coveredSites.map(formatSite).join(", ")}</span>
                        )}
                    </span>
                </div>
                <h3 className={styles.step}>
                    <span className={styles.stepNumber}>2</span> Role as the base
                </h3>
                <Field label="Role" required description={role?.summary ?? "The role sets the rights to start from."}>
                    <Select
                        name="role"
                        value={roleId}
                        onChange={(nextRoleId) => {
                            setRoleId(nextRoleId);
                            // Adjustments only make sense against the role they were made on
                            setOverrides([]);
                        }}
                        options={options}
                        placeholder="Choose a role"
                    />
                </Field>
                <h3 className={styles.step}>
                    <span className={styles.stepNumber}>3</span> Rights
                    {overrides.length > 0 && (
                        <>
                            <span className={styles.muted}> · {overrides.length} adjusted</span>
                            <Button size="small" variant="text" color="secondary" className={styles.stepAction} onClick={() => setOverrides([])}>
                                Back to role
                            </Button>
                        </>
                    )}
                </h3>
                {roleId != null ? (
                    <AccessRights roleId={roleId} overrides={overrides} onOverridesChange={setOverrides} />
                ) : (
                    <p className={styles.muted}>Choose a role first; its rights are the starting point.</p>
                )}
            </div>
        </Dialog>
    );
}
