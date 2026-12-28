import type { ColumnFiltersState, PaginationState, SortingState } from "@tanstack/react-table";
import { createContext, type Dispatch, type PropsWithChildren, type SetStateAction, useContext, useMemo, useState } from "react";

import { compareProducts, createEntries, type HistoryEntry, toIsoLocal } from "./changeHistory";
import { type Change, currentUser, type HistoryItem, historyItems, initialChanges, initialProducts, now, type Product } from "./historyData";
import { savesSetting } from "./historyOptions";

interface OverviewState {
    globalFilter: string;
    setGlobalFilter: Dispatch<SetStateAction<string>>;
    columnFilters: ColumnFiltersState;
    setColumnFilters: Dispatch<SetStateAction<ColumnFiltersState>>;
    sorting: SortingState;
    setSorting: Dispatch<SetStateAction<SortingState>>;
    pagination: PaginationState;
    setPagination: Dispatch<SetStateAction<PaginationState>>;
}

interface HistoryState {
    products: Product[];
    items: HistoryItem[];
    /** Newest first. */
    entries: HistoryEntry[];
    /** Saves the product and adds what changed to the history. */
    publish: (product: Product) => void;
    /** The entry the user came from in the overview, marked in the history of its item. */
    markedEntryId: string | null;
    setMarkedEntryId: (id: string | null) => void;
    /** The search, filters, order, and page of the overview, so that they are still there when the user comes back to it. */
    overview: OverviewState;
}

const HistoryContext = createContext<HistoryState | null>(null);

export function useHistory() {
    const history = useContext(HistoryContext);
    if (history == null) {
        throw new Error("useHistory needs a HistoryProvider");
    }
    return history;
}

/** Keeps the products and their history while the pages of the prototype change. */
export function HistoryProvider({ children }: PropsWithChildren) {
    const [products, setProducts] = useState(initialProducts);
    const [changes, setChanges] = useState<Change[]>(initialChanges);
    const [markedEntryId, setMarkedEntryId] = useState<string | null>(null);
    const [globalFilter, setGlobalFilter] = useState("");
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
    const [sorting, setSorting] = useState<SortingState>([{ id: "at", desc: true }]);
    const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });
    const overview = { globalFilter, setGlobalFilter, columnFilters, setColumnFilters, sorting, setSorting, pagination, setPagination };
    const grouped = savesSetting.useValue() === "grouped";
    const entries = useMemo(() => createEntries(changes, { grouped }), [changes, grouped]);
    const items = useMemo(
        () => historyItems.map((item) => ({ ...item, name: products.find((product) => product.id === item.id)?.name ?? item.name })),
        [products],
    );

    function publish(product: Product) {
        const before = products.find((candidate) => candidate.id === product.id);
        const fields = before != null ? compareProducts(before, product) : [];
        if (fields.length === 0) {
            return;
        }
        setProducts(products.map((candidate) => (candidate.id === product.id ? product : candidate)));
        setChanges([
            {
                id: `new-${changes.length}`,
                itemId: product.id,
                type: "changed",
                // A few seconds after the one before, in the sample data's time
                at: toIsoLocal(new Date(now.getTime() + (changes.length - initialChanges.length) * 20_000)),
                people: [currentUser],
                channel: "app",
                fields,
            },
            ...changes,
        ]);
    }

    return (
        <HistoryContext.Provider value={{ products, items, entries, publish, markedEntryId, setMarkedEntryId, overview }}>
            {children}
        </HistoryContext.Provider>
    );
}
