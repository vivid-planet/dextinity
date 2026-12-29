import { useState } from "react";

import { ConfirmDialog } from "../../../../components/confirmDialog/ConfirmDialog";
import { Icon } from "../../../../components/icon/Icon";
import { usePrototypeNavigation } from "../../../pageTypes/prototypeNavigation";
import { useCmsUsers } from "./CmsUsersContext";
import styles from "./users.module.scss";
import { type CmsUser, getRoleLabels } from "./usersData";

/** Asks before the signed-in user views the CMS as someone else, and says what that means. */
export function ImpersonateDialog({ user, onOpenChange }: { user: CmsUser | null; onOpenChange: (open: boolean) => void }) {
    const { startImpersonation } = useCmsUsers();
    const prototype = usePrototypeNavigation();
    // Keeps the user's name in the dialog while it closes
    const [shownUser, setShownUser] = useState(user);
    if (user != null && user !== shownUser) {
        setShownUser(user);
    }
    const name = shownUser?.name.split(" ")[0] ?? "";
    return (
        <ConfirmDialog
            open={user != null}
            onOpenChange={onOpenChange}
            title={`View the CMS as ${shownUser?.name ?? ""}?`}
            description={`You see and can do exactly what ${name} can (${shownUser != null ? getRoleLabels(shownUser) : ""}), to reproduce what ${name} reports.`}
            confirmLabel={`View as ${name}`}
            confirmIcon={<Icon name="impersonate" />}
            onConfirm={() => {
                if (user != null) {
                    startImpersonation(user.id);
                    onOpenChange(false);
                    prototype?.navigate("dashboard");
                }
            }}
        >
            <ul className={styles.dialogList}>
                <li>Everything you change is saved under your name, with a note that you acted as {name}.</li>
                <li>{name} sees in the history that you viewed the CMS as them.</li>
                <li>It ends when you choose “End” in the banner, or after 30 minutes.</li>
            </ul>
        </ConfirmDialog>
    );
}
