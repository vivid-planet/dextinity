import { hasTipTapRichTextContent, OneOfBlock, type PropsWithData, type SupportedBlocks, withPreview } from "@dextinity/site-nextjs";
import type { DamImageBlockData, MixedContentTableBlockData, TipTapRichTextBlockData } from "@src/blocks.generated";

import { ImageCellBlock } from "./table/ImageCellBlock";
import { PriceCellBlock } from "./table/PriceCellBlock";
import { ResponsiveTable } from "./table/ResponsiveTable";
import type { RenderTableCell, TableColumn } from "./table/tableData";
import { TipTapRichTextBlock } from "./TipTapRichTextBlock";

type CellValue = MixedContentTableBlockData["table"]["rows"][number]["cellValues"][number]["value"];

const getSupportedCellBlocks = (column: TableColumn): SupportedBlocks => ({
    text: (data) => <TipTapRichTextBlock data={data} disableLastBottomSpacing />,
    image: (data) => <ImageCellBlock data={data} columnSize={column.size} />,
    price: (data) => <PriceCellBlock data={data} />,
});

const renderCell: RenderTableCell<CellValue> = (value, { column }) => <OneOfBlock data={value} supportedBlocks={getSupportedCellBlocks(column)} />;

const hasCellContent = ({ block }: CellValue) => {
    if (block?.type === "text") {
        return hasTipTapRichTextContent((block.props as TipTapRichTextBlockData).tipTapContent);
    }

    if (block?.type === "image") {
        return (block.props as DamImageBlockData).block?.props.damFile != null;
    }

    // A price cell without an amount shows a dash
    return block?.type === "price";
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
