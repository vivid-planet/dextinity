import { gql, useQuery } from "@apollo/client";
import { Stack } from "@mui/material";

import { useDamConfig } from "../../dam/config/damConfig";
import { LicenseValidityTags } from "../../dam/DataGrid/tags/LicenseValidityTags";
import type { GQLDamFileLicenseValidityQuery, GQLDamFileLicenseValidityQueryVariables } from "./DamFileLicenseValidityTags.generated";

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

interface DamFileLicenseValidityTagsProps {
    fileId: string;
}

export const DamFileLicenseValidityTags = ({ fileId }: DamFileLicenseValidityTagsProps) => {
    const { enableLicenseFeature } = useDamConfig();
    const { data } = useQuery<GQLDamFileLicenseValidityQuery, GQLDamFileLicenseValidityQueryVariables>(damFileLicenseValidityQuery, {
        variables: { id: fileId },
        skip: !enableLicenseFeature,
        fetchPolicy: "cache-and-network",
    });

    const license = data?.damFile.license;
    if (!license || !(license.isNotValidYet || license.expiresWithinThirtyDays || license.hasExpired)) {
        return null;
    }

    return (
        <Stack direction="row" spacing={1} padding={2} paddingTop={0}>
            <LicenseValidityTags
                expirationDate={license.expirationDate ? new Date(license.expirationDate) : undefined}
                isNotValidYet={license.isNotValidYet}
                expiresWithinThirtyDays={license.expiresWithinThirtyDays}
                hasExpired={license.hasExpired}
            />
        </Stack>
    );
};
