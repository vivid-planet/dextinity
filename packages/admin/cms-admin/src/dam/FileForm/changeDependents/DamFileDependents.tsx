import { Alert, Button, type GridColDef, useSnackbarApi } from "@dextinity/admin";
import { ArrowRight, Swap } from "@dextinity/admin-icons";
import { Chip, LinearProgress, Snackbar, Stack, Typography } from "@mui/material";
import { useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { Link as RouterLink } from "react-router-dom";

import { DataGrid } from "../../../dataGrid/DataGrid";
import { DependentsList, type DependentsListProps } from "../../../dependencies/DependentsList";
import { ChangeDependentsDialog } from "./ChangeDependentsDialog";
import type { GQLChangeDependentsFileFragment } from "./ChangeDependentsFile.fragment.generated";
import { type ChangedDependent, changeDependentsPrototypeStore, type DependentsChange, useDependentsChanges } from "./changeDependentsPrototypeStore";
import { ReviewDependentDialog } from "./ReviewDependentDialog";
import { useDependentColumns } from "./useDependentColumns";

interface DamFileDependentsProps {
    file: GQLChangeDependentsFileFragment & { mimetype: string };
    dependentsQuery: DependentsListProps["query"];
}

export const DamFileDependents = ({ file, dependentsQuery }: DamFileDependentsProps) => {
    const changes = useDependentsChanges();
    const snackbarApi = useSnackbarApi();
    const [isChangeDialogOpen, setIsChangeDialogOpen] = useState(false);
    const [dependentToReview, setDependentToReview] = useState<{ change: DependentsChange; dependent: ChangedDependent }>();

    const changesFromThisFile = changes.filter((change) => change.fromFile.id === file.id);
    const changesToThisFile = changes.filter((change) => change.toFile.id === file.id);
    const movedAwayDependentKeys = changesFromThisFile.flatMap((change) => change.dependents.map((dependent) => dependent.key));

    const handleApplied = (change: DependentsChange) => {
        snackbarApi.showSnackbar(
            <Snackbar autoHideDuration={4000}>
                <Alert severity="success">
                    <FormattedMessage
                        id="dextinity.dam.changeDependents.snackbar.applied"
                        defaultMessage="{count, plural, one {# dependent now uses} other {# dependents now use}} {fileName}"
                        values={{ count: change.dependents.length, fileName: change.toFile.name }}
                    />
                </Alert>
            </Snackbar>,
        );
    };

    return (
        <Stack spacing={4}>
            {changesFromThisFile.map((change) => (
                <Alert
                    key={change.id}
                    severity="success"
                    title={
                        <FormattedMessage
                            id="dextinity.dam.changeDependents.applied.title"
                            defaultMessage="{count, plural, one {# dependent now uses} other {# dependents now use}} {fileName}"
                            values={{ count: change.dependents.length, fileName: change.toFile.name }}
                        />
                    }
                    action={
                        <Button variant="textDark" endIcon={<ArrowRight />} component={RouterLink} to={change.toFile.editUrl}>
                            <FormattedMessage
                                id="dextinity.dam.changeDependents.applied.openNewFile"
                                defaultMessage="Open {fileName} to review"
                                values={{ fileName: change.toFile.name }}
                            />
                        </Button>
                    }
                >
                    <FormattedMessage
                        id="dextinity.dam.changeDependents.applied.content"
                        defaultMessage="{fileName} was not deleted and stays in the DAM. Archive or delete it yourself once nothing uses it any more."
                        values={{ fileName: file.name }}
                    />
                </Alert>
            ))}
            {changesToThisFile.map((change) => (
                <ChangedDependentsToReview key={change.id} change={change} onReview={(dependent) => setDependentToReview({ change, dependent })} />
            ))}
            <DependentsList
                query={dependentsQuery}
                variables={{ id: file.id }}
                excludedRowIds={movedAwayDependentKeys}
                toolbarAction={
                    <Button variant="outlined" startIcon={<Swap />} onClick={() => setIsChangeDialogOpen(true)}>
                        <FormattedMessage id="dextinity.dam.changeDependents.button" defaultMessage="Change dependents" />
                    </Button>
                }
            />
            <ChangeDependentsDialog
                open={isChangeDialogOpen}
                onClose={() => setIsChangeDialogOpen(false)}
                onApplied={handleApplied}
                file={file}
                alreadyChangedDependentKeys={movedAwayDependentKeys}
            />
            {dependentToReview && (
                <ReviewDependentDialog
                    change={dependentToReview.change}
                    dependent={dependentToReview.dependent}
                    onClose={() => setDependentToReview(undefined)}
                    onMarkAsReviewed={() => {
                        changeDependentsPrototypeStore.markAsReviewed(dependentToReview.change.id, dependentToReview.dependent.key);
                        setDependentToReview(undefined);
                    }}
                />
            )}
        </Stack>
    );
};

interface ChangedDependentsToReviewProps {
    change: DependentsChange;
    onReview: (dependent: ChangedDependent) => void;
}

const ChangedDependentsToReview = ({ change, onReview }: ChangedDependentsToReviewProps) => {
    const intl = useIntl();
    const columns = useDependentColumns();
    const total = change.dependents.length;
    const reviewed = change.dependents.filter((dependent) => dependent.isReviewed).length;
    const pending = total - reviewed;

    const statusColumn: GridColDef<ChangedDependent & { id: string }> = {
        field: "status",
        headerName: intl.formatMessage({ id: "dextinity.dam.changeDependents.status", defaultMessage: "Status" }),
        width: 130,
        sortable: false,
        renderCell: ({ row }) =>
            row.isReviewed ? (
                <Chip color="success" label={<FormattedMessage id="dextinity.dam.changeDependents.status.reviewed" defaultMessage="Reviewed" />} />
            ) : (
                <Chip
                    color="warning"
                    clickable
                    onClick={() => onReview(row)}
                    label={<FormattedMessage id="dextinity.dam.changeDependents.status.needsReview" defaultMessage="Needs review" />}
                />
            ),
    };

    return (
        <Stack spacing={2}>
            <Alert
                severity={pending > 0 ? "warning" : "success"}
                title={
                    pending > 0 ? (
                        <FormattedMessage
                            id="dextinity.dam.changeDependents.review.pendingTitle"
                            defaultMessage="{pending} of {total} changed dependents need a review"
                            values={{ pending, total }}
                        />
                    ) : (
                        <FormattedMessage
                            id="dextinity.dam.changeDependents.review.doneTitle"
                            defaultMessage="All {total} changed dependents reviewed"
                            values={{ total }}
                        />
                    )
                }
            >
                <Stack spacing={2}>
                    <Typography variant="body2">
                        {pending > 0 ? (
                            <FormattedMessage
                                id="dextinity.dam.changeDependents.review.pendingContent"
                                defaultMessage="These dependents were moved from {fileName}. Their crop was reset to Smart crop. Check each one and adjust the crop where needed."
                                values={{ fileName: <RouterLink to={change.fromFile.editUrl}>{change.fromFile.name}</RouterLink> }}
                            />
                        ) : (
                            <FormattedMessage
                                id="dextinity.dam.changeDependents.review.doneContent"
                                defaultMessage="Nothing left to check for this change."
                            />
                        )}
                    </Typography>
                    <LinearProgress variant="determinate" color={pending > 0 ? "warning" : "success"} value={(reviewed / total) * 100} />
                </Stack>
            </Alert>
            <DataGrid
                autoHeight
                rows={change.dependents.map((dependent) => ({ ...dependent, id: dependent.key }))}
                columns={[columns.name, columns.type, statusColumn]}
                disableColumnMenu
                disableRowSelectionOnClick
                hideFooter
            />
        </Stack>
    );
};
