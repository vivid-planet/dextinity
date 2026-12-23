import { Entity, PrimaryKey } from "@mikro-orm/decorators/legacy";
import type { EntityManager } from "@mikro-orm/postgresql";
import { describe, expect, it, vi } from "vitest";

import type { FolderInterface } from "./entities/folder.entity.js";
import { FoldersService } from "./folders.service.js";

// Decorating a stand-in entity registers "DamFolder" in MikroORM's metadata, which is all `resolveFolderEntity()` needs.
@Entity({ tableName: "DamFolder" })
class DamFolder {
    @PrimaryKey({ columnType: "uuid" })
    id!: string;
}

const FOLDER_ID = "11111111-1111-1111-1111-111111111111";
const PARENT_ID = "22222222-2222-2222-2222-222222222222";

const mainScope = { domain: "main" };
const secondaryScope = { domain: "secondary" };

function createFolder({ id, parent = null, scope }: { id: string; parent?: FolderInterface | null; scope?: object }) {
    return {
        id,
        name: "folder",
        parent,
        mpath: parent ? [parent.id] : [],
        scope,
        assign(data: Partial<FolderInterface>) {
            return Object.assign(this, data);
        },
    } as unknown as FolderInterface;
}

function createService(folders: FolderInterface[]) {
    const queryBuilder = { update: vi.fn().mockReturnThis(), where: vi.fn().mockReturnThis(), execute: vi.fn() };
    const entityManager = {
        create: (_entity: unknown, data: Partial<FolderInterface>) => data,
        createQueryBuilder: vi.fn((entity) => (entity === DamFolder ? queryBuilder : undefined)),
        persist: vi.fn().mockReturnThis(),
        flush: vi.fn(),
    };

    const service = new FoldersService(
        null as never, // filesService
        null as never, // blobStorageBackendService
        null as never, // DAM_CONFIG
        null as never, // orm
        entityManager as unknown as EntityManager,
    );
    vi.spyOn(service, "findOneById").mockImplementation(async (id) => folders.find((folder) => folder.id === id) ?? null);

    return { service, entityManager };
}

describe("FoldersService — parent folder scope", () => {
    const sameScopeCases = [
        { case: "the same scope", scope: mainScope },
        { case: "a DAM without scopes", scope: undefined },
    ];

    describe("create", () => {
        it("rejects a parent of another scope", async () => {
            const { service, entityManager } = createService([createFolder({ id: PARENT_ID, scope: secondaryScope })]);

            await expect(service.create({ name: "folder", parentId: PARENT_ID }, mainScope)).rejects.toThrow(
                "Parent folder scope doesn't match folder scope",
            );

            expect(entityManager.flush).not.toHaveBeenCalled();
        });

        it.each(sameScopeCases)("creates the folder in a parent of $case", async ({ scope }) => {
            const parent = createFolder({ id: PARENT_ID, scope: scope && { ...scope } });
            const { service } = createService([parent]);

            const folder = await service.create({ name: "folder", parentId: PARENT_ID }, scope);

            expect(folder.parent).toBe(parent);
            expect(folder.mpath).toEqual([PARENT_ID]);
        });

        it("creates the folder in the root without a parentId", async () => {
            const { service, entityManager } = createService([]);

            const folder = await service.create({ name: "folder" }, mainScope);

            expect(folder.mpath).toEqual([]);
            expect(entityManager.persist).toHaveBeenCalledWith(folder);
            expect(entityManager.flush).toHaveBeenCalled();
        });
    });

    describe("updateByEntity", () => {
        it("rejects a parent of another scope and leaves the folder unchanged", async () => {
            const folder = createFolder({ id: FOLDER_ID, scope: mainScope });
            const { service, entityManager } = createService([folder, createFolder({ id: PARENT_ID, scope: secondaryScope })]);

            await expect(service.updateByEntity(folder, { name: "renamed", parentId: PARENT_ID })).rejects.toThrow(
                "Parent folder scope doesn't match folder scope",
            );

            expect(folder.name).toBe("folder");
            expect(folder.parent).toBeNull();
            expect(entityManager.flush).not.toHaveBeenCalled();
        });

        it.each(sameScopeCases)("moves the folder into a parent of $case", async ({ scope }) => {
            const folder = createFolder({ id: FOLDER_ID, scope });
            const parent = createFolder({ id: PARENT_ID, scope: scope && { ...scope } });
            const { service } = createService([folder, parent]);

            await service.updateByEntity(folder, { parentId: PARENT_ID });

            expect(folder.parent).toBe(parent);
            expect(folder.mpath).toEqual([PARENT_ID]);
        });

        it("moves the folder to the root when parentId is null", async () => {
            const parent = createFolder({ id: PARENT_ID, scope: mainScope });
            const folder = createFolder({ id: FOLDER_ID, parent, scope: mainScope });
            const { service } = createService([folder, parent]);

            // GraphQL passes null for a nullable field, although the input type only declares undefined
            await service.updateByEntity(folder, { parentId: null as unknown as undefined });

            expect(folder.parent).toBeNull();
            expect(folder.mpath).toEqual([]);
        });

        it("still updates a folder that already is in a parent of another scope", async () => {
            const parent = createFolder({ id: PARENT_ID, scope: secondaryScope });
            const folder = createFolder({ id: FOLDER_ID, parent, scope: mainScope });
            const { service } = createService([folder, parent]);

            await service.updateByEntity(folder, { name: "renamed", parentId: PARENT_ID });

            expect(folder.name).toBe("renamed");
            expect(folder.parent).toBe(parent);
        });
    });
});
