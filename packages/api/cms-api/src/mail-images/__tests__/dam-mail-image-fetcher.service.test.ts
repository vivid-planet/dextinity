import { Readable } from "node:stream";
import { text } from "node:stream/consumers";

import { afterEach, describe, expect, it, vi } from "vitest";

import type { FileCache } from "../../blob-storage/cache/dto/file-cache.interface";
import type { ScaledImagesCacheService } from "../../blob-storage/cache/scaled-images-cache.service";
import type { DamConfig } from "../../dam/dam.config";
import type { FileInterface } from "../../dam/files/entities/file.entity";
import type { FilesService } from "../../dam/files/files.service";
import type { ImageCropArea } from "../../dam/images/entities/image-crop-area.entity";
import { ImagesService } from "../../dam/images/images.service";
import type { ScaledImagesService } from "../../dam/images/scaled-images.service";
import type { DamScopeAccessControlService } from "../../dam/scope-access-control.service";
import { FocalPoint } from "../../file-utils/focal-point.enum";
import { Extension } from "../../imgproxy/imgproxy.enum";
import type { ImgproxyService } from "../../imgproxy/imgproxy.service";
import type { CurrentUser } from "../../user-permissions/dto/current-user";
import { DamMailImageFetcherService } from "../dam-mail-image-fetcher.service";
import { MailImageFetchError } from "../mail-image";
import { defaultMailImageLimits } from "../mail-images.config";

const config = { secret: "secret", basePath: "dam", allowedImageSizes: [640, 1280] } as DamConfig;
const limits = { ...defaultMailImageLimits, maxBytesPerImage: 100 };

function createFile(mimetype = "image/jpeg"): FileInterface {
    return {
        id: "11111111-1111-1111-1111-111111111111",
        name: mimetype === "image/png" ? "photo.png" : "photo.jpg",
        mimetype,
        contentHash: "0123456789abcdef0123456789abcdef",
        image: { width: 4000, height: 2000, cropArea: { focalPoint: FocalPoint.SMART } },
    } as FileInterface;
}

function imgproxyResponse({
    status = 200,
    byteLength = 10,
    contentType = "image/jpeg",
}: { status?: number; byteLength?: number; contentType?: string } = {}) {
    return new Response(Buffer.alloc(byteLength, 1), { status, headers: { "content-length": String(byteLength), "content-type": contentType } });
}

function createFetcher({
    file = createFile(),
    hasInvalidLicense = false,
    cached,
    isScopeAllowed = true,
}: {
    file?: FileInterface | null;
    hasInvalidLicense?: boolean;
    cached?: FileCache;
    isScopeAllowed?: boolean;
} = {}) {
    const filesService = {
        findOneById: vi.fn().mockResolvedValue(file),
        hasInvalidLicense: vi.fn().mockReturnValue(hasInvalidLicense),
    } as unknown as FilesService;
    const imagesService = new ImagesService(config);
    const createImgproxyPath = vi.fn(
        (_file: FileInterface, _params: unknown, format: Extension, options?: { background?: string }) =>
            `/variant/${format}${options?.background ? `/background:${options.background}` : ""}`,
    );
    const cacheService = {
        get: vi.fn().mockResolvedValue(cached),
        set: vi.fn(async (_contentHash: string, _path: string, { file }: FileCache) => {
            await text(file);
        }),
    };
    const imgproxyService = { getSignedUrl: (path: string) => `http://imgproxy${path}` } as unknown as ImgproxyService;
    const fetcher = new DamMailImageFetcherService(
        config,
        filesService,
        imagesService,
        { createImgproxyPath } as unknown as ScaledImagesService,
        cacheService as unknown as ScaledImagesCacheService,
        imgproxyService,
        { isAllowed: vi.fn().mockReturnValue(isScopeAllowed) } as unknown as DamScopeAccessControlService,
    );
    return { fetcher, imagesService, createImgproxyPath, cacheService };
}

function createPath(
    imagesService: ImagesService,
    {
        file = createFile(),
        cropArea = { focalPoint: FocalPoint.SMART },
        resizeWidth = 640,
    }: { file?: FileInterface; cropArea?: ImageCropArea; resizeWidth?: number } = {},
) {
    return imagesService.createUrl({ file, cropArea, resizeWidth, resizeHeight: resizeWidth / 2 });
}

function mockFetch(...responses: Array<Response | Error>) {
    const fetchMock = vi.fn();
    for (const response of responses) {
        if (response instanceof Error) {
            fetchMock.mockRejectedValueOnce(response);
        } else {
            fetchMock.mockResolvedValueOnce(response);
        }
    }
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
}

describe("DamMailImageFetcherService.fetchImage", () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("fetches the variant of the URL in the file's basic format from imgproxy and stores it in the cache", async () => {
        const fetchMock = mockFetch(imgproxyResponse());
        const { fetcher, imagesService, createImgproxyPath, cacheService } = createFetcher();
        const cropArea = { focalPoint: FocalPoint.NORTHWEST, width: 50, height: 50, x: 10, y: 20 };

        const image = await fetcher.fetchImage(createPath(imagesService, { cropArea }), limits);

        expect(image).toEqual({ buffer: Buffer.alloc(10, 1), filename: "photo.jpg", contentType: "image/jpeg" });
        expect(createImgproxyPath).toHaveBeenCalledWith(
            expect.objectContaining({ id: createFile().id }),
            { cropArea, focalPoint: FocalPoint.NORTHWEST, resizeWidth: 640, resizeHeight: 320 },
            Extension.JPG,
            { background: undefined },
        );
        expect(fetchMock).toHaveBeenCalledWith("http://imgproxy/variant/jpg", { signal: expect.any(AbortSignal) });
        expect(cacheService.set).toHaveBeenCalledWith(createFile().contentHash, "/variant/jpg", {
            file: expect.anything(),
            metaData: { size: 10, contentType: "image/jpeg" },
        });
    });

    it("takes the variant from the cache without requesting imgproxy", async () => {
        const fetchMock = mockFetch();
        const { fetcher, imagesService } = createFetcher({
            cached: { file: Readable.from([Buffer.alloc(5, 2)]), metaData: { size: 5, contentType: "image/jpeg" } },
        });

        await expect(fetcher.fetchImage(createPath(imagesService), limits)).resolves.toMatchObject({ buffer: Buffer.alloc(5, 2) });
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it.each([
        { case: "a URL with a wrong hash", path: (path: string) => path.replace(/\/images\/[0-9a-f]{40}\//, `/images/${"0".repeat(40)}/`) },
        { case: "a width that the DAM doesn't allow", path: (path: string) => path.replace("resize:640:320", "resize:700:350") },
        { case: "a URL of another route", path: (path: string) => path.replace("/dam/images/", "/dam/files/") },
    ])("returns null for $case", async ({ path }) => {
        const fetchMock = mockFetch();
        const { fetcher, imagesService } = createFetcher();

        await expect(fetcher.fetchImage(path(createPath(imagesService)), limits)).resolves.toBeNull();
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("returns null for a file with an invalid license", async () => {
        const fetchMock = mockFetch();
        const { fetcher, imagesService } = createFetcher({ hasInvalidLicense: true });

        await expect(fetcher.fetchImage(createPath(imagesService), limits)).resolves.toBeNull();
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("re-encodes a PNG over the limit as JPEG on white", async () => {
        const fetchMock = mockFetch(imgproxyResponse({ byteLength: 200, contentType: "image/png" }), imgproxyResponse({ byteLength: 50 }));
        const file = createFile("image/png");
        const { fetcher, imagesService } = createFetcher({ file });

        const image = await fetcher.fetchImage(createPath(imagesService, { file }), limits);

        expect(image).toMatchObject({ filename: "photo.jpg", contentType: "image/jpeg" });
        expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(["http://imgproxy/variant/png", "http://imgproxy/variant/jpg/background:ffffff"]);
    });

    it("returns null for a JPEG over the limit without storing it", async () => {
        mockFetch(imgproxyResponse({ byteLength: 200 }));
        const { fetcher, imagesService, cacheService } = createFetcher();

        await expect(fetcher.fetchImage(createPath(imagesService), limits)).resolves.toBeNull();
        expect(cacheService.set).not.toHaveBeenCalled();
    });

    it("returns null for a 4xx of imgproxy", async () => {
        mockFetch(imgproxyResponse({ status: 404 }));
        const { fetcher, imagesService } = createFetcher();

        await expect(fetcher.fetchImage(createPath(imagesService), limits)).resolves.toBeNull();
    });

    it.each([500, 429])("throws a MailImageFetchError for a %i of imgproxy", async (status) => {
        mockFetch(imgproxyResponse({ status }));
        const { fetcher, imagesService } = createFetcher();

        await expect(fetcher.fetchImage(createPath(imagesService), limits)).rejects.toThrow(MailImageFetchError);
    });

    it("throws a MailImageFetchError when imgproxy can't be reached", async () => {
        mockFetch(new TypeError("fetch failed"));
        const { fetcher, imagesService } = createFetcher();

        await expect(fetcher.fetchImage(createPath(imagesService), limits)).rejects.toThrow(MailImageFetchError);
    });

    describe("with a user, for content a client sent", () => {
        const user = { id: "user" } as CurrentUser;
        const fileInScope = { ...createFile(), scope: { domain: "main" } } as unknown as FileInterface;

        function createPreviewPath(imagesService: ImagesService) {
            return imagesService
                .createUrlTemplate({ file: fileInScope, cropArea: { focalPoint: FocalPoint.SMART } as ImageCropArea }, { previewDamUrls: true })
                .replace("$resizeWidth", "640")
                .replace("$resizeHeight", "320");
        }

        it("fetches a preview URL for a file in a scope the user has access to", async () => {
            mockFetch(imgproxyResponse());
            const { fetcher, imagesService } = createFetcher({ file: fileInScope });

            await expect(fetcher.fetchImage(createPreviewPath(imagesService), limits, { user })).resolves.toMatchObject({ filename: "photo.jpg" });
        });

        it("returns null for a preview URL without a user", async () => {
            const fetchMock = mockFetch();
            const { fetcher, imagesService } = createFetcher({ file: fileInScope });

            await expect(fetcher.fetchImage(createPreviewPath(imagesService), limits)).resolves.toBeNull();
            expect(fetchMock).not.toHaveBeenCalled();
        });

        it("returns null for a file in a scope the user has no access to, also with a hashed URL", async () => {
            const fetchMock = mockFetch();
            const { fetcher, imagesService } = createFetcher({ file: fileInScope, isScopeAllowed: false });

            await expect(fetcher.fetchImage(createPreviewPath(imagesService), limits, { user })).resolves.toBeNull();
            await expect(fetcher.fetchImage(createPath(imagesService, { file: fileInScope }), limits, { user })).resolves.toBeNull();
            expect(fetchMock).not.toHaveBeenCalled();
        });
    });
});
