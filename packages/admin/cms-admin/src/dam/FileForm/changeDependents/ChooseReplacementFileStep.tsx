import { Alert } from "@dextinity/admin";
import { Stack, Typography } from "@mui/material";
import { styled } from "@mui/material/styles";
import { useState } from "react";
import { FormattedMessage } from "react-intl";

import { ChooseDamFileContent } from "../../../form/file/chooseFile/ChooseDamFileContent";
import DamItemLabel from "../../DataGrid/label/DamItemLabel";

interface ChooseReplacementFileStepProps {
    currentFileId: string;
    allowedMimetypes: string[];
    chosenFileId?: string;
    chosenFileName?: string;
    onChooseFile: (fileId?: string) => void;
}

export const ChooseReplacementFileStep = ({
    currentFileId,
    allowedMimetypes,
    chosenFileId,
    chosenFileName,
    onChooseFile,
}: ChooseReplacementFileStepProps) => {
    const [selectionKey, setSelectionKey] = useState(0);

    return (
        <FillingStack spacing={2}>
            <Typography>
                {chosenFileName ? (
                    <FormattedMessage
                        id="dextinity.dam.changeDependents.chooseFile.selected"
                        defaultMessage="Selected: {fileName}"
                        values={{ fileName: <strong>{chosenFileName}</strong> }}
                    />
                ) : (
                    <FormattedMessage
                        id="dextinity.dam.changeDependents.chooseFile.description"
                        defaultMessage="Choose the file from the DAM that the selected dependents should use."
                    />
                )}
            </Typography>
            {chosenFileId === currentFileId && (
                <Alert severity="error">
                    <FormattedMessage
                        id="dextinity.dam.changeDependents.chooseFile.currentFileChosen"
                        defaultMessage="This is the file the dependents already use. Choose a different file."
                    />
                </Alert>
            )}
            <DamBrowser>
                <ChooseDamFileContent
                    key={selectionKey}
                    stateKey="change-dependents-dam-location"
                    allowedMimetypes={allowedMimetypes}
                    hideMultiselect={false}
                    disableFolderSelection
                    keepNonExistentRowsSelected
                    initialFileIds={chosenFileId ? [chosenFileId] : []}
                    onFileIdsChange={(fileIds) => {
                        const newlySelectedFileId = fileIds.find((fileId) => fileId !== chosenFileId);
                        if (newlySelectedFileId) {
                            onChooseFile(newlySelectedFileId);
                            if (fileIds.length > 1) {
                                // The DAM table only supports multi-selection, so remount it to keep a single checked file
                                setSelectionKey((key) => key + 1);
                            }
                        } else if (fileIds.length === 0) {
                            onChooseFile(undefined);
                        }
                    }}
                    renderFileLabel={(file, options) => (
                        <DamItemLabel
                            asset={file}
                            matches={options.matches}
                            showLicenseWarnings={options.showLicenseWarnings}
                            showPath={options.showPath}
                        />
                    )}
                />
            </DamBrowser>
        </FillingStack>
    );
};

const FillingStack = styled(Stack)`
    flex: 1;
    min-height: 0;
`;

const DamBrowser = styled("div")`
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;

    /* The DAM toolbar sticks below the page header, which pushes it over the table inside the dialog content */
    .DextinityAdminToolbar-root {
        position: static;
    }
`;
