import { useState } from "react";

import { Button } from "../../../../components/button/Button";
import { Dialog } from "../../../../components/dialog/Dialog";
import { Field } from "../../../../components/field/Field";
import { Icon } from "../../../../components/icon/Icon";
import { Input } from "../../../../components/input/Input";
import { Select } from "../../../../components/select/Select";
import { usePrototypeNavigation } from "../../../pageTypes/prototypeNavigation";
import { useCmsUsers } from "./CmsUsersContext";
import styles from "./users.module.scss";
import { type RoleId, roles } from "./usersData";

const roleOptions = roles.map((role) => ({ value: role.id, label: role.label, icon: <Icon name={role.icon} /> }));

/** Invites a user to sign in with Dextinity's own login; their account is created when they accept. */
export function InviteUserDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
    const { inviteUser } = useCmsUsers();
    const prototype = usePrototypeNavigation();
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [roleId, setRoleId] = useState<RoleId>("author");
    const [isSubmitted, setIsSubmitted] = useState(false);
    const nameError = isSubmitted && name.trim() === "" ? "Enter a name." : undefined;
    const emailError = isSubmitted && !/^\S+@\S+\.\S+$/.test(email.trim()) ? "Enter an email address, e.g. name@example.com." : undefined;

    function invite() {
        setIsSubmitted(true);
        if (name.trim() === "" || !/^\S+@\S+\.\S+$/.test(email.trim())) {
            return;
        }
        const id = inviteUser({ name: name.trim(), email: email.trim().toLowerCase(), roleId });
        onOpenChange(false);
        setName("");
        setEmail("");
        setIsSubmitted(false);
        prototype?.navigate(`users/${id}`);
    }

    return (
        <Dialog
            open={open}
            onOpenChange={onOpenChange}
            title="Invite user"
            description="They get an email to set a password with Dextinity's login. Users from Microsoft Entra ID don't need an invitation."
            footer={
                <>
                    <Button variant="outlined" color="secondary" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button onClick={invite}>Send invitation</Button>
                </>
            }
        >
            <form
                className={styles.form}
                noValidate
                onSubmit={(event) => {
                    event.preventDefault();
                    invite();
                }}
            >
                <Field label="Name" required state={nameError != null ? "error" : "default"} validationMessage={nameError}>
                    <Input name="name" autoFocus value={name} onChange={(event) => setName(event.target.value)} />
                </Field>
                <Field label="Email" required state={emailError != null ? "error" : "default"} validationMessage={emailError}>
                    <Input name="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
                </Field>
                <Field label="Role" required description="You can add more roles and individual rights afterwards.">
                    <Select name="role" value={roleId} onChange={(value) => setRoleId(value ?? "author")} options={roleOptions} />
                </Field>
                <button type="submit" hidden />
            </form>
        </Dialog>
    );
}
