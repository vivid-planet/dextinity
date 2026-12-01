import { createContext, type PropsWithChildren, useContext, useMemo } from "react";

import type { BlockInterface } from "../types";
import type { TableSettingsDeclaration } from "./createTableSettings";

export type TableBlockConfig = {
    CellBlock: BlockInterface;
    rowSettings: TableSettingsDeclaration;
    columnSettings: TableSettingsDeclaration;
};

const TableBlockContext = createContext<TableBlockConfig | undefined>(undefined);

const noSettings: TableSettingsDeclaration = {};

type TableBlockContextProviderProps = PropsWithChildren<Pick<TableBlockConfig, "CellBlock"> & Partial<Omit<TableBlockConfig, "CellBlock">>>;

export const TableBlockContextProvider = ({
    CellBlock,
    rowSettings = noSettings,
    columnSettings = noSettings,
    children,
}: TableBlockContextProviderProps) => {
    const value = useMemo(() => ({ CellBlock, rowSettings, columnSettings }), [CellBlock, rowSettings, columnSettings]);

    return <TableBlockContext.Provider value={value}>{children}</TableBlockContext.Provider>;
};

export const useTableBlockContext = (): TableBlockConfig => {
    const context = useContext(TableBlockContext);
    if (!context) {
        throw new Error("useTableBlockContext must be used within a TableBlockContextProvider");
    }
    return context;
};
