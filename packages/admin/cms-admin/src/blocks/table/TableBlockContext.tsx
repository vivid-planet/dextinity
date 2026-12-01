import type { SxProps, Theme } from "@mui/material/styles";
import { createContext, type PropsWithChildren, useContext, useMemo } from "react";

import type { BlockInterface } from "../types";
import type { TableSettingsDeclaration, TableSettingsValues } from "./createTableSettings";

export type TableCellSettingsValues = {
    rowSettings: TableSettingsValues;
    columnSettings: TableSettingsValues;
};

export type TableBlockConfig = {
    CellBlock: BlockInterface;
    rowSettings: TableSettingsDeclaration;
    columnSettings: TableSettingsDeclaration;
    getCellStyle?: (cell: TableCellSettingsValues) => SxProps<Theme>;
};

const TableBlockContext = createContext<TableBlockConfig | undefined>(undefined);

const noSettings: TableSettingsDeclaration = {};

type TableBlockContextProviderProps = PropsWithChildren<Pick<TableBlockConfig, "CellBlock"> & Partial<Omit<TableBlockConfig, "CellBlock">>>;

export const TableBlockContextProvider = ({
    CellBlock,
    rowSettings = noSettings,
    columnSettings = noSettings,
    getCellStyle,
    children,
}: TableBlockContextProviderProps) => {
    const value = useMemo(() => ({ CellBlock, rowSettings, columnSettings, getCellStyle }), [CellBlock, rowSettings, columnSettings, getCellStyle]);

    return <TableBlockContext.Provider value={value}>{children}</TableBlockContext.Provider>;
};

export const useTableBlockContext = (): TableBlockConfig => {
    const context = useContext(TableBlockContext);
    if (!context) {
        throw new Error("useTableBlockContext must be used within a TableBlockContextProvider");
    }
    return context;
};
