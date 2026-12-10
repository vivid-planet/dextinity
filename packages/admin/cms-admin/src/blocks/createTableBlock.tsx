import { Dialog, OkayButton, useStackApi } from "@dextinity/admin";
import { DialogActions } from "@mui/material";
import type { SxProps, Theme } from "@mui/material/styles";
import { useMemo, useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { useLocation } from "react-router";
import { v4 as uuid } from "uuid";

import type { BlockContext } from "./context/BlockContext";
import type { RichTextBlock } from "./createRichTextBlock";
import { BlocksFinalForm } from "./form/BlocksFinalForm";
import { createBlockSkeleton } from "./helpers/createBlockSkeleton";
import { deduplicateBlockDependencies } from "./helpers/deduplicateBlockDependencies";
import { SelectPreviewComponent } from "./iframebridge/SelectPreviewComponent";
import {
    getTableSettingsValues,
    type TableSettingsDeclaration,
    type TableSettingsValues,
    type TableSettingsValuesRecord,
} from "./table/createTableSettings";
import { assertValidTableSettings, defaultTableColumnSettings, highlightSetting } from "./table/defaultTableSettings";
import { type TableBlockConfig, TableBlockContextProvider } from "./table/TableBlockContext";
import { TableBlockGrid } from "./table/TableBlockGrid";
import { createCellRoute, parseCellHash } from "./table/utils/cellRoute";
import { createTablePreviewText, getCellValuesRowByRow, getPlainTexts } from "./table/utils/createTablePreviewText";
import { removeHiddenRowsAndColumns } from "./table/utils/removeHiddenRowsAndColumns";
import { BlockCategory, type BlockInputApi, type BlockInterface, type BlockOutputApi, type BlockPreviewContext, type BlockState } from "./types";
import { parallelAsyncEvery } from "./utils/parallelAsyncEvery";

type TableSettingsOptions<RowSettings extends TableSettingsDeclaration, ColumnSettings extends TableSettingsDeclaration> = {
    /**
     * Declared with `createTableSettings`, shown in the menu of each row and stored as fields of the row.
     * The API must declare the same settings.
     * Defaults to `highlightSetting`.
     */
    rowSettings?: RowSettings;
    /**
     * Declared with `createTableSettings`, shown in the menu of each column and stored as fields of the column.
     * The API must declare the same settings.
     * Defaults to `columnWidthSetting` and `highlightSetting`.
     */
    columnSettings?: ColumnSettings;
    /**
     * Styles a cell in the grid by the settings of its row and column, e.g. with a border.
     * The style is applied on top of the background that `highlightSetting` gives a highlighted row or column,
     * and of the stripes that `visibilitySetting` gives a hidden row or column.
     */
    getCellStyle?: (cell: { row: TableSettingsValues<RowSettings>; column: TableSettingsValues<ColumnSettings> }) => SxProps<Theme> | undefined;
};

export type TableBlockFactoryOptions<
    Cell extends BlockInterface = RichTextBlock,
    RowSettings extends TableSettingsDeclaration = typeof highlightSetting,
    ColumnSettings extends TableSettingsDeclaration = typeof defaultTableColumnSettings,
> = {
    name?: string;
} & TableSettingsOptions<RowSettings, ColumnSettings> &
    (
        | { cellBlock: Cell }
        | {
              /** @deprecated Use `cellBlock` instead. */
              richText: Cell;
          }
    );

interface TableBlockCellValueState<
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    CellState = any,
> {
    columnId: string;
    value: CellState;
}

export interface TableBlockRowState<
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    CellState = any,
> extends TableSettingsValuesRecord {
    id: string;
    cellValues: TableBlockCellValueState<CellState>[];
}

export interface TableBlockColumnState extends TableSettingsValuesRecord {
    id: string;
}

export interface TableBlockState<
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    CellState = any,
> {
    columns: TableBlockColumnState[];
    rows: TableBlockRowState<CellState>[];
}

interface TableBlockCellValue<Value> {
    columnId: string;
    value: Value;
}

interface TableBlockRow<Value> extends TableSettingsValuesRecord {
    id: string;
    cellValues: TableBlockCellValue<Value>[];
}

interface TableBlockCells<Value> {
    columns: TableBlockColumnState[];
    rows: TableBlockRow<Value>[];
}

type TableBlock<Cell extends BlockInterface> = BlockInterface<
    TableBlockCells<BlockInputApi<Cell>>,
    TableBlockState<BlockState<Cell>>,
    TableBlockCells<BlockOutputApi<Cell>>
>;

const getCells = <CellState,>(state: TableBlockState<CellState>) => state.rows.flatMap((row) => row.cellValues);

const getCellsWithColumn = <CellState,>(state: TableBlockState<CellState>) => {
    const columnIds = new Set(state.columns.map((column) => column.id));
    return getCells(state).filter((cell) => columnIds.has(cell.columnId));
};

const cellDependencyJsonPathPattern = /^rows\.(\d+)\.cellValues\.(\d+)\.value(?:\.|$)/;

export const createTableBlock = <
    Cell extends BlockInterface = RichTextBlock,
    RowSettings extends TableSettingsDeclaration = typeof highlightSetting,
    ColumnSettings extends TableSettingsDeclaration = typeof defaultTableColumnSettings,
>(
    options: TableBlockFactoryOptions<Cell, RowSettings, ColumnSettings>,
    override?: (block: TableBlock<Cell>) => TableBlock<Cell>,
): TableBlock<Cell> => {
    const { name = "Table" } = options;
    const CellBlock = "cellBlock" in options ? options.cellBlock : options.richText;
    const rowSettings: TableSettingsDeclaration = options.rowSettings ?? highlightSetting;
    const columnSettings: TableSettingsDeclaration = options.columnSettings ?? defaultTableColumnSettings;
    assertValidTableSettings(rowSettings);
    assertValidTableSettings(columnSettings);
    const tableConfig: TableBlockConfig = { CellBlock, rowSettings, columnSettings, getCellStyle: options.getCellStyle };
    type CellState = BlockState<Cell>;

    const toColumnState = (column: TableBlockColumnState): TableBlockColumnState => ({
        id: column.id,
        ...getTableSettingsValues(columnSettings, column),
    });

    const getInitialTableState = (): TableBlockState<CellState> => {
        const columnIdOne = uuid();
        const columnIdTwo = uuid();

        return {
            columns: [
                { id: columnIdOne, ...getTableSettingsValues(columnSettings) },
                { id: columnIdTwo, ...getTableSettingsValues(columnSettings) },
            ],
            rows: [
                {
                    id: uuid(),
                    ...getTableSettingsValues(rowSettings),
                    cellValues: [
                        { columnId: columnIdOne, value: CellBlock.defaultValues() },
                        { columnId: columnIdTwo, value: CellBlock.defaultValues() },
                    ],
                },
                {
                    id: uuid(),
                    ...getTableSettingsValues(rowSettings),
                    cellValues: [
                        { columnId: columnIdOne, value: CellBlock.defaultValues() },
                        { columnId: columnIdTwo, value: CellBlock.defaultValues() },
                    ],
                },
            ],
        };
    };

    const TableBlock: TableBlock<Cell> = {
        ...createBlockSkeleton(),

        name,
        displayName: <FormattedMessage id="dextinity.blocks.table.displayName" defaultMessage="Table" />,
        category: BlockCategory.TextAndContent,

        defaultValues: getInitialTableState,

        input2State: (input: TableBlockCells<BlockInputApi<Cell>>): TableBlockState<CellState> => ({
            columns: input.columns.map(toColumnState),
            rows: input.rows.map((row) => ({
                id: row.id,
                ...getTableSettingsValues(rowSettings, row),
                cellValues: row.cellValues.map((cell) => ({
                    ...cell,
                    value: CellBlock.input2State(cell.value),
                })),
            })),
        }),

        state2Output: (state: TableBlockState<CellState>): TableBlockCells<BlockOutputApi<Cell>> => ({
            columns: state.columns,
            rows: state.rows.map((row) => ({
                ...row,
                cellValues: row.cellValues.map((cell) => ({
                    ...cell,
                    value: CellBlock.state2Output(cell.value),
                })),
            })),
        }),

        output2State: async (output: TableBlockCells<BlockOutputApi<Cell>>, context: BlockContext): Promise<TableBlockState<CellState>> => ({
            columns: output.columns.map(toColumnState),
            rows: await Promise.all(
                output.rows.map(async (row) => ({
                    id: row.id,
                    ...getTableSettingsValues(rowSettings, row),
                    cellValues: await Promise.all(
                        row.cellValues.map(async (cell) => ({
                            ...cell,
                            value: await CellBlock.output2State(cell.value, context),
                        })),
                    ),
                })),
            ),
        }),

        translateContent: async (state, translate) => ({
            ...state,
            rows: await Promise.all(
                state.rows.map(async (row) => ({
                    ...row,
                    cellValues: await Promise.all(
                        row.cellValues.map(async (cell) => ({
                            ...cell,
                            value: CellBlock.translateContent ? await CellBlock.translateContent(cell.value, translate) : cell.value,
                        })),
                    ),
                })),
            ),
        }),

        createPreviewState: (state: TableBlockState<CellState>, previewCtx: BlockPreviewContext & BlockContext) => {
            const previewedState = previewCtx.showVisibleOnly ? removeHiddenRowsAndColumns(state) : state;

            return {
                columns: previewedState.columns,
                rows: previewedState.rows.map((row) => ({
                    ...row,
                    cellValues: row.cellValues.map((cell) => {
                        const cellRoute = createCellRoute(previewCtx.parentUrl, { columnId: cell.columnId, rowId: row.id });

                        return {
                            ...cell,
                            value: {
                                ...CellBlock.createPreviewState(cell.value, { ...previewCtx, parentUrl: cellRoute, parentUrlSubRoute: undefined }),
                                adminMeta: { route: cellRoute },
                            },
                        };
                    }),
                })),
                adminMeta: { route: previewCtx.parentUrl },
            };
        },

        isValid: (state) => parallelAsyncEvery(getCellsWithColumn(state), (cell) => CellBlock.isValid(cell.value)),

        dependencies: (state) => {
            const cellDependencies = getCells(state).flatMap((cell) => CellBlock.dependencies?.(cell.value) ?? []);

            return deduplicateBlockDependencies(cellDependencies);
        },

        replaceDependenciesInOutput: (output, replacements) => ({
            ...output,
            rows: output.rows.map((row) => ({
                ...row,
                cellValues: row.cellValues.map((cell) => ({
                    ...cell,
                    value: CellBlock.replaceDependenciesInOutput(cell.value, replacements),
                })),
            })),
        }),

        resolveDependencyPath: (state, jsonPath) => {
            const match = cellDependencyJsonPathPattern.exec(jsonPath);
            if (!match) {
                throw new Error("TableBlock: Invalid jsonPath");
            }

            const [, rowIndex, cellIndex] = match;
            const row = state.rows[Number(rowIndex)];
            const cell = row.cellValues[Number(cellIndex)];

            // The table reads only a cell key from the hash, so the path inside the cell is not added.
            return createCellRoute("", { columnId: cell.columnId, rowId: row.id });
        },

        previewContent: (state: TableBlockState<CellState>, context: BlockContext) => {
            const previewText = createTablePreviewText(state, (cellState) => getPlainTexts(CellBlock.previewContent(cellState, context)));

            return previewText.length > 0 ? [{ type: "text", content: previewText }] : [];
        },

        extractTextContents: (state, options) => {
            const cellValues = options.includeInvisibleContent
                ? state.rows.flatMap((row) => row.cellValues.map((cellValue) => cellValue.value))
                : getCellValuesRowByRow(removeHiddenRowsAndColumns(state));
            return cellValues.flatMap((cellValue) => CellBlock.extractTextContents?.(cellValue, options) ?? []);
        },

        AdminComponent: ({ state, updateState }) => {
            const stackApi = useStackApi();
            const intl = useIntl();
            const [showDialog, setShowDialog] = useState(true);
            const [hasDialogOpened, setHasDialogOpened] = useState(false);
            const location = useLocation();
            const clickedCell = useMemo(() => parseCellHash(location.hash), [location.hash]);

            const handleDialogOpened = () => setHasDialogOpened(true);

            const closeTableBlock = () => {
                setShowDialog(false);
                stackApi?.goBack();
            };

            return (
                <TableBlockContextProvider value={tableConfig}>
                    <SelectPreviewComponent>
                        <BlocksFinalForm<TableBlockState<CellState>> onSubmit={updateState} initialValues={state}>
                            <Dialog
                                open={showDialog}
                                maxWidth="xl"
                                onClose={closeTableBlock}
                                title={intl.formatMessage({ id: "dextinity.blocks.table.displayName", defaultMessage: "Table" })}
                                PaperProps={{ sx: { height: "100%", maxHeight: 880 } }}
                                sx={(theme) => ({ zIndex: theme.zIndex.modal - 2 })}
                                slotProps={{ root: { slotProps: { transition: { onEntered: handleDialogOpened } } } }}
                            >
                                <TableBlockGrid state={state} updateState={updateState} clickedCell={hasDialogOpened ? clickedCell : undefined} />
                                <DialogActions>
                                    <OkayButton onClick={closeTableBlock} />
                                </DialogActions>
                            </Dialog>
                        </BlocksFinalForm>
                    </SelectPreviewComponent>
                </TableBlockContextProvider>
            );
        },
    };

    if (override) {
        return override(TableBlock);
    }

    return TableBlock;
};
