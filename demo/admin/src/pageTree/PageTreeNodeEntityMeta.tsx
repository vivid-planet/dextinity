import { gql } from "@apollo/client";
import { PageTree } from "@dextinity/admin-icons";
import type { EntityMeta } from "@dextinity/cms-admin";
import { categoryToUrlParam } from "@src/pageTree/pageTreeCategories";
import type { GQLPageTreeNodeEntityMetaQuery, GQLPageTreeNodeEntityMetaQueryVariables } from "@src/pageTree/PageTreeNodeEntityMeta.generated";
import { FormattedMessage } from "react-intl";

export const PageTreeNodeEntityMeta: EntityMeta = {
    displayName: <FormattedMessage id="pageTreeNode.displayName" defaultMessage="PageTreeNode" />,
    icon: PageTree,
    resolvePath: async ({ apolloClient, id }) => {
        const { data, error } = await apolloClient.query<GQLPageTreeNodeEntityMetaQuery, GQLPageTreeNodeEntityMetaQueryVariables>({
            query: gql`
                query PageTreeNodeEntityMeta($id: ID!) {
                    pageTreeNode(id: $id) {
                        id
                        category
                    }
                }
            `,
            variables: {
                id,
            },
        });

        if (error || !data?.pageTreeNode) {
            throw new Error(`Error for PageTreeNode ${id}: ${error?.message ?? "PageTreeNode is undefined"}`);
        }

        return `/pages/pagetree/${categoryToUrlParam(data.pageTreeNode.category)}/${data.pageTreeNode.id}/edit`;
    },
};
