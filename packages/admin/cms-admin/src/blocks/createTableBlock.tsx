import { Dialog, OkayButton, useStackApi } from "@dextinity/admin";
import { DialogActions } from "@mui/material";
import { useMemo, useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { useLocation } from "react-router";
import { v4 as uuid } from "uuid";

import type { TableBlockData } from "../blocks.generated";
import type { BlockContext } from "./context/BlockContext";
import type { RichTextBlock } from "./createRichTextBlock";
import { BlocksFinalForm } from "./form/BlocksFinalForm";
import { createBlockSkeleton } from "./helpers/createBlockSkeleton";
import { deduplicateBlockDependencies } from "./helpers/deduplicateBlockDependencies";
import { SelectPreviewComponent } from "./iframebridge/SelectPreviewComponent";
import { TableBlockContextProvider } from "./table/TableBlockContext";
import { TableBlockGrid } from "./table/TableBlockGrid";
import { createCellKey, createCellRoute, parseCellHash } from "./table/utils/cellRoute";
import { createTablePreviewText, getPlainTexts } from "./table/utils/createTablePreviewText";
import { BlockCategory, type BlockInputApi, type BlockInterface, type BlockOutputApi, type BlockPreviewContext, type BlockState } from "./types";
import { parallelAsyncEvery } from "./utils/parallelAsyncEvery";

export type TableBlockFactoryOptions<RichText extends BlockInterface = RichTextBlock> = {
    richText: RichText;
    name?: string;
};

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
> {
    id: string;
    highlighted: boolean;
    cellValues: TableBlockCellValueState<CellState>[];
}

export interface TableBlockState<
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    CellState = any,
> {
    columns: TableBlockData["columns"];
    rows: TableBlockRowState<CellState>[];
}

interface TableBlockCellValue<Value> {
    columnId: string;
    value: Value;
}

interface TableBlockRow<Value> {
    id: string;
    highlighted: boolean;
    cellValues: TableBlockCellValue<Value>[];
}

interface TableBlockCells<Value> {
    columns: TableBlockData["columns"];
    rows: TableBlockRow<Value>[];
}

type TableBlock<RichText extends BlockInterface> = BlockInterface<
    TableBlockCells<BlockInputApi<RichText>>,
    TableBlockState<BlockState<RichText>>,
    TableBlockCells<BlockOutputApi<RichText>>
>;

const getCells = <CellState,>(state: TableBlockState<CellState>) => state.rows.flatMap((row) => row.cellValues);

// The grid doesn't show a cell value whose column was removed, so it can't be edited. The API also treats it as invisible.
const getCellsWithColumn = <CellState,>(state: TableBlockState<CellState>) => {
    const columnIds = new Set(state.columns.map((column) => column.id));
    return getCells(state).filter((cell) => columnIds.has(cell.columnId));
};

export const createTableBlock = <RichText extends BlockInterface = RichTextBlock>(
    { richText: RichTextBlock, name = "Table" }: TableBlockFactoryOptions<RichText>,
    override?: (block: TableBlock<RichText>) => TableBlock<RichText>,
): TableBlock<RichText> => {
    type CellState = BlockState<RichText>;

    const getInitialTableState = (): TableBlockState<CellState> => {
        const columnIdOne = uuid();
        const columnIdTwo = uuid();

        return {
            columns: [
                { id: columnIdOne, size: "standard", highlighted: false },
                { id: columnIdTwo, size: "standard", highlighted: false },
            ],
            rows: [
                {
                    id: uuid(),
                    highlighted: false,
                    cellValues: [
                        { columnId: columnIdOne, value: RichTextBlock.defaultValues() },
                        { columnId: columnIdTwo, value: RichTextBlock.defaultValues() },
                    ],
                },
                {
                    id: uuid(),
                    highlighted: false,
                    cellValues: [
                        { columnId: columnIdOne, value: RichTextBlock.defaultValues() },
                        { columnId: columnIdTwo, value: RichTextBlock.defaultValues() },
                    ],
                },
            ],
        };
    };

    const TableBlock: TableBlock<RichText> = {
        ...createBlockSkeleton(),

        name,
        displayName: <FormattedMessage id="dextinity.blocks.table.displayName" defaultMessage="Table" />,
        category: BlockCategory.TextAndContent,

        defaultValues: getInitialTableState,

        input2State: (input: TableBlockCells<BlockInputApi<RichText>>): TableBlockState<CellState> => ({
            columns: input.columns,
            rows: input.rows.map((row) => ({
                ...row,
                cellValues: row.cellValues.map((cell) => ({
                    ...cell,
                    value: RichTextBlock.input2State(cell.value),
                })),
            })),
        }),

        state2Output: (state: TableBlockState<CellState>): TableBlockCells<BlockOutputApi<RichText>> => ({
            columns: state.columns,
            rows: state.rows.map((row) => ({
                ...row,
                cellValues: row.cellValues.map((cell) => ({
                    ...cell,
                    value: RichTextBlock.state2Output(cell.value),
                })),
            })),
        }),

        output2State: async (output: TableBlockCells<BlockOutputApi<RichText>>, context: BlockContext): Promise<TableBlockState<CellState>> => ({
            columns: output.columns,
            rows: await Promise.all(
                output.rows.map(async (row) => ({
                    ...row,
                    cellValues: await Promise.all(
                        row.cellValues.map(async (cell) => ({
                            ...cell,
                            value: await RichTextBlock.output2State(cell.value, context),
                        })),
                    ),
                })),
            ),
        }),

        createPreviewState: (state: TableBlockState<CellState>, previewCtx: BlockPreviewContext & BlockContext) => ({
            columns: state.columns,
            rows: state.rows.map((row) => ({
                ...row,
                cellValues: row.cellValues.map((cell) => {
                    const cellRoute = createCellRoute(previewCtx.parentUrl, { columnId: cell.columnId, rowId: row.id });

                    return {
                        ...cell,
                        value: {
                            ...RichTextBlock.createPreviewState(cell.value, { ...previewCtx, parentUrl: cellRoute, parentUrlSubRoute: undefined }),
                            adminMeta: { route: cellRoute },
                        },
                    };
                }),
            })),
            adminMeta: { route: previewCtx.parentUrl },
        }),

        previewContent: (state: TableBlockState<CellState>, context: BlockContext) => {
            const previewText = createTablePreviewText(state, (cellState) => getPlainTexts(RichTextBlock.previewContent(cellState, context)));

            return previewText.length > 0 ? [{ type: "text", content: previewText }] : [];
        },

        isValid: (state) => parallelAsyncEvery(getCellsWithColumn(state), (cell) => RichTextBlock.isValid(cell.value)),

        dependencies: (state) => {
            const cellDependencies = getCells(state).flatMap((cell) => RichTextBlock.dependencies?.(cell.value) ?? []);

            return deduplicateBlockDependencies(cellDependencies);
        },

        replaceDependenciesInOutput: (output, replacements) => ({
            ...output,
            rows: output.rows.map((row) => ({
                ...row,
                cellValues: row.cellValues.map((cell) => ({
                    ...cell,
                    value: RichTextBlock.replaceDependenciesInOutput(cell.value, replacements),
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
            const cellBlockPath = RichTextBlock.resolveDependencyPath(cell.value, cellJsonPath);

            return cellBlockPath.length > 0 ? `${cellHash}/${cellBlockPath}` : cellHash;
        },

        extractTextContents: (state, options) => {
            const cells = options.includeInvisibleContent ? getCells(state) : getCellsWithColumn(state);
            return cells.flatMap((cell) => RichTextBlock.extractTextContents?.(cell.value, options) ?? []);
        },

        translateContent: async (state, translate) => ({
            ...state,
            rows: await Promise.all(
                state.rows.map(async (row) => ({
                    ...row,
                    cellValues: await Promise.all(
                        row.cellValues.map(async (cell) => ({
                            ...cell,
                            value: RichTextBlock.translateContent ? await RichTextBlock.translateContent(cell.value, translate) : cell.value,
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
                <TableBlockContextProvider RichTextBlock={RichTextBlock}>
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
