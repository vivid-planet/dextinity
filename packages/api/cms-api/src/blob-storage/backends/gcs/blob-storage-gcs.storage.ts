import { type Bucket, Storage } from "@google-cloud/storage";
import { createReadStream } from "fs";
import type { Readable } from "stream";

import type { BlobStorageBackendInterface, CreateFileOptions, StorageMetaData } from "../blob-storage-backend.interface";
import type { BlobStorageGcsConfig } from "./blob-storage-gcs.config";

export class BlobStorageGcsStorage implements BlobStorageBackendInterface {
    private readonly bucket: Bucket;

    constructor(config: BlobStorageGcsConfig["gcs"]) {
        const { bucket, ...storageOptions } = config;
        this.bucket = new Storage(storageOptions).bucket(bucket);
    }

    async folderExists(folderName: string): Promise<boolean> {
        const [files] = await this.bucket.getFiles({ prefix: `${folderName}/`, maxResults: 1, autoPaginate: false });
        return files.length > 0;
    }

    async createFolder(): Promise<void> {
        // Folders are object name prefixes, which come into existence with their first file.
    }

    async removeFolder(folderName: string): Promise<void> {
        await this.bucket.deleteFiles({ prefix: `${folderName}/` });
    }

    async fileExists(folderName: string, fileName: string): Promise<boolean> {
        const [exists] = await this.getObject(folderName, fileName).exists();
        return exists;
    }

    async createFile(
        folderName: string,
        fileName: string,
        data: NodeJS.ReadableStream | Buffer | string,
        { contentType }: CreateFileOptions,
    ): Promise<void> {
        const body = typeof data === "string" ? createReadStream(data) : data;
        await this.getObject(folderName, fileName).save(body, { contentType });
    }

    async getFile(folderName: string, fileName: string): Promise<Readable> {
        return this.getObject(folderName, fileName).createReadStream();
    }

    async getPartialFile(folderName: string, fileName: string, offset: number, length: number): Promise<Readable> {
        return this.getObject(folderName, fileName).createReadStream({ start: offset, end: offset + length - 1 });
    }

    async listFiles(folderName: string): Promise<string[]> {
        const prefix = `${folderName}/`;
        const [files] = await this.bucket.getFiles({ prefix });

        return files.filter((file) => file.name !== prefix).map((file) => file.name.slice(prefix.length));
    }

    async removeFile(folderName: string, fileName: string): Promise<void> {
        await this.getObject(folderName, fileName).delete({ ignoreNotFound: true });
    }

    async getFileMetaData(folderName: string, fileName: string): Promise<StorageMetaData> {
        const [metadata] = await this.getObject(folderName, fileName).getMetadata();

        return {
            size: Number(metadata.size),
            etag: metadata.etag,
            lastModified: metadata.updated ? new Date(metadata.updated) : undefined,
            // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
            contentType: metadata.contentType!,
        };
    }

    getBackendFilePathPrefix(): string {
        return `gs://${this.bucket.name}/`;
    }

    private getObject(folderName: string, fileName: string) {
        return this.bucket.file(`${folderName}/${fileName}`);
    }
}
