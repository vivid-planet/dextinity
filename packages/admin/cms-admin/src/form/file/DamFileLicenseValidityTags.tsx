import { gql } from "@apollo/client";
import { useQuery } from "@apollo/client/react";
import { Stack } from "@mui/material";

import { useDamConfig } from "../../dam/config/damConfig";
import { LicenseValidityTags } from "../../dam/DataGrid/tags/LicenseValidityTags";
import type {
    GQLDamFileLicenseValidityFragment,
    GQLDamFileLicenseValidityTagsQuery,
    GQLDamFileLicenseValidityTagsQueryVariables,
} from "./DamFileLicenseValidityTags.generated";

const damFileLicenseValidityFragment = gql`
    fragment DamFileLicenseValidity on DamFile {
        id
        license {
            expirationDate
            isNotValidYet
            expiresWithinThirtyDays
            hasExpired
        }
    }
`;

const damFileLicenseValidityQuery = gql`
    query DamFileLicenseValidityTags($id: ID!) {
        damFile(id: $id) {
            ...DamFileLicenseValidity
        }
    }
    ${damFileLicenseValidityFragment}
`;

interface DamFileLicenseValidityTagsProps {
    fileId: string;
}

export const DamFileLicenseValidityTags = ({ fileId }: DamFileLicenseValidityTagsProps) => {
    const { enableLicenseFeature } = useDamConfig();
    const { data } = useQuery<GQLDamFileLicenseValidityTagsQuery, GQLDamFileLicenseValidityTagsQueryVariables>(damFileLicenseValidityQuery, {
        variables: { id: fileId },
        skip: !enableLicenseFeature,
        fetchPolicy: "cache-and-network",
    });

    const file: GQLDamFileLicenseValidityFragment | undefined = data?.damFile;
    const license = file?.license;
    if (!license || !(license.isNotValidYet || license.expiresWithinThirtyDays || license.hasExpired)) {
        return null;
    }

    return (
        <Stack direction="row" spacing={1} sx={{ marginTop: 1 }}>
            <LicenseValidityTags
                expirationDate={license.expirationDate ? new Date(license.expirationDate) : undefined}
                isNotValidYet={license.isNotValidYet}
                expiresWithinThirtyDays={license.expiresWithinThirtyDays}
                hasExpired={license.hasExpired}
            />
        </Stack>
    );
};
