import { Entity, ManyToOne, MikroORM, PrimaryKey, type Ref } from "@mikro-orm/postgresql";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { BlobStorageBackendService } from "../blob-storage/backends/blob-storage-backend.service";
import { DeleteUnlinkedFileUploadsCommand } from "./delete-unlinked-file-uploads.command";
import { FileUpload } from "./entities/file-upload.entity";

@Entity()
class Product {
    @PrimaryKey({ type: "uuid" })
    id: string;

    @ManyToOne(() => FileUpload, { ref: true, nullable: true })
    priceList?: Ref<FileUpload>;
}

const blobStorage = { fileExists: vi.fn(), removeFile: vi.fn() };
const unlinkedFileUpload = { id: "mock-uuid", name: "testfile.txt", contentHash: "abc123def456abc123def456abc123de" };

describe("DeleteUnlinkedFileUploadsCommand", () => {
    let queries: string[];
    let deletedRows: number;
    let fileUploadsWithSameContent: Array<{ id: string }>;

    async function createCommand(entities: Array<typeof FileUpload | typeof Product>) {
        const orm = await MikroORM.init({ entities, dbName: "test", connect: false });

        // Answers the queries in place of a database
        const connection = {
            query: (query: { text: string } | string, callback: (error: null, response: unknown) => void) => {
                const sql = typeof query === "string" ? query : query.text;
                queries.push(sql);

                let rows: unknown[] = [];
                if (sql.startsWith(`select "id", "name"`)) {
                    rows = [unlinkedFileUpload];
                } else if (sql.startsWith(`select "id"`)) {
                    rows = fileUploadsWithSameContent;
                }
                callback(null, { command: sql.split(" ")[0].toUpperCase(), rows, rowCount: deletedRows });
            },
        };
        const { client } = orm.em.getKnex("write");
        vi.spyOn(client, "acquireConnection").mockResolvedValue(connection);
        vi.spyOn(client, "releaseConnection").mockResolvedValue(undefined);

        return new DeleteUnlinkedFileUploadsCommand(orm.em, blobStorage as unknown as BlobStorageBackendService, {
            directory: "test-dir",
            maxFileSize: 1,
            acceptedMimeTypes: [],
        });
    }

    beforeEach(() => {
        queries = [];
        deletedRows = 1;
        fileUploadsWithSameContent = [];
        blobStorage.fileExists.mockResolvedValue(true);
        blobStorage.removeFile.mockResolvedValue(undefined);
    });

    afterEach(() => {
        vi.resetAllMocks();
    });

    it("should delete the file upload and its blob", async () => {
        const command = await createCommand([FileUpload, Product]);

        await command.run([], { gracePeriod: 7 });

        const deleteQuery = queries.find((sql) => sql.startsWith("delete"));
        expect(deleteQuery).toContain(
            `not exists (select 1 from "product" as "reference" where "reference"."price_list_id" = "DextinityFileUpload"."id")`,
        );
        expect(deleteQuery).toContain(`"expiresAt" is null`);
        expect(blobStorage.removeFile).toHaveBeenCalledTimes(1);
        expect(queries.at(-1)).toMatch(/^COMMIT/);
    });

    it("should keep the blob if another file upload has the same content", async () => {
        fileUploadsWithSameContent = [{ id: "other" }];
        const command = await createCommand([FileUpload, Product]);

        await command.run([], { gracePeriod: 7 });

        expect(blobStorage.removeFile).not.toHaveBeenCalled();
    });

    it("should keep the blob if the file upload was linked in the meantime", async () => {
        deletedRows = 0;
        const command = await createCommand([FileUpload, Product]);

        await command.run([], { gracePeriod: 7 });

        expect(blobStorage.removeFile).not.toHaveBeenCalled();
    });

    it("should keep the file upload and fail if the blob can't be removed", async () => {
        blobStorage.removeFile.mockRejectedValue(new Error("Storage unavailable"));
        const command = await createCommand([FileUpload, Product]);

        await expect(command.run([], { gracePeriod: 7 })).rejects.toThrow("Failed to delete 1 unlinked file uploads");
        expect(queries.at(-1)).toMatch(/^ROLLBACK/);
    });

    it("should not delete anything in a dry run", async () => {
        const command = await createCommand([FileUpload, Product]);

        await command.run([], { gracePeriod: 7, dryRun: true });

        expect(queries).toHaveLength(1);
        expect(queries[0]).toMatch(/^select/);
        expect(blobStorage.removeFile).not.toHaveBeenCalled();
    });

    it("should not delete anything if no entity has a relation to a file upload", async () => {
        const command = await createCommand([FileUpload]);

        await command.run([], { gracePeriod: 7 });

        expect(queries).toEqual([]);
    });

    it.each(["0", "-1", "1.5", "abc", ""])("should reject the grace period %j", async (value) => {
        const command = await createCommand([FileUpload, Product]);

        expect(() => command.parseGracePeriod(value)).toThrow("whole number of days");
    });
});
