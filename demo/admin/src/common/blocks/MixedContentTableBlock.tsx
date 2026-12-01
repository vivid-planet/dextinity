import { createTableBlock } from "@dextinity/cms-admin";
import { FormattedMessage } from "react-intl";

import { createResponsiveTableBlock } from "./table/createResponsiveTableBlock";
import { MixedContentTableCellBlock } from "./table/MixedContentTableCellBlock";

const MixedContentTableContentBlock = createTableBlock({ cellBlock: MixedContentTableCellBlock, name: "MixedContentTableContent" });

export const MixedContentTableBlock = createResponsiveTableBlock({
    name: "MixedContentTable",
    displayName: <FormattedMessage id="mixedContentTableBlock.displayName" defaultMessage="Table (Mixed Content)" />,
    tableContentBlock: MixedContentTableContentBlock,
});
