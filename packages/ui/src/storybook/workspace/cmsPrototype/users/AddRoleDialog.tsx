import { useState } from "react";

import { Button } from "../../../../components/button/Button";
import { Dialog } from "../../../../components/dialog/Dialog";
import { Field } from "../../../../components/field/Field";
import { Icon } from "../../../../components/icon/Icon";
import { Select } from "../../../../components/select/Select";
import styles from "./users.module.scss";
import { type RoleAssignment, type RoleId, roles, scopes } from "./usersData";

/** Gives a user another role, for all sites or some. Remounted for each opening, so it starts empty. */
export function AddRoleDialog({
    open,
    onOpenChange,
    assignedRoleIds,
    onAdd,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    assignedRoleIds: RoleId[];
    onAdd: (assignment: RoleAssignment) => void;
}) {
    const [roleId, setRoleId] = useState<RoleId | null>(null);
    const [scopeValues, setScopeValues] = useState<string[]>([]);
    const options = roles
        .filter((role) => !assignedRoleIds.includes(role.id))
        .map((role) => ({ value: role.id, label: role.label, icon: <Icon name={role.icon} /> }));
    const role = roles.find((candidate) => candidate.id === roleId);

    return (
        <Dialog
            open={open}
            onOpenChange={onOpenChange}
            title="Add role"
            footer={
                <>
                    <Button variant="outlined" color="secondary" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button
                        disabled={roleId == null}
                        onClick={() => {
                            if (roleId != null) {
                                onAdd({ roleId, scopes: scopeValues });
                                onOpenChange(false);
                            }
                        }}
                    >
                        Add role
                    </Button>
                </>
            }
        >
            <div className={styles.form}>
                <Field label="Role" required description={role?.summary ?? "Roles bundle the rights for a task."}>
                    <Select name="role" value={roleId} onChange={setRoleId} options={options} placeholder="Choose a role" />
                </Field>
                <Field label="Sites" description="Leave empty for all sites, also ones added later.">
                    <Select
                        name="scopes"
                        multiple
                        value={scopeValues}
                        onChange={setScopeValues}
                        options={scopes.map((scope) => ({ value: scope.value, label: scope.label }))}
                        placeholder="All sites"
                    />
                </Field>
            </div>
        </Dialog>
    );
}
