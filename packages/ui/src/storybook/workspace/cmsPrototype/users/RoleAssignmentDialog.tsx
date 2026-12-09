import { useState } from "react";

import { Button } from "../../../../components/button/Button";
import { Checkbox } from "../../../../components/checkbox/Checkbox";
import { Dialog } from "../../../../components/dialog/Dialog";
import { Field } from "../../../../components/field/Field";
import { Icon } from "../../../../components/icon/Icon";
import { SegmentedControl } from "../../../../components/segmentedControl/SegmentedControl";
import { Select } from "../../../../components/select/Select";
import { type ContentScope, formatScope, formatSite, getOptionLabel, getScopeSites, scopeDimensions, type Site, sites } from "./contentScope";
import styles from "./users.module.scss";
import { findRole, type RoleAssignment, type RoleId, roles } from "./usersData";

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
    onChange: (siteIds: string[], chosen: boolean) => void;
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
                            onChange={(checked) => onChange(memberIds, checked)}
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
 * Gives a user a role, or changes where a role of theirs applies. By layer: a choice per layer of the content scope, however many the
 * project has, which also covers sites added later. Pick sites: exactly the chosen sites, for combinations the layers can't express.
 * Remounted for each opening, so it starts from `assignment`.
 */
export function RoleAssignmentDialog({
    open,
    onOpenChange,
    assignment,
    assignedRoleIds,
    onSave,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    /** The role to change; without it, the dialog adds a role. */
    assignment?: RoleAssignment;
    assignedRoleIds: RoleId[];
    onSave: (assignment: RoleAssignment) => void;
}) {
    const initialScope = assignment?.scope;
    const [roleId, setRoleId] = useState<RoleId | null>(assignment?.roleId ?? null);
    const [mode, setMode] = useState<ScopeMode>(initialScope?.kind ?? "layers");
    const [layerValues, setLayerValues] = useState<Record<string, string[]>>(initialScope?.kind === "layers" ? initialScope.values : {});
    const [siteIds, setSiteIds] = useState<string[]>(initialScope != null ? getScopeSites(initialScope).map((candidate) => candidate.id) : []);
    const scope: ContentScope = mode === "layers" ? { kind: "layers", values: layerValues } : { kind: "sites", siteIds };
    const coveredSites = getScopeSites(scope);
    const options = roles
        .filter((role) => !assignedRoleIds.includes(role.id))
        .map((role) => ({ value: role.id, label: role.label, icon: <Icon name={role.icon} /> }));
    const role = roleId != null ? findRole(roleId) : undefined;

    function changeMode(nextMode: ScopeMode) {
        // Picking sites starts from the sites the layers cover, so switching keeps what was chosen
        if (nextMode === "sites") {
            setSiteIds(getScopeSites({ kind: "layers", values: layerValues }).map((candidate) => candidate.id));
        }
        setMode(nextMode);
    }

    return (
        <Dialog
            open={open}
            onOpenChange={onOpenChange}
            title={assignment != null && role != null ? `Where ${role.label} applies` : "Add role"}
            footer={
                <>
                    <Button variant="outlined" color="secondary" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button
                        disabled={roleId == null || coveredSites.length === 0}
                        onClick={() => {
                            if (roleId != null) {
                                onSave({ roleId, scope });
                                onOpenChange(false);
                            }
                        }}
                    >
                        {assignment != null ? "Save" : "Add role"}
                    </Button>
                </>
            }
        >
            <div className={styles.form}>
                {assignment == null && (
                    <Field label="Role" required description={role?.summary ?? "Roles bundle the rights for a task."}>
                        <Select name="role" value={roleId} onChange={setRoleId} options={options} placeholder="Choose a role" />
                    </Field>
                )}
                <Field
                    label="Sites"
                    layout="group"
                    description={
                        mode === "layers"
                            ? "Recommended. Sites added later that match are included."
                            : "For combinations the layers can't express. Sites added later aren't included."
                    }
                >
                    <SegmentedControl aria-label="Sites" options={modeOptions} value={mode} onChange={changeMode} />
                </Field>
                {mode === "layers" ? (
                    scopeDimensions.map((dimension) => (
                        <Field key={dimension.key} label={dimension.label}>
                            <Select
                                name={dimension.key}
                                multiple
                                value={layerValues[dimension.key] ?? []}
                                onChange={(values) => setLayerValues((current) => ({ ...current, [dimension.key]: values }))}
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
                            onChange={(ids, chosen) =>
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
            </div>
        </Dialog>
    );
}
