import type { Type } from "@nestjs/common";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import type { FileInterface } from "../dam/files/entities/file.entity.js";
import { FilesService } from "../dam/files/files.service.js";
import { createMcpTestApp, createOrmProvider, TestDamFile } from "./__tests__/ai-mode-mcp-test-app.js";

const damFile = { id: "0190a5f4-0000-7000-8000-000000000021", name: "spring.jpg", scope: { domain: "secondary" } };
const unknownId = "0190a5f4-0000-7000-8000-000000000099";
const findDamFiles = vi.fn(async () => [[], 0]);

const providers = [
    {
        provide: FilesService,
        useValue: {
            findAndCount: findDamFiles,
            findOneById: async (id: string) => (id === damFile.id ? damFile : null),
            createFileUrl: async () => "https://dam.example.com/spring.jpg",
            getDamPath: async () => "/",
        },
    },
    createOrmProvider(new Map([[TestDamFile, [damFile]]])),
];

let mcpTestApp: Awaited<ReturnType<typeof createMcpTestApp>>;

beforeAll(async () => {
    mcpTestApp = await createMcpTestApp({ providers });
});

afterAll(async () => {
    await mcpTestApp?.close();
});

describe("DamTools", () => {
    it("refuses to list the DAM files of a scope the user may not read", async () => {
        const { text, isError } = await mcpTestApp.callTool("list_dam_files", { scope: { domain: "secondary" } });

        expect(isError).toBe(true);
        expect(text).toBe("You may not read the DAM of this scope.");
    });

    it("sorts the DAM files ascending when only the column is named, as the damFilesList query does", async () => {
        const { isError } = await mcpTestApp.callTool("list_dam_files", { scope: { domain: "main" }, sortColumnName: "name" });

        expect(isError).toBe(false);
        expect(findDamFiles).toHaveBeenCalledWith(expect.objectContaining({ sortColumnName: "name", sortDirection: "ASC" }), { domain: "main" });
    });

    it.each([
        ["of a scope the user may not read", damFile.id],
        ["that doesn't exist", unknownId],
    ])("answers a DAM file %s as if it didn't exist", async (_, id) => {
        const { text, isError } = await mcpTestApp.callTool("get_dam_file", { id });

        expect(isError).toBe(true);
        expect(text).toBe(`There is no DAM file ${id}.`);
    });
});

describe("DamTools of a DAM without scope", () => {
    let unscopedMcpTestApp: Awaited<ReturnType<typeof createMcpTestApp>>;

    beforeAll(async () => {
        unscopedMcpTestApp = await createMcpTestApp({ providers, options: { dam: { File: TestDamFile as Type<FileInterface> } } });
    });

    afterAll(async () => {
        await unscopedMcpTestApp?.close();
    });

    it("lists the DAM files without a scope", async () => {
        findDamFiles.mockClear();

        const { isError } = await unscopedMcpTestApp.callTool("list_dam_files", {});

        expect(isError).toBe(false);
        expect(findDamFiles).toHaveBeenCalledWith(expect.objectContaining({ limit: 50, offset: 0 }), undefined);
    });

    it("doesn't ask the agent for a scope", async () => {
        const tools = await unscopedMcpTestApp.listTools();

        expect(tools.find((tool) => tool.name === "list_dam_files")?.inputSchema.properties).not.toHaveProperty("scope");
    });

    it("answers a DAM file", async () => {
        const { text, isError } = await unscopedMcpTestApp.callTool("get_dam_file", { id: damFile.id });

        expect(isError).toBe(false);
        expect(JSON.parse(text)).toMatchObject({ id: damFile.id, name: "spring.jpg" });
    });
});
