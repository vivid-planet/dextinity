import type { SxProps, Theme } from "@mui/material/styles";
import { createContext, type PropsWithChildren, useContext, useMemo } from "react";

import type { BlockInterface } from "../types";
import type { TableSettingsDeclaration, TableSettingsValuesRecord } from "./createTableSettings";

export type TableBlockConfig = {
    CellBlock: BlockInterface;
    rowSettings: TableSettingsDeclaration;
    columnSettings: TableSettingsDeclaration;
    getCellStyle?: (cell: { row: TableSettingsValuesRecord; column: TableSettingsValuesRecord }) => SxProps<Theme> | undefined;
};

const TableBlockContext = createContext<TableBlockConfig | undefined>(undefined);

export const TableBlockContextProvider = ({
    CellBlock,
    rowSettings,
    columnSettings,
    getCellStyle,
    children,
}: PropsWithChildren<TableBlockConfig>) => {
    const tableConfig = useMemo(
        () => ({ CellBlock, rowSettings, columnSettings, getCellStyle }),
        [CellBlock, rowSettings, columnSettings, getCellStyle],
    );

    return <TableBlockContext.Provider value={tableConfig}>{children}</TableBlockContext.Provider>;
};

export const useTableBlockContext = (): TableBlockConfig => {
    const context = useContext(TableBlockContext);
    if (!context) {
        throw new Error("useTableBlockContext must be used within a TableBlockContextProvider");
    }
    return context;
};
