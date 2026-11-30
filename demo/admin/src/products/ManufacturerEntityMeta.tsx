import { createEntityMethods, type EntityMeta } from "@dextinity/cms-admin";
import { FormattedMessage } from "react-intl";

export const ManufacturerEntityMeta: EntityMeta = {
    displayName: <FormattedMessage id="manufacturer.displayName" defaultMessage="Manufacturer" />,
    ...createEntityMethods({
        rootQueryName: "manufacturer",
        rootBlocks: {},
        basePath: ({ id }) => `/manufacturers/${id}/edit`,
    }),
};
