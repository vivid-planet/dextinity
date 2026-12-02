import { useApolloClient } from "@apollo/client";
import { Alert, Button, Dialog } from "@dextinity/admin";
import { Check, OpenNewTab } from "@dextinity/admin-icons";
import { DialogActions, DialogContent, Grid, Stack, Typography } from "@mui/material";
import { styled } from "@mui/material/styles";
import { FormattedMessage } from "react-intl";

import { useContentScope } from "../../../contentScope/Provider";
import { useDependenciesConfig } from "../../../dependencies/dependenciesConfig";
import { resolveDependencyScope } from "../../../dependencies/resolveDependencyScope";
import type { ChangedDependent, DependentsChange } from "./changeDependentsPrototypeStore";
import { CropModeChip } from "./CropModeChip";

interface ReviewDependentDialogProps {
    change: DependentsChange;
    dependent: ChangedDependent;
    onClose: () => void;
    onMarkAsReviewed: () => void;
}

export const ReviewDependentDialog = ({ change, dependent, onClose, onMarkAsReviewed }: ReviewDependentDialogProps) => {
    const { entityDependencyMap } = useDependenciesConfig();
    const apolloClient = useApolloClient();
    const contentScope = useContentScope();
    const dependencyObject = entityDependencyMap[dependent.rootGraphqlObjectType];

    const openEditor = async () => {
        if (!dependencyObject) {
            return;
        }
        const path = await dependencyObject.resolvePath({
            rootColumnName: dependent.rootColumnName,
            jsonPath: dependent.jsonPath,
            apolloClient,
            id: dependent.rootId,
        });
        const scopeToOpen =
            dependent.scope &&
            resolveDependencyScope({ scope: dependent.scope, activeScope: contentScope.scope, availableScopes: contentScope.values });
        const scopeUrl = scopeToOpen ? contentScope.createUrl(scopeToOpen) : contentScope.match.url;
        window.open(scopeUrl + path, "_blank");
    };

    return (
        <Dialog
            open
            onClose={onClose}
            fullWidth
            maxWidth="md"
            title={
                <FormattedMessage
                    id="dextinity.dam.changeDependents.review.title"
                    defaultMessage="Review: {name}"
                    values={{ name: dependent.name }}
                />
            }
        >
            <DialogContent>
                <Stack spacing={4}>
                    <Typography variant="body2" color="text.secondary">
                        {dependencyObject?.displayName ?? dependent.rootGraphqlObjectType}
                        {dependent.secondaryInformation && ` · ${dependent.secondaryInformation}`}
                    </Typography>
                    <Grid container spacing={4}>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <Stack spacing={1}>
                                <CropFrame>
                                    {change.fromFile.previewUrl && (
                                        <CroppedImage
                                            src={change.fromFile.previewUrl}
                                            alt=""
                                            isCustomCrop={dependent.cropModeBeforeChange === "custom"}
                                        />
                                    )}
                                </CropFrame>
                                <Typography variant="subtitle2">
                                    <FormattedMessage id="dextinity.dam.changeDependents.review.before" defaultMessage="Before" />
                                </Typography>
                                <Typography variant="body2" color="text.secondary">
                                    {change.fromFile.name}
                                </Typography>
                                <div>
                                    <CropModeChip cropMode={dependent.cropModeBeforeChange} />
                                </div>
                            </Stack>
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <Stack spacing={1}>
                                <CropFrame>{change.toFile.previewUrl && <CroppedImage src={change.toFile.previewUrl} alt="" />}</CropFrame>
                                <Typography variant="subtitle2">
                                    <FormattedMessage id="dextinity.dam.changeDependents.review.now" defaultMessage="Now" />
                                </Typography>
                                <Typography variant="body2" color="text.secondary">
                                    {change.toFile.name}
                                </Typography>
                                <div>
                                    <CropModeChip cropMode="smart" />
                                </div>
                            </Stack>
                        </Grid>
                    </Grid>
                    {dependent.cropModeBeforeChange === "custom" && (
                        <Alert severity="warning">
                            <FormattedMessage
                                id="dextinity.dam.changeDependents.review.customCropReset"
                                defaultMessage="The custom crop was reset. Adjust it in the editor if the smart crop doesn't fit."
                            />
                        </Alert>
                    )}
                </Stack>
            </DialogContent>
            <DialogActions>
                <Button variant="outlined" startIcon={<OpenNewTab />} onClick={openEditor} disabled={!dependencyObject}>
                    <FormattedMessage id="dextinity.dam.changeDependents.review.adjustCrop" defaultMessage="Adjust crop in editor" />
                </Button>
                <Button startIcon={<Check />} onClick={onMarkAsReviewed}>
                    <FormattedMessage id="dextinity.dam.changeDependents.review.markAsReviewed" defaultMessage="Mark as reviewed" />
                </Button>
            </DialogActions>
        </Dialog>
    );
};

const CropFrame = styled("div")`
    aspect-ratio: 16 / 9;
    overflow: hidden;
    border-radius: ${({ theme }) => theme.shape.borderRadius}px;
    background-color: ${({ theme }) => theme.palette.grey[900]};
`;

const CroppedImage = styled("img", { shouldForwardProp: (prop) => prop !== "isCustomCrop" })<{ isCustomCrop?: boolean }>`
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    ${({ isCustomCrop }) => isCustomCrop && "transform: scale(1.4); transform-origin: 25% 35%;"}
`;
