import { EntityManager, type Knex } from "@mikro-orm/postgresql";
import { Inject, Logger } from "@nestjs/common";
import { subDays } from "date-fns";
import { Command, CommandRunner, Option } from "nest-commander";

import { BlobStorageBackendService } from "../blob-storage/backends/blob-storage-backend.service";
import { createHashedPath } from "../blob-storage/utils/create-hashed-path.util";
import { FileUpload } from "./entities/file-upload.entity";
import { type FileUploadReference, getFileUploadReferences } from "./file-upload-references";
import { FileUploadsConfig } from "./file-uploads.config";
import { FILE_UPLOADS_CONFIG } from "./file-uploads.constants";

interface DeleteUnlinkedFileUploadsOptions {
    gracePeriod: number;
    dryRun?: boolean;
}

type UnlinkedFileUpload = Pick<FileUpload, "id" | "name" | "contentHash">;

const BATCH_SIZE = 100;

@Command({
    name: "delete-unlinked-file-uploads",
    description: "Deletes file uploads that no entity links to",
})
export class DeleteUnlinkedFileUploadsCommand extends CommandRunner {
    private readonly logger = new Logger(DeleteUnlinkedFileUploadsCommand.name);

    constructor(
        private readonly entityManager: EntityManager,
        private readonly blobStorageBackendService: BlobStorageBackendService,
        @Inject(FILE_UPLOADS_CONFIG) private readonly config: FileUploadsConfig,
    ) {
        super();
    }

    async run(_params: string[], { gracePeriod, dryRun = false }: DeleteUnlinkedFileUploadsOptions): Promise<void> {
        const references = getFileUploadReferences(Object.values(this.entityManager.getMetadata().getAll()));

        if (references.length === 0) {
            // Without any relation, every file upload would count as unlinked, including those whose ID is stored in another way
            this.logger.warn("No entity has a relation to FileUpload. Nothing was deleted.");
            return;
        }

        this.logger.log(`Checking for links in ${references.map(({ table, column }) => `${table}.${column}`).join(", ")}`);

        const knex = this.entityManager.getKnex("write");
        const createdBefore = subDays(new Date(), gracePeriod);
        let deleted = 0;
        let failed = 0;
        let lastId: string | undefined;
        let batch: UnlinkedFileUpload[];

        do {
            // Selected without the ORM because loading an expired FileUpload entity deletes it, which must not happen in a dry run
            const query = this.unlinkedFileUploads(knex, references, createdBefore)
                .select<UnlinkedFileUpload[]>("id", "name", "contentHash")
                .orderBy("id")
                .limit(BATCH_SIZE);
            batch = await (lastId ? query.where("id", ">", lastId) : query);
            lastId = batch.at(-1)?.id;

            for (const fileUpload of batch) {
                if (dryRun) {
                    this.logger.log(`Would delete ${fileUpload.id} (${fileUpload.name})`);
                    deleted++;
                    continue;
                }

                try {
                    if (await this.deleteIfUnlinked(knex, fileUpload, references, createdBefore)) {
                        deleted++;
                    }
                } catch (error) {
                    this.logger.error(`Failed to delete ${fileUpload.id}`, error instanceof Error ? error.stack : error);
                    failed++;
                }
            }
        } while (batch.length === BATCH_SIZE);

        this.logger.log(`${dryRun ? "Would delete" : "Deleted"} ${deleted} unlinked file uploads`);

        if (failed > 0) {
            throw new Error(`Failed to delete ${failed} unlinked file uploads`);
        }
    }

    @Option({
        flags: "-g, --grace-period <days>",
        description: "Only delete file uploads that were uploaded more than this number of days ago",
        defaultValue: 7,
    })
    parseGracePeriod(value: string): number {
        const days = Number(value);

        if (!Number.isInteger(days) || days < 1) {
            throw new Error("The grace period must be a whole number of days, at least 1");
        }

        return days;
    }

    @Option({
        flags: "-d, --dry-run",
        description: "List the file uploads that would be deleted without deleting them",
    })
    parseDryRun(): boolean {
        return true;
    }

    private unlinkedFileUploads(knex: Knex, references: FileUploadReference[], createdBefore: Date): Knex.QueryBuilder {
        const { tableName } = this.entityManager.getMetadata().get(FileUpload.name);

        const query = knex(tableName)
            .where("createdAt", "<", createdBefore)
            // File uploads with an expiration date are temporary by intent and deleted once they expire
            .whereNull("expiresAt");

        for (const { table, column } of references) {
            query.whereNotExists(
                knex
                    .select(knex.raw("1"))
                    .from({ reference: table })
                    .whereRaw("?? = ??", [`reference.${column}`, `${tableName}.id`]),
            );
        }

        return query;
    }

    private async deleteIfUnlinked(
        knex: Knex,
        { id, contentHash }: UnlinkedFileUpload,
        references: FileUploadReference[],
        createdBefore: Date,
    ): Promise<boolean> {
        return knex.transaction(async (trx) => {
            // Checks for links again because the file upload may have been linked since the batch was loaded
            const deletedRows = await this.unlinkedFileUploads(trx, references, createdBefore).where("id", id).delete();

            if (deletedRows === 0) {
                return false;
            }

            const { tableName } = this.entityManager.getMetadata().get(FileUpload.name);
            const fileUploadWithSameContent = await trx(tableName).where("contentHash", contentHash).first("id");
            const filePath = createHashedPath(contentHash);

            // Removed before the commit, so that a failure keeps the row and the next run tries again
            if (!fileUploadWithSameContent && (await this.blobStorageBackendService.fileExists(this.config.directory, filePath))) {
                await this.blobStorageBackendService.removeFile(this.config.directory, filePath);
            }

            return true;
        });
    }
}
