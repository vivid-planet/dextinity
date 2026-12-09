import type { SxProps, Theme } from "@mui/material/styles";
import { createContext, type PropsWithChildren, useContext } from "react";

import type { BlockInterface } from "../types";
import type { TableSettingsDeclaration, TableSettingsValuesRecord } from "./createTableSettings";

export type TableBlockConfig = {
    CellBlock: BlockInterface;
    rowSettings: TableSettingsDeclaration;
    columnSettings: TableSettingsDeclaration;
    // A method, because a function property would not accept the `getCellStyle` option, whose values have the narrower types of the declared settings
    getCellStyle?(cell: { row: TableSettingsValuesRecord; column: TableSettingsValuesRecord }): SxProps<Theme> | undefined;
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
