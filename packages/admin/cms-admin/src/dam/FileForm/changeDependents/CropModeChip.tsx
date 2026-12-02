import { Chip } from "@mui/material";
import { FormattedMessage } from "react-intl";

import type { CropMode } from "./changeDependentsPrototypeStore";

interface CropModeChipProps {
    cropMode: CropMode;
    showResetToSmartCrop?: boolean;
}

export const CropModeChip = ({ cropMode, showResetToSmartCrop }: CropModeChipProps) => {
    if (cropMode === "smart") {
        return <Chip label={<FormattedMessage id="dextinity.dam.changeDependents.cropMode.smart" defaultMessage="Smart crop" />} />;
    }

    return (
        <Chip
            color="warning"
            label={
                showResetToSmartCrop ? (
                    <FormattedMessage id="dextinity.dam.changeDependents.cropMode.customToSmart" defaultMessage="Custom crop → Smart crop" />
                ) : (
                    <FormattedMessage id="dextinity.dam.changeDependents.cropMode.custom" defaultMessage="Custom crop" />
                )
            }
        />
    );
};
