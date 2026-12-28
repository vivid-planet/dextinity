import fs from "fs";
import os from "os";
import { join } from "path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { BlockMeta, BlockMetaField } from "../BlockMeta.js";

const fields: BlockMetaField[] = [
    { name: "required", kind: "String", nullable: false },
    { name: "string", kind: "String", nullable: true },
    { name: "number", kind: "Number", nullable: true },
    { name: "boolean", kind: "Boolean", nullable: true },
    { name: "json", kind: "Json", nullable: true },
    { name: "strings", kind: "String", nullable: true, array: true },
    { name: "enum", kind: "Enum", nullable: true, enum: ["a", "b"] },
    { name: "enums", kind: "Enum", nullable: true, enum: ["a", "b"], array: true },
    { name: "block", kind: "Block", nullable: true, block: "Link" },
    { name: "oneOfBlocks", kind: "OneOfBlocks", nullable: true, blocks: { link: "Link", space: "Space" } },
    { name: "richText", kind: "RichTextBlock", nullable: true, linkBlock: "Link" },
    { name: "tipTap", kind: "TipTapRichTextBlock", nullable: true, childBlocks: {} },
    {
        name: "object",
        kind: "NestedObject",
        nullable: true,
        object: {
            fields: [
                { name: "required", kind: "String", nullable: false },
                { name: "optional", kind: "String", nullable: true },
            ],
        },
    },
    {
        name: "list",
        kind: "NestedObjectList",
        nullable: true,
        object: {
            fields: [
                { name: "required", kind: "String", nullable: false },
                { name: "optional", kind: "String", nullable: true },
            ],
        },
    },
];

const blockMeta: BlockMeta[] = [
    { name: "Test", fields, inputFields: fields },
    { name: "Link", fields: [], inputFields: [] },
    { name: "Space", fields: [], inputFields: [] },
];

const tipTapTypes = `export interface TipTapMark {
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

const nullFields = (postfix: string) => `{
  required: string;
  string: string | null;
  number: number | null;
  boolean: boolean | null;
  json: unknown | null;
  strings: string[] | null;
  enum: "a" | "b" | null;
  enums: ("a" | "b")[] | null;
  block: Link${postfix} | null;
  oneOfBlocks: Link${postfix} | Space${postfix} | null;
  richText: unknown | null;
  tipTap: TipTapNode | null;
  object: {
    required: string;
    optional: string | null;
  } | null;
  list: Array<{
    required: string;
    optional: string | null;
  }> | null;
}
`;

const optionalAndNullFields = (postfix: string) => `{
  required: string;
  string?: string | null;
  number?: number | null;
  boolean?: boolean | null;
  json?: unknown | null;
  strings?: string[] | null;
  enum?: "a" | "b" | null;
  enums?: ("a" | "b")[] | null;
  block?: Link${postfix} | null;
  oneOfBlocks?: Link${postfix} | Space${postfix} | null;
  richText?: unknown | null;
  tipTap?: TipTapNode | null;
  object?: {
    required: string;
    optional?: string | null;
  } | null;
  list?: Array<{
    required: string;
    optional?: string | null;
  }> | null;
}
`;

describe("generate-block-types", () => {
    let workingDirectory: string;

    beforeEach(() => {
        workingDirectory = fs.mkdtempSync(join(os.tmpdir(), "generate-block-types-"));
        vi.spyOn(process, "cwd").mockReturnValue(workingDirectory);
        fs.writeFileSync(join(workingDirectory, "block-meta.json"), JSON.stringify(blockMeta));
    });

    afterEach(() => {
        vi.restoreAllMocks();
        fs.rmSync(workingDirectory, { recursive: true });
    });

    async function generate(...args: string[]) {
        const outputFile = join(workingDirectory, "blocks.generated.ts");

        // The command keeps the generated content and the parsed options in the module, so each run needs a fresh one.
        vi.resetModules();
        const { generateBlockTypes } = await import("./generate-block-types.js");
        await generateBlockTypes.parseAsync(["--input-file", join(workingDirectory, "block-meta.json"), "--output-file", outputFile, ...args], {
            from: "user",
        });
        return fs.readFileSync(outputFile).toString();
    }

    it("should generate nullable fields as null by default", async () => {
        const output = await generate("--inputs");

        expect(output).toContain(`export interface TestBlockData ${nullFields("BlockData")}`);
        expect(output).toContain(`export interface TestBlockInput ${nullFields("BlockInput")}`);
    });

    it("should generate nullable fields as optional and null with --allow-null-and-undefined", async () => {
        const output = await generate("--inputs", "--allow-null-and-undefined");

        expect(output).toContain(`export interface TestBlockData ${optionalAndNullFields("BlockData")}`);
        expect(output).toContain(`export interface TestBlockInput ${optionalAndNullFields("BlockInput")}`);
    });

    it("should not change the TipTap types with --allow-null-and-undefined", async () => {
        expect(await generate("--allow-null-and-undefined")).toContain(tipTapTypes);
    });
});
