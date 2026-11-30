import { FormattedMessage } from "react-intl";

export const warningMessages = {
    missingSeoMetadata: <FormattedMessage id="dextinity.warnings.missingSeoMetadata" defaultMessage="Missing SEO Meta Data" />,
    fileLicenseSoonToExpire: <FormattedMessage id="dextinity.warnings.file.license.soonToExpire" defaultMessage="File license expires soon" />,
    fileLicenseExpired: <FormattedMessage id="dextinity.warnings.file.license.expired" defaultMessage="File license has expired" />,
    fileLicenseNotValidYet: <FormattedMessage id="dextinity.warnings.file.license.notValidYet" defaultMessage="File license is not valid yet" />,
    fileLicenseRequired: <FormattedMessage id="dextinity.warnings.file.license.required" defaultMessage="File license is missing" />,
    missingAltText: <FormattedMessage id="dextinity.warnings.missingAltText" defaultMessage="Missing alt text" />,
    invalidTarget: <FormattedMessage id="dextinity.warnings.invalidTarget" defaultMessage="Invalid Target" />,
    missingTarget: <FormattedMessage id="dextinity.warnings.missingTarget" defaultMessage="Missing Target" />,
};
