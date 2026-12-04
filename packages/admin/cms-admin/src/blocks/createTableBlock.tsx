import { Dialog, OkayButton, useStackApi } from "@dextinity/admin";
import { DialogActions } from "@mui/material";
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
import { getTableSettingsValues, type TableSettingsDeclaration, type TableSettingsValues } from "./table/createTableSettings";
import { defaultTableColumnSettings, defaultTableRowSettings, hasVisibilitySetting, isHidden } from "./table/defaultTableSettings";
import { type TableBlockConfig, TableBlockContextProvider } from "./table/TableBlockContext";
import { TableBlockGrid } from "./table/TableBlockGrid";
import { createCellKey, createCellRoute, parseCellHash } from "./table/utils/cellRoute";
import { createTablePreviewText, getPlainTexts } from "./table/utils/createTablePreviewText";
import { BlockCategory, type BlockInputApi, type BlockInterface, type BlockOutputApi, type BlockPreviewContext, type BlockState } from "./types";
import { parallelAsyncEvery } from "./utils/parallelAsyncEvery";

export type TableBlockFactoryOptions<Cell extends BlockInterface = RichTextBlock> = {
    name?: string;
    /**
     * Declared with `createTableSettings`, shown in the menu of each row and stored as fields of the row.
     * The API must declare the same settings.
     * Defaults to `highlightSetting`.
     */
    rowSettings?: TableSettingsDeclaration;
    /**
     * Declared with `createTableSettings`, shown in the menu of each column and stored as fields of the column.
     * The API must declare the same settings.
     * Defaults to `columnWidthSetting` and `highlightSetting`.
     */
    columnSettings?: TableSettingsDeclaration;
    /**
     * Styles a cell in the grid depending on the settings of its row and column, e.g. with a border.
     * The style is applied on top of the background that `highlightSetting` gives a highlighted row or column,
     * and of the stripes that `visibilitySetting` gives a hidden row or column.
     */
    getCellStyle?: TableBlockConfig["getCellStyle"];
} & (
    | {
          cellBlock: Cell;
          richText?: never;
      }
    | {
          /** @deprecated Use `cellBlock` instead. */
          richText: Cell;
          cellBlock?: never;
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
> extends TableSettingsValues {
    id: string;
    cellValues: TableBlockCellValueState<CellState>[];
}

export interface TableBlockColumnState extends TableSettingsValues {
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

interface TableBlockRow<Value> extends TableSettingsValues {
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

// The grid doesn't show a cell value whose column was removed, so it can't be edited. The API also treats it as invisible.
const getCellsWithColumn = <CellState,>(state: TableBlockState<CellState>) => {
    const columnIds = new Set(state.columns.map((column) => column.id));
    return getCells(state).filter((cell) => columnIds.has(cell.columnId));
};

export const createTableBlock = <Cell extends BlockInterface = RichTextBlock>(
    options: TableBlockFactoryOptions<Cell>,
    override?: (block: TableBlock<Cell>) => TableBlock<Cell>,
): TableBlock<Cell> => {
    const { name = "Table", rowSettings = defaultTableRowSettings, columnSettings = defaultTableColumnSettings, getCellStyle } = options;
    // TypeScript can't narrow the options union by `cellBlock` because the block type is generic
    const CellBlock = options.cellBlock ?? (options.richText as Cell);
    type CellState = BlockState<Cell>;

    const tableHasVisibilitySetting = hasVisibilitySetting(rowSettings) || hasVisibilitySetting(columnSettings);

    // Like the API, without hidden rows and columns and without the cells whose column is hidden or removed.
    // A cell of a hidden column stays hidden when a visible column has the same id.
    const removeHiddenContent = <CellValue,>(state: TableBlockState<CellValue>): TableBlockState<CellValue> => {
        const visibleColumns = state.columns.filter((column) => !isHidden(columnSettings, column));
        const visibleColumnIds = new Set(visibleColumns.map((column) => column.id));
        const hiddenColumnIds = new Set(state.columns.filter((column) => isHidden(columnSettings, column)).map((column) => column.id));
        const isInVisibleColumn = (cell: TableBlockCellValueState<CellValue>) =>
            visibleColumnIds.has(cell.columnId) && !hiddenColumnIds.has(cell.columnId);

        return {
            columns: visibleColumns,
            rows: state.rows
                .filter((row) => !isHidden(rowSettings, row))
                .map((row) => ({ ...row, cellValues: row.cellValues.filter(isInVisibleColumn) })),
        };
    };

    // Ignores the fields of settings that aren't declared (anymore)
    const createColumnState = ({ id, ...settingsValues }: TableBlockColumnState): TableBlockColumnState => ({
        id,
        ...getTableSettingsValues(columnSettings, settingsValues),
    });

    const createRowState = <Value, NewValue>(
        { id, cellValues, ...settingsValues }: TableBlockRow<Value>,
        newCellValues: TableBlockCellValue<NewValue>[],
    ) => ({
        id,
        ...getTableSettingsValues(rowSettings, settingsValues),
        cellValues: newCellValues,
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
            columns: input.columns.map(createColumnState),
            rows: input.rows.map((row) =>
                createRowState(
                    row,
                    row.cellValues.map((cell) => ({
                        ...cell,
                        value: CellBlock.input2State(cell.value),
                    })),
                ),
            ),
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
            columns: output.columns.map(createColumnState),
            rows: await Promise.all(
                output.rows.map(async (row) =>
                    createRowState(
                        row,
                        await Promise.all(
                            row.cellValues.map(async (cell) => ({
                                ...cell,
                                value: await CellBlock.output2State(cell.value, context),
                            })),
                        ),
                    ),
                ),
            ),
        }),

        createPreviewState: (state: TableBlockState<CellState>, previewCtx: BlockPreviewContext & BlockContext) => {
            const previewedState = previewCtx.showVisibleOnly && tableHasVisibilitySetting ? removeHiddenContent(state) : state;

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

        previewContent: (state: TableBlockState<CellState>, context: BlockContext) => {
            const previewText = createTablePreviewText(state, (cellState) => getPlainTexts(CellBlock.previewContent(cellState, context)));

            return previewText.length > 0 ? [{ type: "text", content: previewText }] : [];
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
            const match = /^rows\.(\d+)\.cellValues\.(\d+)\.value(?:\.(.*))?$/.exec(jsonPath);
            if (!match) {
                throw new Error("TableBlock: Invalid jsonPath");
            }

            const [, rowIndex, cellIndex, cellJsonPath = ""] = match;
            const row = state.rows[Number(rowIndex)];
            const cell = row.cellValues[Number(cellIndex)];

            const cellHash = `#${createCellKey({ columnId: cell.columnId, rowId: row.id })}`;
            const cellBlockPath = CellBlock.resolveDependencyPath(cell.value, cellJsonPath);

            return cellBlockPath.length > 0 ? `${cellHash}/${cellBlockPath}` : cellHash;
        },

        extractTextContents: (state, options) => {
            const cells = getCells(options.includeInvisibleContent ? state : removeHiddenContent(state));
            return cells.flatMap((cell) => CellBlock.extractTextContents?.(cell.value, options) ?? []);
        },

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
                <TableBlockContextProvider
                    CellBlock={CellBlock}
                    rowSettings={rowSettings}
                    columnSettings={columnSettings}
                    getCellStyle={getCellStyle}
                >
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
