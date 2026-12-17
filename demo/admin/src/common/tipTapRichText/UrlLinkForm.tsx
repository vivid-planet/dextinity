import type { TipTapRichTextEditorLinkFormProps } from "@dextinity/admin";
import { TextField } from "@mui/material";
import { FormattedMessage } from "react-intl";

export interface UrlLinkData {
    url: string;
}

export function UrlLinkForm({ data, onChange }: TipTapRichTextEditorLinkFormProps<UrlLinkData>) {
    return (
        <TextField
            fullWidth
            type="url"
            label={<FormattedMessage id="tipTapRichText.link.url" defaultMessage="URL" />}
            value={data.url}
            onChange={(event) => onChange({ url: event.target.value })}
        />
    );
}
