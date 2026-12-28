import { CancelButton, DeleteButton, Dialog, OkayButton } from "@dextinity/admin";
import { DialogActions, DialogContent, TextField } from "@mui/material";
import type { Editor } from "@tiptap/react";
import { useState } from "react";
import { FormattedMessage } from "react-intl";

interface UrlLinkDialogProps {
    editor: Editor;
    onClose: () => void;
}

export function UrlLinkDialog({ editor, onClose }: UrlLinkDialogProps) {
    const isEditing = editor.isActive("link");
    const [url, setUrl] = useState<string>(isEditing ? (editor.getAttributes("link").href ?? "") : "");

    const handleRemove = () => {
        editor.chain().focus().extendMarkRange("link").unsetLink().run();
        onClose();
    };

    const handleSubmit = () => {
        editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
        onClose();
    };

    return (
        <Dialog
            open
            onClose={onClose}
            title={
                isEditing ? (
                    <FormattedMessage id="tipTapRichText.link.edit" defaultMessage="Edit link" />
                ) : (
                    <FormattedMessage id="tipTapRichText.link.insert" defaultMessage="Insert link" />
                )
            }
        >
            <DialogContent>
                <TextField
                    fullWidth
                    autoFocus
                    type="url"
                    label={<FormattedMessage id="tipTapRichText.link.url" defaultMessage="URL" />}
                    value={url}
                    onChange={(event) => setUrl(event.target.value)}
                />
            </DialogContent>
            <DialogActions>
                <CancelButton onClick={onClose} />
                {isEditing && (
                    <DeleteButton onClick={handleRemove}>
                        <FormattedMessage id="tipTapRichText.link.remove" defaultMessage="Remove link" />
                    </DeleteButton>
                )}
                <OkayButton onClick={handleSubmit} disabled={url === ""} />
            </DialogActions>
        </Dialog>
    );
}
