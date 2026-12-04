import { createTableBlock } from "@dextinity/cms-api";

import { createResponsiveTableBlock } from "./table/create-responsive-table-block";
import { MixedContentTableCellBlock } from "./table/mixed-content-table-cell.block";

const MixedContentTableContentBlock = createTableBlock({ cellBlock: MixedContentTableCellBlock }, "MixedContentTableContent");

export const MixedContentTableBlock = createResponsiveTableBlock({
    tableContentBlock: MixedContentTableContentBlock,
    name: "MixedContentTable",
});
