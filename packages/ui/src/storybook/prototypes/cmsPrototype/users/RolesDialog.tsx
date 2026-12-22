import { Fragment } from "react";

import { Dialog } from "../../../../components/dialog/Dialog";
import { Icon } from "../../../../components/icon/Icon";
import styles from "./users.module.scss";
import { permissionAreas, roles } from "./usersData";

/**
 * The roles side by side: who each is for, how many users have it, and which rights it bundles. Only an overview, so a dialog on the
 * users page; rights are changed on a user.
 */
export function RolesDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
    return (
        <Dialog
            open={open}
            onOpenChange={onOpenChange}
            size="large"
            title="Roles"
            description="Each role bundles the rights for a task. Individual rights are set on a user."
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
                            <span className={styles.muted}>Entra ID group “{role.externalGroup}”</span>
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
                                                        <span className={styles.matrixMark}>
                                                            <Icon name={isAllowed ? "check" : "minus"} />
                                                        </span>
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
