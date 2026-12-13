import { Readable } from "stream";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { BlobStorageGcsStorage } from "./blob-storage-gcs.storage";

const { bucketMock, fileMock, storageConstructorMock } = vi.hoisted(() => {
    const fileMock = {
        exists: vi.fn(),
        save: vi.fn(),
        createReadStream: vi.fn(),
        delete: vi.fn(),
        getMetadata: vi.fn(),
    };
    const bucketMock = {
        name: "my-bucket",
        file: vi.fn(() => fileMock),
        getFiles: vi.fn(),
        deleteFiles: vi.fn(),
    };
    const storageConstructorMock = vi.fn();
    return { bucketMock, fileMock, storageConstructorMock };
});

vi.mock("@google-cloud/storage", () => ({
    Storage: class {
        constructor(options: unknown) {
            storageConstructorMock(options);
        }

        bucket(name: string) {
            bucketMock.name = name;
            return bucketMock;
        }
    },
}));

function streamToBuffer(stream: Readable): Promise<Buffer> {
    return new Promise((resolve, reject) => {
        const chunks: Buffer[] = [];
        stream.on("data", (chunk) => chunks.push(chunk));
        stream.on("end", () => resolve(Buffer.concat(chunks)));
        stream.on("error", reject);
    });
}

describe("BlobStorageGcsStorage", () => {
    let storage: BlobStorageGcsStorage;

    beforeEach(() => {
        vi.clearAllMocks();
        storage = new BlobStorageGcsStorage({ bucket: "my-bucket", projectId: "my-project" });
    });

    it("should pass the storage options without the bucket to the client", () => {
        expect(storageConstructorMock).toHaveBeenCalledWith({ projectId: "my-project" });
    });

    describe("folderExists", () => {
        it("should return true when an object exists under the folder prefix", async () => {
            bucketMock.getFiles.mockResolvedValue([[{ name: "some-folder/file.txt" }]]);

            expect(await storage.folderExists("some-folder")).toBe(true);
            expect(bucketMock.getFiles).toHaveBeenCalledWith({ prefix: "some-folder/", maxResults: 1, autoPaginate: false });
        });

        it("should return false when no object exists under the folder prefix", async () => {
            bucketMock.getFiles.mockResolvedValue([[]]);

            expect(await storage.folderExists("some-folder")).toBe(false);
        });
    });

    describe("createFolder", () => {
        it("should not call the API", async () => {
            await storage.createFolder();

            expect(bucketMock.file).not.toHaveBeenCalled();
            expect(bucketMock.getFiles).not.toHaveBeenCalled();
        });
    });

    describe("removeFolder", () => {
        it("should delete only the objects under the folder prefix", async () => {
            bucketMock.deleteFiles.mockResolvedValue(undefined);

            await storage.removeFolder("some-folder");

            expect(bucketMock.deleteFiles).toHaveBeenCalledWith({ prefix: "some-folder/" });
        });
    });

    describe("fileExists", () => {
        it("should return true when the object exists", async () => {
            fileMock.exists.mockResolvedValue([true]);

            expect(await storage.fileExists("folder", "file.txt")).toBe(true);
            expect(bucketMock.file).toHaveBeenCalledWith("folder/file.txt");
        });

        it("should return false when the object does not exist", async () => {
            fileMock.exists.mockResolvedValue([false]);

            expect(await storage.fileExists("folder", "missing.txt")).toBe(false);
        });

        it("should rethrow errors", async () => {
            fileMock.exists.mockRejectedValue(new Error("Forbidden"));

            await expect(storage.fileExists("folder", "file.txt")).rejects.toMatchObject({ message: "Forbidden" });
        });
    });

    describe("createFile", () => {
        it("should upload a Buffer with the content type", async () => {
            fileMock.save.mockResolvedValue(undefined);
            const buffer = Buffer.from("hello buffer");

            await storage.createFile("uploads", "buf.txt", buffer, { contentType: "text/plain", size: 12 });

            expect(bucketMock.file).toHaveBeenCalledWith("uploads/buf.txt");
            expect(fileMock.save).toHaveBeenCalledWith(buffer, { contentType: "text/plain" });
        });

        it("should upload a stream", async () => {
            fileMock.save.mockResolvedValue(undefined);
            const stream = Readable.from([Buffer.from("hello stream")]);

            await storage.createFile("uploads", "stream.txt", stream, { contentType: "text/plain", size: 12 });

            expect(fileMock.save).toHaveBeenCalledWith(stream, { contentType: "text/plain" });
        });

        it("should upload the file at a path as a stream", async () => {
            fileMock.save.mockResolvedValue(undefined);

            await storage.createFile("uploads", "path.txt", __filename, { contentType: "text/plain", size: 12 });

            const [body] = fileMock.save.mock.calls[0];
            expect(body).toBeInstanceOf(Readable);
            body.destroy();
        });
    });

    describe("getFile", () => {
        it("should return a readable stream with the file contents", async () => {
            fileMock.createReadStream.mockReturnValue(Readable.from([Buffer.from("read this")]));

            const stream = await storage.getFile("folder", "read-me.txt");

            expect(bucketMock.file).toHaveBeenCalledWith("folder/read-me.txt");
            expect((await streamToBuffer(stream)).toString()).toBe("read this");
        });
    });

    describe("getPartialFile", () => {
        it("should request the correct byte range", async () => {
            fileMock.createReadStream.mockReturnValue(Readable.from([Buffer.from("3456")]));

            const stream = await storage.getPartialFile("folder", "partial.txt", 3, 4);

            expect(fileMock.createReadStream).toHaveBeenCalledWith({ start: 3, end: 6 });
            expect((await streamToBuffer(stream)).toString()).toBe("3456");
        });
    });

    describe("listFiles", () => {
        it("should return an empty array when there are no objects", async () => {
            bucketMock.getFiles.mockResolvedValue([[]]);

            expect(await storage.listFiles("some-folder")).toEqual([]);
        });

        it("should return file names with the folder prefix stripped", async () => {
            bucketMock.getFiles.mockResolvedValue([[{ name: "listing/a.txt" }, { name: "listing/sub/b.txt" }]]);

            expect(await storage.listFiles("listing")).toEqual(["a.txt", "sub/b.txt"]);
            expect(bucketMock.getFiles).toHaveBeenCalledWith({ prefix: "listing/" });
        });

        it("should skip the folder placeholder object", async () => {
            bucketMock.getFiles.mockResolvedValue([[{ name: "listing/" }, { name: "listing/a.txt" }]]);

            expect(await storage.listFiles("listing")).toEqual(["a.txt"]);
        });
    });

    describe("removeFile", () => {
        it("should delete the object and ignore a missing one", async () => {
            fileMock.delete.mockResolvedValue([{}]);

            await storage.removeFile("folder", "to-delete.txt");

            expect(bucketMock.file).toHaveBeenCalledWith("folder/to-delete.txt");
            expect(fileMock.delete).toHaveBeenCalledWith({ ignoreNotFound: true });
        });
    });

    describe("getFileMetaData", () => {
        it("should return size, etag, lastModified, and contentType", async () => {
            fileMock.getMetadata.mockResolvedValue([{ size: "42", etag: "abc123", updated: "2025-01-15T10:00:00.000Z", contentType: "text/plain" }]);

            expect(await storage.getFileMetaData("meta", "info.txt")).toEqual({
                size: 42,
                etag: "abc123",
                lastModified: new Date("2025-01-15T10:00:00Z"),
                contentType: "text/plain",
            });
            expect(bucketMock.file).toHaveBeenCalledWith("meta/info.txt");
        });
    });

    describe("getBackendFilePathPrefix", () => {
        it("should return the gs:// URL of the bucket", () => {
            expect(storage.getBackendFilePathPrefix()).toBe("gs://my-bucket/");
        });
    });
});
