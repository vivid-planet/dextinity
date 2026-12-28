import { type ColumnFiltersState, createColumnHelper, type SortingState } from "@tanstack/react-table";
import { useMemo, useState } from "react";

import { Button } from "../../../components/button/Button";
import { EmptyState } from "../../../components/emptyState/EmptyState";
import { FilterBar } from "../../../components/filterBar/FilterBar";
import { FilterChip } from "../../../components/filterChip/FilterChip";
import { Icon } from "../../../components/icon/Icon";
import { ListLayout } from "../../../components/listLayout/ListLayout";
import { MenuItem } from "../../../components/menu/MenuItem";
import { PageHeader } from "../../../components/pageHeader/PageHeader";
import { Panel } from "../../../components/panel/Panel";
import { StatusIndicator } from "../../../components/statusIndicator/StatusIndicator";
import { TableActionsCell } from "../../../components/table/TableActionsCell";
import { TableRowLink } from "../../../components/table/TableRowLink";
import { actionsColumn } from "../../../table/table/actionsColumn";
import { Table } from "../../../table/table/Table";
import { type DefaultTableFeatures, useTable } from "../../../table/table/useTable";
import { PageTypeShell } from "../../pageTypes/PageTypeShell";
import { usePrototypeNavigation } from "../../pageTypes/prototypeNavigation";
import { formatPrice } from "./changeHistory";
import { useHistory } from "./HistoryContext";
import { type Product, type ProductStatus, productStatuses } from "./historyData";
import { HistoryDialog } from "./HistoryDialog";
import styles from "./historyPrototype.module.scss";

const statusFilters: (ProductStatus | undefined)[] = [undefined, "active", "draft", "discontinued"];

const columnHelper = createColumnHelper<DefaultTableFeatures, Product>();
const dataColumns = columnHelper.columns([
    columnHelper.accessor(({ name, sku }) => `${name} ${sku}`, {
        id: "name",
        header: "Name",
        minSize: 200,
        cell: ({ row }) => (
            <span className={styles.itemCell}>
                <TableRowLink href={`#products/${row.original.id}`} className={styles.itemName}>
                    {row.original.name}
                </TableRowLink>
                <span className={styles.secondLine}>{row.original.sku}</span>
            </span>
        ),
    }),
    columnHelper.accessor("manufacturer", { header: "Manufacturer", size: 190, enableGlobalFilter: false }),
    columnHelper.accessor("status", {
        header: "Status",
        size: 150,
        enableGlobalFilter: false,
        filterFn: "equals",
        cell: ({ getValue }) => <StatusIndicator status={productStatuses[getValue()].indicator}>{productStatuses[getValue()].label}</StatusIndicator>,
    }),
    columnHelper.accessor("price", {
        header: "Price",
        size: 120,
        enableGlobalFilter: false,
        meta: { align: "end" },
        cell: ({ getValue }) => formatPrice(getValue()),
    }),
    columnHelper.accessor("stock", { header: "Stock", size: 90, enableGlobalFilter: false, meta: { align: "end" } }),
]);

function ProductActionsCell({ product, onHistoryOpen }: { product: Product; onHistoryOpen: () => void }) {
    const [open, setOpen] = useState(false);
    const prototype = usePrototypeNavigation();
    return (
        <TableActionsCell label={`Actions for ${product.name}`} open={open} onOpenChange={setOpen}>
            <MenuItem label="Edit" icon={<Icon name="edit" />} onClick={() => prototype?.navigate(`products/${product.id}`)} />
            <MenuItem label="History" icon={<Icon name="history" />} onClick={onHistoryOpen} />
        </TableActionsCell>
    );
}

export function ProductList() {
    const { products } = useHistory();
    const [globalFilter, setGlobalFilter] = useState("");
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
    const [sorting, setSorting] = useState<SortingState>([]);
    const [historyProductId, setHistoryProductId] = useState<string>();
    const [historyOpen, setHistoryOpen] = useState(false);
    const columns = useMemo(
        () =>
            columnHelper.columns([
                ...dataColumns,
                columnHelper.display({
                    ...actionsColumn(),
                    cell: ({ row }) => (
                        <ProductActionsCell
                            product={row.original}
                            onHistoryOpen={() => {
                                setHistoryProductId(row.original.id);
                                setHistoryOpen(true);
                            }}
                        />
                    ),
                }),
            ]),
        [],
    );
    const table = useTable({
        columns,
        data: products,
        getRowId: (product) => product.id,
        state: { globalFilter, columnFilters, sorting },
        onGlobalFilterChange: setGlobalFilter,
        onColumnFiltersChange: setColumnFilters,
        onSortingChange: setSorting,
    });
    const statusColumn = table.getColumn("status");

    return (
        <PageTypeShell currentId="products">
            <ListLayout
                header={<PageHeader eyebrow="Catalog" title="Products" subtitle={`${products.length} products`} />}
                toolbar={
                    <FilterBar
                        searchValue={globalFilter}
                        onSearchChange={(value) => table.setGlobalFilter(value)}
                        labels={{ search: "Search by name or SKU", searchPlaceholder: "Search by name or SKU" }}
                        resultCount={table.getRowCount()}
                    >
                        {statusFilters.map((status) => (
                            <FilterChip
                                key={status ?? "all"}
                                selected={statusColumn?.getFilterValue() === status}
                                onClick={() => statusColumn?.setFilterValue(status)}
                                count={
                                    status == null
                                        ? statusColumn?.getFacetedRowModel().rows.length
                                        : (statusColumn?.getFacetedUniqueValues().get(status) ?? 0)
                                }
                                startAdornment={
                                    status == null ? undefined : <StatusIndicator status={productStatuses[status].indicator} decorative />
                                }
                            >
                                {status == null ? "All" : productStatuses[status].label}
                            </FilterChip>
                        ))}
                    </FilterBar>
                }
            >
                <Panel>
                    <Table
                        aria-label="Products"
                        table={table}
                        emptyState={
                            <EmptyState
                                icon={<Icon name="search" />}
                                title="No matching products"
                                description="Check the spelling or reset the filters."
                                actions={
                                    <Button
                                        variant="outlined"
                                        color="secondary"
                                        size="small"
                                        onClick={() => {
                                            table.setGlobalFilter("");
                                            table.resetColumnFilters(true);
                                        }}
                                    >
                                        Reset filters
                                    </Button>
                                }
                            />
                        }
                    />
                </Panel>
            </ListLayout>
            {historyProductId != null && <HistoryDialog itemId={historyProductId} open={historyOpen} onOpenChange={setHistoryOpen} />}
        </PageTypeShell>
    );
}
