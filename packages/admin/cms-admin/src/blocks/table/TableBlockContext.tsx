import { createContext, type PropsWithChildren, useContext, useMemo } from "react";

import type { BlockInterface } from "../types";
import type { TableSettingsDeclaration } from "./createTableSettings";

export type TableBlockConfig = {
    CellBlock: BlockInterface;
    rowSettings: TableSettingsDeclaration;
    columnSettings: TableSettingsDeclaration;
};

const TableBlockContext = createContext<TableBlockConfig | undefined>(undefined);

export const TableBlockContextProvider = ({ CellBlock, rowSettings, columnSettings, children }: PropsWithChildren<TableBlockConfig>) => {
    const tableConfig = useMemo(() => ({ CellBlock, rowSettings, columnSettings }), [CellBlock, rowSettings, columnSettings]);

    return <TableBlockContext.Provider value={tableConfig}>{children}</TableBlockContext.Provider>;
};

export const useTableBlockContext = (): TableBlockConfig => {
    const context = useContext(TableBlockContext);
    if (!context) {
        throw new Error("useTableBlockContext must be used within a TableBlockContextProvider");
    }
    return context;
};
