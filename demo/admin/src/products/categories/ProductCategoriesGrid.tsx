import { gql } from "@apollo/client";
import { useApolloClient, useQuery } from "@apollo/client/react";
import {
    Button,
    CrudContextMenu,
    CrudMoreActionsMenu,
    DataGridToolbar,
    FillSpace,
    type GridColDef,
    GridToolbarQuickFilter,
    muiGridFilterToGql,
    StackLink,
    useBufferedRowCount,
    useDataGridRemote,
    usePersistentColumnState,
    useStackSwitchApi,
} from "@dextinity/admin";
import { Add as AddIcon, Edit as EditIcon } from "@dextinity/admin-icons";
import { ActionLogMenuItem, useAiModeDataGridToolset } from "@dextinity/cms-admin";
import { IconButton } from "@mui/material";
import { DataGridPro, type GridRowOrderChangeParams, type GridSlotsComponent } from "@mui/x-data-grid-pro";
import { useMemo } from "react";
import { FormattedMessage, FormattedNumber, useIntl } from "react-intl";

import type {
    GQLDeleteProductCategoryMutation,
    GQLDeleteProductCategoryMutationVariables,
    GQLProductCategoriesGridFragment,
    GQLProductCategoriesGridQuery,
    GQLProductCategoriesGridQueryVariables,
    GQLUpdateProductCategoryPositionMutation,
    GQLUpdateProductCategoryPositionMutationVariables,
} from "./ProductCategoriesGrid.generated";

const productCategoriesFragment = gql`
    fragment ProductCategoriesGrid on ProductCategory {
        id
        title
        slug
        position
    }
`;

const productCategoriesQuery = gql`
    query ProductCategoriesGrid($offset: Int!, $limit: Int!, $sort: [ProductCategorySort!], $search: String) {
        productCategories(offset: $offset, limit: $limit, sort: $sort, search: $search) {
            nodes {
                ...ProductCategoriesGrid
            }
            totalCount
        }
    }
    ${productCategoriesFragment}
`;

const updateProductCategoryPositionMutation = gql`
    mutation UpdateProductCategoryPosition($id: ID!, $input: ProductCategoryUpdateInput!) {
        updateProductCategory(id: $id, input: $input) {
            id
            position
            updatedAt
        }
    }
`;

const deleteProductCategoryMutation = gql`
    mutation DeleteProductCategory($id: ID!) {
        deleteProductCategory(id: $id)
    }
`;

const maxCategoryCount = 100;

function ProductCategoriesGridToolbar() {
    return (
        <DataGridToolbar>
            <GridToolbarQuickFilter />
            <FillSpace />
            <CrudMoreActionsMenu overallActions={[<ActionLogMenuItem key="actionLog" openIn="page" />]} />
            <Button responsive startIcon={<AddIcon />} component={StackLink} pageName="add" payload="add">
                <FormattedMessage id="productCategory.productCategoriesGrid.newEntry" defaultMessage="New Product Category" />
            </Button>
        </DataGridToolbar>
    );
}

export function ProductCategoriesGrid() {
    const client = useApolloClient();
    const intl = useIntl();
    const dataGridProps = { ...useDataGridRemote({ queryParamsPrefix: "productCategories" }), ...usePersistentColumnState("ProductCategoriesGrid") };

    const stackSwitchApi = useStackSwitchApi();
    const { search } = muiGridFilterToGql([], dataGridProps.filterModel);

    const handleRowOrderChange = async ({ row: { id }, targetIndex }: GridRowOrderChangeParams) => {
        await client.mutate<GQLUpdateProductCategoryPositionMutation, GQLUpdateProductCategoryPositionMutationVariables>({
            mutation: updateProductCategoryPositionMutation,
            variables: { id, input: { position: targetIndex + 1 } },
            awaitRefetchQueries: true,
            refetchQueries: [productCategoriesQuery],
        });
    };
    const columns: GridColDef<GQLProductCategoriesGridFragment>[] = useMemo(() => {
        return [
            {
                field: "title",
                headerName: intl.formatMessage({ id: "productCategory.title", defaultMessage: "Title" }),
                filterable: false,
                sortable: false,
                flex: 1,
                minWidth: 150,
            },
            {
                field: "slug",
                headerName: intl.formatMessage({ id: "productCategory.slug", defaultMessage: "Slug" }),
                filterable: false,
                sortable: false,
                flex: 1,
                minWidth: 150,
            },
            {
                field: "position",
                headerName: intl.formatMessage({ id: "productCategory.position", defaultMessage: "Position" }),
                type: "number",
                filterable: false,
                sortable: false,
                renderCell: ({ value }) => {
                    return typeof value === "number" ? <FormattedNumber value={value} minimumFractionDigits={0} maximumFractionDigits={0} /> : "";
                },
                flex: 1,
                minWidth: 150,
            },
            {
                field: "actions",
                headerName: "",
                sortable: false,
                filterable: false,
                type: "actions",
                align: "right",
                pinned: "right",
                width: 84,
                renderCell: (params) => {
                    return (
                        <>
                            <IconButton color="primary" component={StackLink} pageName="edit" payload={params.row.id}>
                                <EditIcon />
                            </IconButton>
                            <CrudContextMenu
                                onDelete={async () => {
                                    await client.mutate<GQLDeleteProductCategoryMutation, GQLDeleteProductCategoryMutationVariables>({
                                        mutation: deleteProductCategoryMutation,
                                        variables: { id: params.row.id },
                                    });
                                }}
                                refetchQueries={[productCategoriesQuery]}
                            />
                        </>
                    );
                },
            },
        ];
    }, [client, intl]);

    const { data, loading, error } = useQuery<GQLProductCategoriesGridQuery, GQLProductCategoriesGridQueryVariables>(productCategoriesQuery, {
        variables: {
            offset: 0,
            limit: maxCategoryCount,
            sort: { field: "position", direction: "ASC" },
            search,
        },
        notifyOnNetworkStatusChange: false,
    });
    useAiModeDataGridToolset({
        entityName: "product_category",
        entityLabel: "product categories",
        columns,
        // Without paging, so that every category can be dragged to any position.
        dataGridProps: { ...dataGridProps, paginationModel: { page: 0, pageSize: maxCategoryCount }, onPaginationModelChange: undefined },
        rows: data?.productCategories.nodes ?? [],
        totalCount: data?.productCategories.totalCount,
        isLoading: loading,
        openEditForm: (id) => stackSwitchApi.activatePage("edit", id),
        openAddForm: () => stackSwitchApi.activatePage("add", "add"),
    });
    const rowCount = useBufferedRowCount(data?.productCategories.totalCount);
    if (error) {
        throw error;
    }
    const rows =
        data?.productCategories.nodes.map((node) => ({
            ...node,
            __reorder__: node.title,
        })) ?? [];

    return (
        <DataGridPro
            {...dataGridProps}
            disableRowSelectionOnClick
            rows={rows}
            rowCount={rowCount}
            columns={columns}
            loading={loading}
            slots={{
                toolbar: ProductCategoriesGridToolbar as GridSlotsComponent["toolbar"],
            }}
            // The position of a row moved among the search results would be its index among them, not among all categories.
            rowReordering={!search}
            onRowOrderChange={handleRowOrderChange}
            hideFooterPagination
            showToolbar
        />
    );
}
