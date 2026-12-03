import { useQuery } from "@apollo/client";
import { Button, CancelButton, Dialog, FillSpace } from "@dextinity/admin";
import { ArrowLeft, ArrowRight, Swap } from "@dextinity/admin-icons";
import { DialogActions, DialogContent, MobileStepper, Step, StepLabel, Stepper, Typography } from "@mui/material";
import { styled } from "@mui/material/styles";
import type { GridRowSelectionModel } from "@mui/x-data-grid";
import { useMemo, useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";

import { ChooseDamFileDialog } from "../../../form/file/chooseFile/ChooseDamFileDialog";
import { getDamFileCategory } from "../../config/damFileCategory";
import { useDamAcceptedMimeTypes } from "../../config/useDamAcceptedMimeTypes";
import { changeDependentsAllDependentsQuery, changeDependentsFileQuery } from "./ChangeDependentsDialog.gql";
import type {
    GQLChangeDependentsAllDependentsQuery,
    GQLChangeDependentsAllDependentsQueryVariables,
    GQLChangeDependentsFileQuery,
    GQLChangeDependentsFileQueryVariables,
} from "./ChangeDependentsDialog.gql.generated";
import type { GQLChangeDependentsFileFragment } from "./ChangeDependentsFile.fragment.generated";
import { changeDependentsPrototypeStore, type DependentsChange, getDependentKey, useStepIndicatorVariant } from "./changeDependentsPrototypeStore";
import { ChooseReplacementFileStep } from "./ChooseReplacementFileStep";
import { ConfirmChangeStep } from "./ConfirmChangeStep";
import { SelectDependentsStep } from "./SelectDependentsStep";
import { useDamFileEditUrl } from "./useDamFileEditUrl";
import type { DependentRow } from "./useDependentColumns";

type ChangeDependentsStep = "selectDependents" | "chooseFile" | "confirm";

const steps: ChangeDependentsStep[] = ["selectDependents", "chooseFile", "confirm"];

interface ChangeDependentsDialogProps {
    open: boolean;
    onClose: () => void;
    onApplied: (change: DependentsChange) => void;
    file: GQLChangeDependentsFileFragment & { mimetype: string };
    alreadyChangedDependentKeys: string[];
}

export const ChangeDependentsDialog = ({ open, onClose, onApplied, file, alreadyChangedDependentKeys }: ChangeDependentsDialogProps) => {
    const intl = useIntl();
    const variant = useStepIndicatorVariant();
    const [step, setStep] = useState<ChangeDependentsStep>("selectDependents");
    const stepLabels: Record<ChangeDependentsStep, string> = {
        selectDependents: intl.formatMessage({ id: "dextinity.dam.changeDependents.step.selectDependents", defaultMessage: "Select dependents" }),
        chooseFile: intl.formatMessage({ id: "dextinity.dam.changeDependents.step.chooseFile", defaultMessage: "Choose new file" }),
        confirm: intl.formatMessage({ id: "dextinity.dam.changeDependents.step.confirm", defaultMessage: "Confirm change" }),
    };
    const [selectionModel, setSelectionModel] = useState<GridRowSelectionModel>({ type: "include", ids: new Set() });
    const [chosenFileId, setChosenFileId] = useState<string>();
    const [isUnderstood, setIsUnderstood] = useState(false);
    const getDamFileEditUrl = useDamFileEditUrl();
    const { filteredAcceptedMimeTypes } = useDamAcceptedMimeTypes();
    const allowedMimetypes = filteredAcceptedMimeTypes[getDamFileCategory(file.mimetype) ?? "pixelImage"];

    const { data, loading } = useQuery<GQLChangeDependentsAllDependentsQuery, GQLChangeDependentsAllDependentsQueryVariables>(
        changeDependentsAllDependentsQuery,
        { variables: { id: file.id }, skip: !open, fetchPolicy: "cache-and-network" },
    );

    const { data: chosenFileData } = useQuery<GQLChangeDependentsFileQuery, GQLChangeDependentsFileQueryVariables>(changeDependentsFileQuery, {
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
        variables: { id: chosenFileId! },
        skip: chosenFileId === undefined,
    });
    const chosenFile = chosenFileData?.damFile;

    const rows: DependentRow[] = useMemo(
        () =>
            (data?.damFile.dependents.nodes ?? [])
                .map((dependent) => ({ ...dependent, id: getDependentKey(dependent) }))
                .filter((dependent) => !alreadyChangedDependentKeys.includes(dependent.id)),
        [data, alreadyChangedDependentKeys],
    );
    const selectedDependents = rows.filter((row) => selectionModel.ids.has(row.id));
    const stepIndex = steps.indexOf(step);

    const handleClose = () => {
        setStep("selectDependents");
        setSelectionModel({ type: "include", ids: new Set() });
        setChosenFileId(undefined);
        setIsUnderstood(false);
        onClose();
    };

    const handleApply = () => {
        if (!chosenFile) {
            return;
        }
        const change = changeDependentsPrototypeStore.applyChange({
            fromFile: { id: file.id, name: file.name, previewUrl: file.image?.previewUrl ?? undefined, editUrl: getDamFileEditUrl(file) },
            toFile: {
                id: chosenFile.id,
                name: chosenFile.name,
                previewUrl: chosenFile.image?.previewUrl ?? undefined,
                editUrl: getDamFileEditUrl(chosenFile),
            },
            dependents: selectedDependents.map(({ id: _id, ...dependent }) => dependent),
        });
        onApplied(change);
        handleClose();
    };

    const isNextDisabled =
        (step === "selectDependents" && selectedDependents.length === 0) ||
        (step === "chooseFile" && (chosenFile === undefined || chosenFile.id === file.id));

    const stepLabel = stepLabels[step];
    const isSeparateDialogs = variant === "separateDialogs";

    const title =
        variant === "stepper" || variant === "dots" ? (
            <FormattedMessage
                id="dextinity.dam.changeDependents.dialog.title"
                defaultMessage="Change dependents of {fileName}"
                values={{ fileName: file.name }}
            />
        ) : variant === "title" ? (
            <FormattedMessage
                id="dextinity.dam.changeDependents.dialog.titleWithStep"
                defaultMessage="Change dependents of {fileName} · Step {step} of {total}: {stepLabel}"
                values={{ fileName: file.name, step: stepIndex + 1, total: steps.length, stepLabel }}
            />
        ) : (
            stepLabel
        );

    return (
        <>
            <Dialog
                open={open && !(isSeparateDialogs && step === "chooseFile")}
                onClose={handleClose}
                fullWidth
                maxWidth={isSeparateDialogs ? "lg" : "xl"}
                slotProps={
                    isSeparateDialogs
                        ? undefined
                        : {
                              root: {
                                  PaperProps: {
                                      sx: { height: "100%" }, // Same fixed height as the DAM chooser dialog, so the DAM table can fill the step
                                  },
                              },
                          }
                }
                title={title}
            >
                {variant === "stepper" && (
                    <StepperWrapper>
                        <Stepper activeStep={stepIndex}>
                            {steps.map((stepKey) => (
                                <Step key={stepKey}>
                                    <StepLabel>{stepLabels[stepKey]}</StepLabel>
                                </Step>
                            ))}
                        </Stepper>
                    </StepperWrapper>
                )}
                <StepContent>
                    {step === "selectDependents" && (
                        <SelectDependentsStep
                            fileName={file.name}
                            rows={rows}
                            loading={loading}
                            selectionModel={selectionModel}
                            onSelectionModelChange={setSelectionModel}
                        />
                    )}
                    {step === "chooseFile" && (
                        <ChooseReplacementFileStep
                            currentFileId={file.id}
                            allowedMimetypes={allowedMimetypes}
                            chosenFileId={chosenFileId}
                            chosenFileName={chosenFile?.name}
                            onChooseFile={setChosenFileId}
                        />
                    )}
                    {step === "confirm" && chosenFile && (
                        <ConfirmChangeStep
                            currentFile={file}
                            newFile={chosenFile}
                            selectedDependents={selectedDependents}
                            isUnderstood={isUnderstood}
                            onIsUnderstoodChange={setIsUnderstood}
                        />
                    )}
                </StepContent>
                <DialogActions>
                    {step === "selectDependents" ? (
                        <CancelButton onClick={handleClose} />
                    ) : (
                        <Button variant="textDark" startIcon={<ArrowLeft />} onClick={() => setStep(steps[stepIndex - 1])}>
                            <FormattedMessage id="dextinity.dam.changeDependents.back" defaultMessage="Back" />
                        </Button>
                    )}
                    {variant === "footer" && (
                        <Typography variant="body2" color="text.secondary">
                            <FormattedMessage
                                id="dextinity.dam.changeDependents.stepCounter"
                                defaultMessage="Step {step} of {total}"
                                values={{ step: stepIndex + 1, total: steps.length }}
                            />
                        </Typography>
                    )}
                    <FillSpace />
                    {variant === "dots" && (
                        <>
                            <StepDots
                                variant="dots"
                                steps={steps.length}
                                activeStep={stepIndex}
                                position="static"
                                backButton={null}
                                nextButton={null}
                            />
                            <FillSpace />
                        </>
                    )}
                    {step === "selectDependents" && (
                        <Typography variant="body2" color="text.secondary">
                            <FormattedMessage
                                id="dextinity.dam.changeDependents.selectedCount"
                                defaultMessage="{selected} of {total} selected"
                                values={{ selected: selectedDependents.length, total: rows.length }}
                            />
                        </Typography>
                    )}
                    {step === "confirm" ? (
                        <Button startIcon={<Swap />} disabled={!isUnderstood} onClick={handleApply}>
                            <FormattedMessage
                                id="dextinity.dam.changeDependents.apply"
                                defaultMessage="Change {count, plural, one {# dependent} other {# dependents}}"
                                values={{ count: selectedDependents.length }}
                            />
                        </Button>
                    ) : (
                        <Button endIcon={<ArrowRight />} disabled={isNextDisabled} onClick={() => setStep(steps[stepIndex + 1])}>
                            <FormattedMessage id="dextinity.dam.changeDependents.next" defaultMessage="Next" />
                        </Button>
                    )}
                </DialogActions>
            </Dialog>
            {isSeparateDialogs && (
                <ChooseDamFileDialog
                    open={open && step === "chooseFile"}
                    allowedMimetypes={allowedMimetypes}
                    onClose={() => setStep("selectDependents")}
                    onChooseFile={(fileId) => {
                        if (fileId === file.id) {
                            return;
                        }
                        setChosenFileId(fileId);
                        setStep("confirm");
                    }}
                />
            )}
        </>
    );
};

const StepperWrapper = styled("div")`
    padding: ${({ theme }) => theme.spacing(3, 4)};
    border-bottom: 1px solid ${({ theme }) => theme.palette.divider};
    background-color: ${({ theme }) => theme.palette.grey[50]};
`;

const StepContent = styled(DialogContent)`
    display: flex;
    flex-direction: column;
`;

const StepDots = styled(MobileStepper)`
    background-color: transparent;
    padding: 0;
`;
