import { convertFromRaw, type RawDraftContentState } from "draft-js";
import { FormattedMessage } from "react-intl";

const requiredMessage = <FormattedMessage id="dextinity.form.required" defaultMessage="Required" />;

/**
 * @deprecated The `@dextinity/admin-rte` package is deprecated. Use `TipTapRichTextEditor` from `@dextinity/admin` instead.
 */
export const requiredValidator = (value: string | RawDraftContentState | undefined) => {
    if (value === undefined) {
        return requiredMessage;
    }

    const rawState = typeof value === "string" ? JSON.parse(value) : value;
    const contentState = convertFromRaw(rawState);
    const hasText = contentState.hasText();
    return hasText ? undefined : requiredMessage;
};
