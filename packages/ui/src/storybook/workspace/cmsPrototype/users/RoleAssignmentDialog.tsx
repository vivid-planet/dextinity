import { useState } from "react";

import { Button } from "../../../../components/button/Button";
import { Dialog } from "../../../../components/dialog/Dialog";
import { Field } from "../../../../components/field/Field";
import { Icon } from "../../../../components/icon/Icon";
import { Select } from "../../../../components/select/Select";
import styles from "./users.module.scss";
import { type ContentScope, countScopeSites, findRole, formatScope, type RoleAssignment, type RoleId, roles, scopeDimensions } from "./usersData";

/**
 * Gives a user a role, or changes where a role of theirs applies: one choice per layer of the content scope, however many the project
 * has. Remounted for each opening, so it starts from `assignment`.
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
    const [roleId, setRoleId] = useState<RoleId | null>(assignment?.roleId ?? null);
    const [scope, setScope] = useState<ContentScope>(assignment?.scope ?? {});
    const options = roles
        .filter((role) => !assignedRoleIds.includes(role.id))
        .map((role) => ({ value: role.id, label: role.label, icon: <Icon name={role.icon} /> }));
    const role = roleId != null ? findRole(roleId) : undefined;
    const siteCount = countScopeSites(scope);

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
                        disabled={roleId == null}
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
                {scopeDimensions.map((dimension) => (
                    <Field
                        key={dimension.key}
                        label={dimension.label}
                        description={`Leave empty for all ${dimension.pluralLabel}, also ones added later.`}
                    >
                        <Select
                            name={dimension.key}
                            multiple
                            value={scope[dimension.key] ?? []}
                            onChange={(values) => setScope((current) => ({ ...current, [dimension.key]: values }))}
                            options={dimension.options}
                            placeholder={`All ${dimension.pluralLabel}`}
                        />
                    </Field>
                ))}
                <p className={styles.scopeSummary}>
                    <Icon name="globe" />
                    <span>
                        Applies to <strong>{formatScope(scope)}</strong> · {siteCount} {siteCount === 1 ? "site" : "sites"}
                    </span>
                </p>
            </div>
        </Dialog>
    );
}
