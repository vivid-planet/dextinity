import { hasTipTapRichTextContent, OneOfBlock, type PropsWithData, type SupportedBlocks, withPreview } from "@dextinity/site-nextjs";
import type { MixedContentTableBlockData } from "@src/blocks.generated";

import { ImageCellBlock } from "./table/ImageCellBlock";
import { PriceCellBlock } from "./table/PriceCellBlock";
import { ResponsiveTable } from "./table/ResponsiveTable";
import type { RenderTableCell } from "./table/tableData";
import { TipTapRichTextBlock } from "./TipTapRichTextBlock";

type CellValue = MixedContentTableBlockData["table"]["rows"][number]["cellValues"][number]["value"];

const supportedCellBlocks: SupportedBlocks = {
    text: (data) => <TipTapRichTextBlock data={data} disableLastBottomSpacing />,
    image: (data) => <ImageCellBlock data={data} />,
    price: (data) => <PriceCellBlock data={data} />,
};

const renderCell: RenderTableCell<CellValue> = (value) => <OneOfBlock data={value} supportedBlocks={supportedCellBlocks} />;

const hasCellContent = ({ block }: CellValue) => {
    if (!block) {
        return false;
    }

    if ("tipTapContent" in block.props) {
        return hasTipTapRichTextContent(block.props.tipTapContent);
    }

    if ("attachedBlocks" in block.props) {
        return block.props.block?.props.damFile != null;
    }

    // A price cell without an amount shows a dash
    return true;
};

export const MixedContentTableBlock = withPreview(
    ({ data: { table, responsiveBehavior } }: PropsWithData<MixedContentTableBlockData>) => (
        <ResponsiveTable
            columns={table.columns}
            rows={table.rows}
            responsiveBehavior={responsiveBehavior}
            renderCell={renderCell}
            hasCellContent={hasCellContent}
        />
    ),
    { label: "Mixed Content Table" },
);
