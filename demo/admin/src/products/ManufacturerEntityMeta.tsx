import { createEntityMetaMethods, type EntityMeta } from "@dextinity/cms-admin";
import { FormattedMessage } from "react-intl";

export const ManufacturerEntityMeta: EntityMeta = {
    displayName: <FormattedMessage id="manufacturer.displayName" defaultMessage="Manufacturer" />,
    ...createEntityMetaMethods({
        rootQueryName: "manufacturer",
        rootBlocks: {},
        basePath: ({ id }) => `/manufacturers/${id}/edit`,
    }),
};
