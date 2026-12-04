import { BlockData, BlockField, BlockInput, blockInputToData, createBlock } from "@dextinity/cms-api";
import { IsNumber, IsOptional } from "class-validator";

class PriceCellBlockData extends BlockData {
    @BlockField({ type: "number", nullable: true })
    amount?: number;
}

class PriceCellBlockInput extends BlockInput {
    @IsOptional()
    @IsNumber()
    @BlockField({ type: "number", nullable: true })
    amount?: number;

    transformToBlockData(): PriceCellBlockData {
        return blockInputToData(PriceCellBlockData, this);
    }
}

export const PriceCellBlock = createBlock(PriceCellBlockData, PriceCellBlockInput, "PriceCell");
