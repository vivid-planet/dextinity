import { Alert } from "@dextinity/admin";
import { ArrowRight } from "@dextinity/admin-icons";
import { Card, CardContent, CardMedia, Checkbox, FormControlLabel, Stack, Typography } from "@mui/material";
import { styled } from "@mui/material/styles";
import type { ReactNode } from "react";
import { FormattedMessage } from "react-intl";

import { DataGrid } from "../../../dataGrid/DataGrid";
import type { GQLChangeDependentsFileFragment } from "./ChangeDependentsFile.fragment.generated";
import { getSimulatedCropMode } from "./changeDependentsPrototypeStore";
import { CropModeChip } from "./CropModeChip";
import { type DependentRow, useDependentColumns } from "./useDependentColumns";

interface ConfirmChangeStepProps {
    currentFile: GQLChangeDependentsFileFragment;
    newFile: GQLChangeDependentsFileFragment;
    selectedDependents: DependentRow[];
    isUnderstood: boolean;
    onIsUnderstoodChange: (isUnderstood: boolean) => void;
}

export const ConfirmChangeStep = ({ currentFile, newFile, selectedDependents, isUnderstood, onIsUnderstoodChange }: ConfirmChangeStepProps) => {
    const columns = useDependentColumns();
    const dependentsWithCustomCrop = selectedDependents.filter((dependent) => getSimulatedCropMode(dependent) === "custom");
    const count = selectedDependents.length;

    return (
        <Stack spacing={4}>
            <SwapPreview>
                <FilePreviewCard
                    file={currentFile}
                    caption={
                        <FormattedMessage id="dextinity.dam.changeDependents.confirm.oldFileCaption" defaultMessage="Stays in the DAM, not deleted" />
                    }
                />
                <ArrowRight color="primary" />
                <FilePreviewCard
                    file={newFile}
                    caption={
                        <FormattedMessage
                            id="dextinity.dam.changeDependents.confirm.newFileCaption"
                            defaultMessage="Used by {count, plural, one {# selected dependent} other {# selected dependents}} after the change"
                            values={{ count }}
                        />
                    }
                />
            </SwapPreview>
            <Alert
                severity="warning"
                title={
                    <FormattedMessage id="dextinity.dam.changeDependents.confirm.cropReset.title" defaultMessage="Crops are reset to Smart crop" />
                }
            >
                {dependentsWithCustomCrop.length > 0 ? (
                    <FormattedMessage
                        id="dextinity.dam.changeDependents.confirm.cropReset.withCustomCrops"
                        defaultMessage="{count, plural, one {# of the selected dependents has a custom crop that will be lost:} other {# of the selected dependents have a custom crop that will be lost:}} {names}."
                        values={{
                            count: dependentsWithCustomCrop.length,
                            names: <strong>{dependentsWithCustomCrop.map((dependent) => dependent.name).join(", ")}</strong>,
                        }}
                    />
                ) : (
                    <FormattedMessage
                        id="dextinity.dam.changeDependents.confirm.cropReset.withoutCustomCrops"
                        defaultMessage="None of the selected dependents has a custom crop, but the smart crop is recalculated for the new file."
                    />
                )}
            </Alert>
            <Alert
                severity="warning"
                title={<FormattedMessage id="dextinity.dam.changeDependents.confirm.review.title" defaultMessage="Review all changed dependents" />}
            >
                <FormattedMessage
                    id="dextinity.dam.changeDependents.confirm.review.content"
                    defaultMessage="The new file can have a different subject or aspect ratio. After the change, all {count} dependents are marked as “Needs review” until someone checks them."
                    values={{ count }}
                />
            </Alert>
            <DataGrid
                autoHeight
                rows={selectedDependents}
                columns={[
                    columns.name,
                    columns.type,
                    {
                        ...columns.crop,
                        headerName: undefined,
                        renderHeader: () => (
                            <FormattedMessage id="dextinity.dam.changeDependents.confirm.cropAfterChange" defaultMessage="Crop after change" />
                        ),
                        width: 220,
                        renderCell: ({ row }) => <CropModeChip cropMode={getSimulatedCropMode(row)} showResetToSmartCrop />,
                    },
                ]}
                disableColumnMenu
                disableRowSelectionOnClick
                hideFooter
            />
            <UnderstoodCheckbox
                control={<Checkbox checked={isUnderstood} onChange={(event) => onIsUnderstoodChange(event.target.checked)} />}
                label={
                    <FormattedMessage
                        id="dextinity.dam.changeDependents.confirm.understood"
                        defaultMessage="I understand that crops are reset and that the {count} changed dependents must be reviewed."
                        values={{ count }}
                    />
                }
            />
        </Stack>
    );
};

interface FilePreviewCardProps {
    file: GQLChangeDependentsFileFragment;
    caption: ReactNode;
}

const FilePreviewCard = ({ file, caption }: FilePreviewCardProps) => (
    <Card variant="outlined">
        {file.image?.previewUrl && <PreviewImage image={file.image.previewUrl} title={file.name} />}
        <CardContent>
            <Typography variant="subtitle2">{file.name}</Typography>
            <Typography variant="body2" color="text.secondary">
                {caption}
            </Typography>
        </CardContent>
    </Card>
);

const SwapPreview = styled("div")`
    display: grid;
    grid-template-columns: 1fr;
    gap: ${({ theme }) => theme.spacing(3)};
    align-items: center;
    justify-items: center;

    ${({ theme }) => theme.breakpoints.up("sm")} {
        grid-template-columns: 1fr auto 1fr;
        justify-items: stretch;
    }
`;

const PreviewImage = styled(CardMedia)`
    aspect-ratio: 16 / 9;
`;

const UnderstoodCheckbox = styled(FormControlLabel)`
    padding: ${({ theme }) => theme.spacing(2)};
    margin: 0;
    border: 1px solid ${({ theme }) => theme.palette.divider};
    border-radius: ${({ theme }) => theme.shape.borderRadius}px;
`;
