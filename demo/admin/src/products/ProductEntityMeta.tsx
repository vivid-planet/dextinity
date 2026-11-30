import { createEntityMethods, DamImageBlock, type EntityMeta } from "@dextinity/cms-admin";
import { FormattedMessage } from "react-intl";

export const ProductEntityMeta: EntityMeta = {
    displayName: <FormattedMessage id="product.displayName" defaultMessage="Product" />,
    ...createEntityMethods({
        rootQueryName: "product",
        rootBlocks: { image: DamImageBlock },
        basePath: ({ id }) => `/products/${id}/edit`,
    }),
};
