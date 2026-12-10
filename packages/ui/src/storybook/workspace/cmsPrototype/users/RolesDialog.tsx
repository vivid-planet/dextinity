import { Fragment } from "react";

import { Button } from "../../../../components/button/Button";
import { Dialog } from "../../../../components/dialog/Dialog";
import { Icon } from "../../../../components/icon/Icon";
import { useCmsUsers } from "./CmsUsersContext";
import styles from "./users.module.scss";
import { permissionAreas, roles } from "./usersData";

/**
 * The roles side by side: who each is for, how many users have it, and which rights it bundles. Only an overview, so a dialog on the
 * users page; rights are changed on a user.
 */
export function RolesDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
    const { users } = useCmsUsers();
    const countUsers = (roleId: string) => users.filter((user) => user.roles.some((assignment) => assignment.roleId === roleId)).length;

    return (
        <Dialog
            open={open}
            onOpenChange={onOpenChange}
            size="large"
            title="Roles"
            description="Each role bundles the rights for a task. Individual rights are set on a user."
            footer={<Button onClick={() => onOpenChange(false)}>Close</Button>}
        >
            <>
                <ul className={styles.roleCards}>
                    {roles.map((role) => (
                        <li key={role.id} className={styles.roleCard}>
                            <span className={styles.roleCardTitle}>
                                <span className={styles.areaIcon}>
                                    <Icon name={role.icon} />
                                </span>
                                <span className={styles.strong}>{role.label}</span>
                            </span>
                            <span>{role.summary}</span>
                            <span className={styles.muted}>
                                {countUsers(role.id)} {countUsers(role.id) === 1 ? "user" : "users"} · Entra ID group “{role.externalGroup}”
                            </span>
                        </li>
                    ))}
                </ul>
                <div className={styles.matrixScroller}>
                    <table className={styles.matrix}>
                        <caption className={styles.visuallyHidden}>Rights by role</caption>
                        <thead>
                            <tr>
                                <th scope="col">Right</th>
                                {roles.map((role) => (
                                    <th key={role.id} scope="col">
                                        {role.label}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {permissionAreas.map((permissionArea) => (
                                <Fragment key={permissionArea.subject}>
                                    <tr className={styles.matrixArea}>
                                        <th scope="colgroup" colSpan={roles.length + 1}>
                                            <Icon name={permissionArea.icon} /> {permissionArea.label}
                                        </th>
                                    </tr>
                                    {permissionArea.permissions.map((permission) => (
                                        <tr key={permission.id}>
                                            <th scope="row">
                                                <span className={styles.areaText}>
                                                    <span>{permission.label}</span>
                                                    <span className={styles.muted}>{permission.description}</span>
                                                </span>
                                            </th>
                                            {roles.map((role) => {
                                                const isAllowed = role.permissionIds.includes(permission.id);
                                                return (
                                                    <td key={role.id} data-allowed={isAllowed ? "" : undefined}>
                                                        <Icon name={isAllowed ? "check" : "minus"} />
                                                        <span className={styles.visuallyHidden}>{isAllowed ? "Allowed" : "Not allowed"}</span>
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    ))}
                                </Fragment>
                            ))}
                        </tbody>
                    </table>
                </div>
            </>
        </Dialog>
    );
}
