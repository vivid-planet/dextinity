import { gql, useQuery } from "@apollo/client";
import { Chip } from "@mui/material";

import { useDextinityConfig } from "../config/DextinityConfigContext";
import { useDependenciesConfig } from "../dependencies/dependenciesConfig";
import type { GQLSearchResultPageTreeNodeQuery, GQLSearchResultPageTreeNodeQueryVariables } from "./SearchResultTypeChip.generated";

const pageTreeNodeQuery = gql`
    query SearchResultPageTreeNode($id: ID!) {
        pageTreeNode(id: $id) {
            id
            documentType
        }
    }
`;

interface SearchResultTypeChipProps {
    id: string;
    entityName: string;
}

export function SearchResultTypeChip({ id, entityName }: SearchResultTypeChipProps) {
    const { entityDependencyMap } = useDependenciesConfig();
    const { pageTree } = useDextinityConfig();
    const isPageTreeNode = entityName === "PageTreeNode";

    const { data } = useQuery<GQLSearchResultPageTreeNodeQuery, GQLSearchResultPageTreeNodeQueryVariables>(pageTreeNodeQuery, {
        variables: { id },
        skip: !isPageTreeNode,
    });

    const documentType = data?.pageTreeNode?.documentType;
    const label =
        (isPageTreeNode && documentType ? (pageTree?.documentTypes[documentType]?.displayName ?? documentType) : undefined) ??
        entityDependencyMap[entityName]?.displayName ??
        entityName;

    return <Chip label={label} size="small" sx={{ flexShrink: 0, ml: 2 }} />;
}
