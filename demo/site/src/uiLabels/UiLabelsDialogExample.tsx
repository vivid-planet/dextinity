"use client";

import { Button, Dialog, StatTile, ToastViewport, useToasts, useUndoToast } from "@dextinity/ui";
import { useState } from "react";

export function UiLabelsDialogExample() {
    const [open, setOpen] = useState(false);
    const { toasts, add, dismiss } = useToasts();
    const { perform } = useUndoToast({ addToast: add });
    return (
        <>
            <Button onClick={() => setOpen(true)}>Open dialog</Button>
            <Dialog open={open} onOpenChange={setOpen} title="Rendered in the browser">
                <StatTile label="Visitors" value="1,204" trend="down" />
            </Dialog>
            <Button onClick={() => perform({ run: () => {}, undo: () => {}, message: "Page archived" })}>Archive page</Button>
            <ToastViewport toasts={toasts} onDismiss={dismiss} />
        </>
    );
}
