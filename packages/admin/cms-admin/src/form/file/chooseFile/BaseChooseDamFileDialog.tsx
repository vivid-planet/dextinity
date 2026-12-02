import { Dialog } from "@dextinity/admin";
import type { ReactNode, SyntheticEvent } from "react";

import type { GQLDamFileTableFragment } from "../../../dam/DataGrid/FolderDataGrid";
import type { RenderDamLabelOptions } from "../../../dam/DataGrid/label/DamItemLabelColumn";
import { ChooseDamFileContent } from "./ChooseDamFileContent";

interface BaseChooseDamFileDialogProps {
    open: boolean;
    onClose: (event: SyntheticEvent, reason: "backdropClick" | "escapeKeyDown") => void;
    title: ReactNode;
    stateKey: string;
    allowedMimetypes?: string[];
    renderFileLabel: (file: GQLDamFileTableFragment, options: RenderDamLabelOptions) => ReactNode;
    hideMultiselect: boolean;
    disableFolderSelection?: boolean;
    keepNonExistentRowsSelected?: boolean;
    initialFileIds?: string[];
    onFileIdsChange?: (ids: string[]) => void;
    actions?: ReactNode;
}

export const BaseChooseDamFileDialog = ({
    open,
    onClose,
    title,
    stateKey,
    allowedMimetypes,
    renderFileLabel,
    hideMultiselect,
    disableFolderSelection,
    keepNonExistentRowsSelected,
    initialFileIds,
    onFileIdsChange,
    actions,
}: BaseChooseDamFileDialogProps) => {
    return (
        <Dialog
            open={open}
            onClose={onClose}
            fullWidth
            maxWidth="xl"
            title={title}
            slotProps={{
                root: {
                    PaperProps: {
                        sx: { height: "100%" }, // The fixed height prevents the height of the dialog from changing when navigating between folders which may have different heights depending on the number of items in the folder
                    },
                },
            }}
        >
            <ChooseDamFileContent
                stateKey={stateKey}
                allowedMimetypes={allowedMimetypes}
                renderFileLabel={renderFileLabel}
                hideMultiselect={hideMultiselect}
                disableFolderSelection={disableFolderSelection}
                keepNonExistentRowsSelected={keepNonExistentRowsSelected}
                initialFileIds={initialFileIds}
                onFileIdsChange={onFileIdsChange}
            />
            {actions}
        </Dialog>
    );
};
