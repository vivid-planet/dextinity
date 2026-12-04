import { createContext, type PropsWithChildren, useContext } from "react";

import type { BlockInterface } from "../types";
import type { TableSettingsDeclaration } from "./createTableSettings";

export type TableBlockConfig = {
    CellBlock: BlockInterface;
    rowSettings: TableSettingsDeclaration;
    columnSettings: TableSettingsDeclaration;
};

const TableBlockContext = createContext<TableBlockConfig | undefined>(undefined);

export const TableBlockContextProvider = ({ value, children }: PropsWithChildren<{ value: TableBlockConfig }>) => (
    <TableBlockContext.Provider value={value}>{children}</TableBlockContext.Provider>
);

export const useTableBlockContext = (): TableBlockConfig => {
    const context = useContext(TableBlockContext);
    if (!context) {
        throw new Error("useTableBlockContext must be used within a TableBlockContextProvider");
    }
    return context;
};
