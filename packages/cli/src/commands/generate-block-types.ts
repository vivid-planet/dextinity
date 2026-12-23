import { Command } from "commander";
import { readFile, writeFile } from "fs/promises";
import { format, resolveConfig } from "prettier";

import type { BlockMeta, BlockMetaField } from "../BlockMeta.js";

let content = "";
let isTipTapNodeTypeUsed = false;

const tipTapNodeType = `export interface TipTapMark {
    type: string;
    attrs?: Record<string, unknown>;
}

/**
 * Structurally compatible with TipTap's \`JSONContent\` type, meaning \`TipTapNode\` and \`JSONContent\` values can be used interchangeably.
 */
export interface TipTapNode {
    type?: string;
    attrs?: Record<string, unknown>;
    content?: TipTapNode[];
    marks?: TipTapMark[];
    text?: string;
}
`;

type FieldOptions = {
    blockNamePostfix: string;
    allowNullAndUndefined: boolean;
};

function writeField(field: BlockMetaField, options: FieldOptions) {
    content += field.name;
    if (field.nullable && options.allowNullAndUndefined) {
        content += "?";
    }
    content += ": ";
    writeFieldType(field, options);
    if (field.nullable) {
        content += " | null";
    }
    content += ";\n";
}

function writeFieldType(field: BlockMetaField, options: FieldOptions) {
    if (field.kind === "String") {
        content += "string";

        if (field.array) {
            content += "[]";
        }
    } else if (field.kind === "Number") {
        content += "number";

        if (field.array) {
            content += "[]";
        }
    } else if (field.kind === "Boolean") {
        content += "boolean";

        if (field.array) {
            content += "[]";
        }
    } else if (field.kind === "Json") {
        content += "unknown";

        if (field.array) {
            content += "[]";
        }
    } else if (field.kind === "RichTextBlock") {
        content += "unknown";
    } else if (field.kind === "TipTapRichTextBlock") {
        isTipTapNodeTypeUsed = true;
        content += "TipTapNode";
    } else if (field.kind === "Enum") {
        const enumType = `"${field.enum.join('" | "')}"`;
        content += field.array ? `(${enumType})[]` : enumType;
    } else if (field.kind === "Block") {
        content += `${field.block}${options.blockNamePostfix}`;
    } else if (field.kind === "OneOfBlocks") {
        if (Object.values(field.blocks).length < 1) {
            content += "{}";
        } else {
            content += Object.values(field.blocks)
                .map((i) => {
                    return `${i}${options.blockNamePostfix}`;
                })
                .join(" | ");
        }
    } else if (field.kind === "NestedObject") {
        content += "{\n";
        for (const nestedField of field.object.fields) {
            writeField(nestedField, options);
        }
        content += "}\n";
    } else if (field.kind === "NestedObjectList") {
        content += "Array<{\n";
        for (const nestedField of field.object.fields) {
            writeField(nestedField, options);
        }
        content += "}>\n";
    }
}

type Options = {
    inputs: boolean;
    inputFile: string;
    outputFile: string;
    allowNullAndUndefined: boolean;
};

const generateAllBlockNames = (blockMeta: BlockMeta[]): string => {
    const uniqueBlockNames = Array.from(new Set(blockMeta.map((block) => block.name))).sort();

    let content = "export type AllBlockNames =";
    uniqueBlockNames.forEach((blockName) => {
        content += ` | "${blockName}"`;
    });
    return content;
};

const generateBlockTypes = new Command("generate-block-types")
    .description("generate block types from block meta")
    .option("--inputs", "include block inputs")
    .option("--input-file <inputFile>", "file to read block meta from", "block-meta.json")
    .option("--output-file <outputFile>", "file to write block types to", "./src/blocks.generated.ts")
    .option("--allow-null-and-undefined", "generate nullable fields as `field?: T | null`", false)
    .action(async (options: Options) => {
        const blockMeta = await readFile(options.inputFile).then((fileContents) => JSON.parse(fileContents.toString()) as BlockMeta[]);

        const sortedBlockMeta = blockMeta.sort((a, b) => a.name.localeCompare(b.name));

        sortedBlockMeta.forEach((block) => {
            content += `export interface ${block.name}BlockData {\n`;
            block.fields.forEach((field) => {
                writeField(field, { blockNamePostfix: "BlockData", allowNullAndUndefined: options.allowNullAndUndefined });
            });
            content += "}\n";
        });

        if (options.inputs) {
            sortedBlockMeta.forEach((block) => {
                content += `export interface ${block.name}BlockInput {\n`;
                block.inputFields.forEach((field) => {
                    writeField(field, { blockNamePostfix: "BlockInput", allowNullAndUndefined: options.allowNullAndUndefined });
                });
                content += "}\n";
            });
        }

        content += generateAllBlockNames(blockMeta);

        if (isTipTapNodeTypeUsed) {
            content = `${tipTapNodeType}\n${content}`;
        }

        const prettierOptions = await resolveConfig(process.cwd());
        content = await format(content, { ...prettierOptions, parser: "typescript" });

        await writeFile(options.outputFile, content);
    });

export { generateBlockTypes };
