import { Alert } from "@dextinity/admin";
import { CheckmarkCircleFilled } from "@dextinity/admin-icons";
import { Stack, Typography } from "@mui/material";
import { styled } from "@mui/material/styles";
import { FormattedMessage } from "react-intl";

import { ChooseDamFileContent } from "../../../form/file/chooseFile/ChooseDamFileContent";
import { ChooseDamFileLabel } from "../../../form/file/chooseFile/ChooseDamFileDialog";

interface ChooseReplacementFileStepProps {
    currentFileId: string;
    allowedMimetypes: string[];
    chosenFileId?: string;
    chosenFileName?: string;
    onChooseFile: (fileId: string) => void;
}

export const ChooseReplacementFileStep = ({
    currentFileId,
    allowedMimetypes,
    chosenFileId,
    chosenFileName,
    onChooseFile,
}: ChooseReplacementFileStepProps) => {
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
                    stateKey="change-dependents-dam-location"
                    allowedMimetypes={allowedMimetypes}
                    hideMultiselect
                    renderFileLabel={(file, options) => (
                        <FileLabelWithSelection>
                            <ChooseDamFileLabel file={file} onChooseFile={onChooseFile} {...options} />
                            {file.id === chosenFileId && <CheckmarkCircleFilled color="primary" />}
                        </FileLabelWithSelection>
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

const FileLabelWithSelection = styled("div")`
    display: flex;
    align-items: center;
    gap: ${({ theme }) => theme.spacing(2)};
    width: 100%;
`;
