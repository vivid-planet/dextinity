import { gql, useQuery } from "@apollo/client";
import { Alert } from "@dextinity/admin";
import { formatDistanceToNow } from "date-fns";
import { FormattedMessage } from "react-intl";

import { useDamConfig } from "../../dam/config/damConfig";
import type { GQLDamFileLicenseValidityQuery, GQLDamFileLicenseValidityQueryVariables } from "./DamFileLicenseValidityAlert.generated";

const damFileLicenseValidityQuery = gql`
    query DamFileLicenseValidity($id: ID!) {
        damFile(id: $id) {
            id
            license {
                expirationDate
                isNotValidYet
                expiresWithinThirtyDays
                hasExpired
            }
        }
    }
`;

interface DamFileLicenseValidityAlertProps {
    fileId: string;
}

export const DamFileLicenseValidityAlert = ({ fileId }: DamFileLicenseValidityAlertProps) => {
    const { enableLicenseFeature } = useDamConfig();
    const { data } = useQuery<GQLDamFileLicenseValidityQuery, GQLDamFileLicenseValidityQueryVariables>(damFileLicenseValidityQuery, {
        variables: { id: fileId },
        skip: !enableLicenseFeature,
        fetchPolicy: "cache-and-network",
    });

    const license = data?.damFile.license;

    if (license?.hasExpired) {
        return (
            <Alert severity="error">
                <FormattedMessage id="dextinity.form.file.license.expired" defaultMessage="The license of this file has expired." />
            </Alert>
        );
    }

    if (license?.isNotValidYet) {
        return (
            <Alert severity="error">
                <FormattedMessage id="dextinity.form.file.license.notValidYet" defaultMessage="The license of this file isn't valid yet." />
            </Alert>
        );
    }

    if (license?.expiresWithinThirtyDays && license.expirationDate) {
        return (
            <Alert severity="warning">
                <FormattedMessage
                    id="dextinity.form.file.license.expiresSoon"
                    defaultMessage="The license of this file expires in {distance}."
                    values={{ distance: formatDistanceToNow(new Date(license.expirationDate)) }}
                />
            </Alert>
        );
    }

    return null;
};
