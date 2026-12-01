import { ExtractBlockInputFactoryProps } from "@dextinity/cms-api";
import { Injectable } from "@nestjs/common";
import { ResponsiveBehavior } from "@src/common/blocks/table/create-responsive-table-block";
import { MixedContentTableCellBlock } from "@src/common/blocks/table/mixed-content-table-cell.block";
import { faker } from "@src/db/fixtures/faker";
import { DamImageBlockFixtureService } from "@src/db/fixtures/generators/blocks/media/dam-image-block-fixture.service";

type CellInput = ExtractBlockInputFactoryProps<typeof MixedContentTableCellBlock>;

type ColumnSize = "extraSmall" | "small" | "standard" | "large" | "extraLarge";

type Highlight = "plain" | "subtle" | "prominent";

interface TableColumnInput {
    id: string;
    size: ColumnSize;
    highlight: Highlight;
    thickBorders: boolean;
}

interface TableRowInput {
    id: string;
    highlight: Highlight;
    thickBorders: boolean;
    cellValues: Array<{ columnId: string; value: CellInput }>;
}

/** `createTableBlock` returns a plain `Block`, so the input type can't be derived from it and is declared here. */
interface MixedContentTableBlockInput {
    table: {
        columns: TableColumnInput[];
        rows: TableRowInput[];
    };
    responsiveBehavior: ResponsiveBehavior;
}

const columnIds = {
    photo: "photo",
    name: "name",
    jobTitle: "jobTitle",
    hourlyRate: "hourlyRate",
} as const;

@Injectable()
export class MixedContentTableBlockFixtureService {
    constructor(private readonly damImageBlockFixtureService: DamImageBlockFixtureService) {}

    async generateBlockInput(): Promise<MixedContentTableBlockInput> {
        const columns: TableColumnInput[] = [
            { id: columnIds.photo, size: "small", highlight: "plain", thickBorders: false },
            { id: columnIds.name, size: "standard", highlight: "plain", thickBorders: true },
            { id: columnIds.jobTitle, size: "large", highlight: "plain", thickBorders: false },
            { id: columnIds.hourlyRate, size: "small", highlight: "subtle", thickBorders: false },
        ];

        const headerRow: TableRowInput = {
            id: faker.string.uuid(),
            highlight: "prominent",
            thickBorders: true,
            cellValues: [
                { columnId: columnIds.photo, value: createTextCell("Photo") },
                { columnId: columnIds.name, value: createTextCell("Name") },
                { columnId: columnIds.jobTitle, value: createTextCell("Job title") },
                { columnId: columnIds.hourlyRate, value: createTextCell("Hourly rate") },
            ],
        };

        const dataRowCount = faker.number.int({ min: 3, max: 4 });
        const dataRows = await Promise.all(
            Array.from({ length: dataRowCount }, () => this.generateDataRow(faker.number.float({ min: 40, max: 200, fractionDigits: 2 }))),
        );
        const dataRowWithoutHourlyRate = await this.generateDataRow();

        return {
            table: { columns, rows: [headerRow, ...dataRows, dataRowWithoutHourlyRate] },
            responsiveBehavior: faker.helpers.arrayElement(Object.values(ResponsiveBehavior)),
        };
    }

    private async generateDataRow(hourlyRate?: number): Promise<TableRowInput> {
        return {
            id: faker.string.uuid(),
            highlight: "plain",
            thickBorders: false,
            cellValues: [
                { columnId: columnIds.photo, value: await this.createImageCell() },
                { columnId: columnIds.name, value: createTextCell(faker.person.fullName()) },
                { columnId: columnIds.jobTitle, value: createTextCell(faker.person.jobTitle()) },
                { columnId: columnIds.hourlyRate, value: createPriceCell(hourlyRate) },
            ],
        };
    }

    private async createImageCell(): Promise<CellInput> {
        return {
            attachedBlocks: [{ type: "image", props: await this.damImageBlockFixtureService.generateBlockInput() }],
            activeType: "image",
        };
    }
}

function createTextCell(text: string): CellInput {
    return {
        attachedBlocks: [
            {
                type: "text",
                props: {
                    tipTapContent: {
                        type: "doc",
                        content: [
                            {
                                type: "textBlock",
                                attrs: { textBlock: "paragraph", textBlockStyle: "paragraph300" },
                                content: [{ type: "text", text }],
                            },
                        ],
                    },
                },
            },
        ],
        activeType: "text",
    };
}

function createPriceCell(amount?: number): CellInput {
    return { attachedBlocks: [{ type: "price", props: { amount } }], activeType: "price" };
}
