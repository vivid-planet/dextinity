import { type ReactNode, useState } from "react";

import { Button } from "../../../components/button/Button";
import { Dialog } from "../../../components/dialog/Dialog";
import { Field } from "../../../components/field/Field";
import { Select } from "../../../components/select/Select";
import { useContentLibrary } from "./ContentLibraryContext";
import { findScope } from "./contentLibraryData";
import styles from "./contentLibraryPrototype.module.scss";

/** How long the prototype takes to copy, to show the loading state. */
const copyDuration = 1200;

export interface CopyDialogFrameProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description: string;
    scopeId: string | null;
    onScopeChange: (scopeId: string | null) => void;
    copyLabel: string;
    canCopy: boolean;
    /** Makes the copy, unless copying fails. */
    onCopy: () => void;
    /** Called when the copy failed, with nothing changed in the destination. */
    onFailed: () => void;
    children: ReactNode;
}

/** What every "Copy to…" dialog has: the destination scope, the buttons, and the loading state while copying. */
export function CopyDialogFrame({
    open,
    onOpenChange,
    title,
    description,
    scopeId,
    onScopeChange,
    copyLabel,
    canCopy,
    onCopy,
    onFailed,
    children,
}: CopyDialogFrameProps) {
    const { writableScopeIds, settings } = useContentLibrary();
    const [copying, setCopying] = useState(false);
    const scopeOptions = writableScopeIds.map((id) => ({ value: id, label: findScope(id).label }));

    function copy() {
        setCopying(true);
        window.setTimeout(() => {
            setCopying(false);
            onOpenChange(false);
            if (settings.failCopies) {
                onFailed();
            } else {
                onCopy();
            }
        }, copyDuration);
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(nextOpen) => {
                if (!copying) {
                    onOpenChange(nextOpen);
                }
            }}
            dismissible={!copying}
            title={title}
            description={description}
            footer={
                <>
                    <Button variant="outlined" color="secondary" disabled={copying} onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button disabled={!canCopy} loading={copying} onClick={copy}>
                        {copyLabel}
                    </Button>
                </>
            }
        >
            <div className={styles.copyForm}>
                <Field label="Scope" description={scopeOptions.length === 1 ? "The only scope you can edit." : undefined}>
                    <Select
                        name="scope"
                        options={scopeOptions}
                        value={scopeId}
                        onChange={onScopeChange}
                        readOnly={scopeOptions.length === 1 || copying}
                        placeholder="Choose a scope"
                    />
                </Field>
                {children}
            </div>
        </Dialog>
    );
}
