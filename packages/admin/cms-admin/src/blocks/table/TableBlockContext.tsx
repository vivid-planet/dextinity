import { createContext, type ReactNode, useContext } from "react";

import type { BlockInterface } from "../types";

type TableBlockContextValue = {
    CellBlock: BlockInterface;
};

const TableBlockContext = createContext<TableBlockContextValue | undefined>(undefined);

export const TableBlockContextProvider = ({ CellBlock, children }: TableBlockContextValue & { children: ReactNode }) => (
    <TableBlockContext.Provider value={{ CellBlock }}>{children}</TableBlockContext.Provider>
);

export const useTableBlockContext = (): TableBlockContextValue => {
    const context = useContext(TableBlockContext);
    if (!context) {
        throw new Error("useTableBlockContext must be used within a TableBlockContextProvider");
    }
    return context;
};
