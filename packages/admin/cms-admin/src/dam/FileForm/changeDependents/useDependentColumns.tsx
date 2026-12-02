import { GridCellContent, type GridColDef, messages } from "@dextinity/admin";
import { Chip } from "@mui/material";
import { useMemo } from "react";
import { FormattedMessage, useIntl } from "react-intl";

import { useDependenciesConfig } from "../../../dependencies/dependenciesConfig";
import { type DependentToChange, getSimulatedCropMode } from "./changeDependentsPrototypeStore";
import { CropModeChip } from "./CropModeChip";

export type DependentRow = DependentToChange & { id: string };

export function useDependentColumns() {
    const intl = useIntl();
    const { entityDependencyMap } = useDependenciesConfig();

    return useMemo(
        () => ({
            name: {
                field: "name",
                headerName: intl.formatMessage({ id: "dextinity.dependencies.dataGrid.nameAndInfo", defaultMessage: "Name/Info" }),
                flex: 1,
                minWidth: 150,
                sortable: false,
                renderCell: ({ row }) => (
                    <GridCellContent primaryText={row.name ?? <FormattedMessage {...messages.unknown} />} secondaryText={row.secondaryInformation} />
                ),
            } satisfies GridColDef<DependentRow>,
            type: {
                field: "rootGraphqlObjectType",
                headerName: intl.formatMessage({ id: "dextinity.dependencies.dataGrid.type", defaultMessage: "Type" }),
                width: 110,
                sortable: false,
                renderCell: ({ row }) => <Chip label={entityDependencyMap[row.rootGraphqlObjectType]?.displayName ?? row.rootGraphqlObjectType} />,
            } satisfies GridColDef<DependentRow>,
            crop: {
                field: "crop",
                headerName: intl.formatMessage({ id: "dextinity.dam.changeDependents.crop", defaultMessage: "Crop" }),
                width: 160,
                sortable: false,
                renderCell: ({ row }) => <CropModeChip cropMode={getSimulatedCropMode(row)} />,
            } satisfies GridColDef<DependentRow>,
        }),
        [intl, entityDependencyMap],
    );
}
