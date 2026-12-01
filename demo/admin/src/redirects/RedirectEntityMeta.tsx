import { Link } from "@dextinity/admin-icons";
import { createEntityMetaMethods, type EntityMeta } from "@dextinity/cms-admin";
import { FormattedMessage } from "react-intl";

import { RedirectsLinkBlock } from "./RedirectsPage";

export const RedirectEntityMeta: EntityMeta = {
    displayName: <FormattedMessage id="redirect.displayName" defaultMessage="Redirect" />,
    icon: Link,
    ...createEntityMetaMethods({
        rootQueryName: "redirect",
        rootBlocks: {
            target: {
                block: RedirectsLinkBlock,
            },
        },
        basePath: ({ id }) => `/system/redirects/${id}/edit`,
    }),
};
