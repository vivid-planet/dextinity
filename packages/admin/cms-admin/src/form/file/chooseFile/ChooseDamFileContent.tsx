import { StackLink, SubRoute } from "@dextinity/admin";
import { styled } from "@mui/material/styles";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router";

import { useDamConfig } from "../../../dam/config/damConfig";
import { DamScopeProvider } from "../../../dam/config/DamScopeProvider";
import { useDamScope } from "../../../dam/config/useDamScope";
import { DamTable } from "../../../dam/DamTable";
import type { GQLDamFileTableFragment } from "../../../dam/DataGrid/FolderDataGrid";
import DamItemLabel from "../../../dam/DataGrid/label/DamItemLabel";
import type { RenderDamLabelOptions } from "../../../dam/DataGrid/label/DamItemLabelColumn";
import { isFile } from "../../../dam/helpers/isFile";
import { RedirectToPersistedDamLocation } from "./RedirectToPersistedDamLocation";

export interface ChooseDamFileContentProps {
    stateKey: string;
    allowedMimetypes?: string[];
    renderFileLabel: (file: GQLDamFileTableFragment, options: RenderDamLabelOptions) => ReactNode;
    hideMultiselect: boolean;
    disableFolderSelection?: boolean;
    disabledFileIds?: string[];
    keepNonExistentRowsSelected?: boolean;
    initialFileIds?: string[];
    onFileIdsChange?: (ids: string[]) => void;
}

export const ChooseDamFileContent = ({
    stateKey,
    allowedMimetypes,
    renderFileLabel,
    hideMultiselect,
    disableFolderSelection,
    disabledFileIds,
    keepNonExistentRowsSelected,
    initialFileIds,
    onFileIdsChange,
}: ChooseDamFileContentProps) => {
    const { enableLicenseFeature, additionalToolbarItems } = useDamConfig();
    const scope = useDamScope();

    const scopedStateKey = Object.keys(scope).length > 0 ? `${Object.values(scope).join("-")}-${stateKey}` : stateKey;

    return (
        <DamScopeProvider>
            <MemoryRouter>
                <SubRoute path="">
                    <RedirectToPersistedDamLocation stateKey={scopedStateKey} />
                    <DamTable
                        renderDamLabel={(row, options) => {
                            if (isFile(row)) {
                                return renderFileLabel(row, { ...options, showLicenseWarnings: enableLicenseFeature });
                            }
                            return (
                                <FolderStackLink
                                    pageName="folder"
                                    payload={row.id}
                                    onClick={() => {
                                        options.filterApi.formApi.change("searchText", undefined);
                                    }}
                                >
                                    <DamItemLabel asset={row} matches={options.matches} showPath={options.showPath} />
                                </FolderStackLink>
                            );
                        }}
                        allowedMimetypes={allowedMimetypes}
                        hideContextMenu={true}
                        hideMultiselect={hideMultiselect}
                        hideArchiveFilter={true}
                        toolbarOptions={{ hideSelectiveActions: true, hideSettingsAction: true }}
                        disableFolderSelection={disableFolderSelection}
                        disabledFileIds={disabledFileIds}
                        keepNonExistentRowsSelected={keepNonExistentRowsSelected}
                        initialSelection={initialFileIds ? new Map(initialFileIds.map((id) => [id, "file"])) : undefined}
                        onSelectionChange={onFileIdsChange ? (map) => onFileIdsChange(Array.from(map.keys())) : undefined}
                        additionalToolbarItems={additionalToolbarItems}
                    />
                </SubRoute>
            </MemoryRouter>
        </DamScopeProvider>
    );
};

const FolderStackLink = styled(StackLink)`
    width: 100%;
    height: 100%;
    text-decoration: none;
    color: ${({ theme }) => theme.palette.grey[900]};
`;
