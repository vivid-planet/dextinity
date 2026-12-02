import { Alert } from "@dextinity/admin";
import { Stack, Typography } from "@mui/material";
import type { GridRowSelectionModel } from "@mui/x-data-grid";
import { FormattedMessage } from "react-intl";

import { DataGrid } from "../../../dataGrid/DataGrid";
import { type DependentRow, useDependentColumns } from "./useDependentColumns";

interface SelectDependentsStepProps {
    fileName: string;
    rows: DependentRow[];
    loading: boolean;
    selectionModel: GridRowSelectionModel;
    onSelectionModelChange: (selectionModel: GridRowSelectionModel) => void;
}

export const SelectDependentsStep = ({ fileName, rows, loading, selectionModel, onSelectionModelChange }: SelectDependentsStepProps) => {
    const columns = useDependentColumns();

    return (
        <Stack spacing={4}>
            <Typography>
                <FormattedMessage
                    id="dextinity.dam.changeDependents.selectDependents.description"
                    defaultMessage="Select the dependents that should use a different file from the DAM. Dependents you don't select keep using {fileName}."
                    values={{ fileName: <strong>{fileName}</strong> }}
                />
            </Typography>
            <Alert severity="info">
                <FormattedMessage
                    id="dextinity.dam.changeDependents.selectDependents.cropHint"
                    defaultMessage="Dependents with a custom crop lose it: the crop is reset to Smart crop on the new file."
                />
            </Alert>
            <DataGrid
                autoHeight
                rows={rows}
                loading={loading}
                columns={[columns.name, columns.type, columns.crop]}
                checkboxSelection
                disableRowSelectionExcludeModel
                rowSelectionModel={selectionModel}
                onRowSelectionModelChange={onSelectionModelChange}
                disableColumnMenu
                hideFooter
            />
        </Stack>
    );
};
