import { Readable } from "node:stream";
import { buffer } from "node:stream/consumers";

import { Inject, Injectable, Logger } from "@nestjs/common";

import { ScaledImagesCacheService } from "../blob-storage/cache/scaled-images-cache.service";
import { DamConfig } from "../dam/dam.config";
import { DAM_CONFIG } from "../dam/dam.constants";
import { FileInterface } from "../dam/files/entities/file.entity";
import { FilesService } from "../dam/files/files.service";
import { ImagesService } from "../dam/images/images.service";
import { ScaledImagesService } from "../dam/images/scaled-images.service";
import { DamScopeAccessControlService } from "../dam/scope-access-control.service";
import { FocalPoint } from "../file-utils/focal-point.enum";
import { getBasicImageExtension } from "../file-utils/images.util";
import { Extension } from "../imgproxy/imgproxy.enum";
import { ImgproxyService } from "../imgproxy/imgproxy.service";
import { CurrentUser } from "../user-permissions/dto/current-user";
import { MailImage, MailImageFetchError } from "./mail-image";
import { MailImageLimits } from "./mail-images.config";

interface DamImageUrlParams {
    /** Missing for a preview URL, which the API only serves to a user with access to the file's scope. */
    hash?: string;
    contentHash?: string;
    fileId: string;
    focalPoint: FocalPoint;
    cropWidth?: number;
    cropHeight?: number;
    cropX?: number;
    cropY?: number;
    resizeWidth: number;
    resizeHeight: number;
    filename: string;
}

const CONTENT_TYPE_BY_EXTENSION: Partial<Record<Extension, string>> = {
    [Extension.JPG]: "image/jpeg",
    [Extension.PNG]: "image/png",
    [Extension.GIF]: "image/gif",
};

/**
 * Creates the DAM image variant that a URL of the image route (`/<basePath>/images/<hash>/…`) names, like the route itself, but in the
 * file's basic format (JPEG, PNG or GIF): many mail clients can't show WebP or AVIF.
 */
@Injectable()
export class DamMailImageFetcherService {
    private readonly logger = new Logger(DamMailImageFetcherService.name);

    constructor(
        @Inject(DAM_CONFIG) private readonly damConfig: DamConfig,
        private readonly filesService: FilesService,
        private readonly imagesService: ImagesService,
        private readonly scaledImagesService: ScaledImagesService,
        private readonly scaledImagesCacheService: ScaledImagesCacheService,
        private readonly imgproxyService: ImgproxyService,
        private readonly scopeAccessControl: DamScopeAccessControlService,
    ) {}

    get imagesPath(): string {
        return `/${this.damConfig.basePath}/images/`;
    }

    /**
     * With `user`, for content that a client sent, e.g. a preview: the file must be in a scope the user has access to, like in the
     * preview route, which also serves URLs without a hash and files with an invalid license.
     *
     * `null` when the URL names no image the route would serve, or the image is over `limits.maxBytesPerImage`: the next mail would get
     * the same answer. A failure that may be gone for the next mail throws `MailImageFetchError`.
     */
    async fetchImage(path: string, limits: MailImageLimits, { user }: { user?: CurrentUser } = {}): Promise<MailImage | null> {
        const params = this.parsePath(path);
        const isValidUrl = params && (params.hash !== undefined ? this.isValidHash(params) : user !== undefined);
        if (!params || !isValidUrl || !this.damConfig.allowedImageSizes.includes(params.resizeWidth)) {
            this.logger.warn(`${path} is not a valid DAM image URL.`);
            return null;
        }

        const file = await this.filesService.findOneById(params.fileId);
        if (!file?.image || (params.contentHash && file.contentHash !== params.contentHash)) {
            return null;
        }
        if (user ? file.scope !== undefined && !this.scopeAccessControl.isAllowed(user, file.scope) : this.filesService.hasInvalidLicense(file)) {
            return null;
        }

        const format = getBasicImageExtension(file.mimetype);
        const image = await this.fetchVariant(file, params, format, limits);
        if (image || format !== Extension.PNG) {
            return image;
        }

        // A photo stored as PNG barely shrinks when it's resized, because PNG is lossless. Only a PNG over the limit is re-encoded:
        // converting every PNG would put logos and icons on a white box and blur their sharp edges.
        return this.fetchVariant(file, params, Extension.JPG, limits, { background: "ffffff" });
    }

    private async fetchVariant(
        file: FileInterface,
        params: DamImageUrlParams,
        format: Extension,
        limits: MailImageLimits,
        { background }: { background?: string } = {},
    ): Promise<MailImage | null> {
        const what = `the ${format} variant of DAM file ${file.id}`;
        const path = this.scaledImagesService.createImgproxyPath(
            file,
            {
                cropArea: { focalPoint: params.focalPoint, width: params.cropWidth, height: params.cropHeight, x: params.cropX, y: params.cropY },
                focalPoint: params.focalPoint,
                resizeWidth: params.resizeWidth,
                resizeHeight: params.resizeHeight,
            },
            format,
            { background },
        );

        const content = await this.readVariant(what, file, path, limits);
        if (!content) {
            return null;
        }
        if (content.byteLength > limits.maxBytesPerImage) {
            this.logger.warn(`${what} is ${content.byteLength} bytes, over the limit of ${limits.maxBytesPerImage} bytes.`);
            return null;
        }

        return {
            buffer: content,
            filename: `${file.name.replace(/\.[^./]*$/, "")}.${format}`,
            contentType: CONTENT_TYPE_BY_EXTENSION[format] ?? "application/octet-stream",
        };
    }

    // From the scaled images cache that the image route shares, or else from imgproxy, storing it in the cache afterwards.
    private async readVariant(what: string, file: FileInterface, path: string, limits: MailImageLimits): Promise<Buffer | null> {
        const cached = await this.scaledImagesCacheService.get(file.contentHash, path);
        if (cached) {
            return buffer(cached.file);
        }

        let response: Response;
        try {
            response = await fetch(this.imgproxyService.getSignedUrl(path), { signal: AbortSignal.timeout(limits.fetchTimeoutMs) });
        } catch (error) {
            throw new MailImageFetchError(what, error instanceof Error ? error.message : String(error));
        }

        const declaredByteLength = Number(response.headers.get("content-length"));
        if (!response.ok || declaredByteLength > limits.maxBytesPerImage) {
            // Released, or the connection stays taken until the unread body is garbage-collected.
            await response.body?.cancel().catch(() => undefined);
            if (response.status >= 500 || response.status === 408 || response.status === 429) {
                throw new MailImageFetchError(what, `status ${response.status}`);
            }
            if (response.ok) {
                this.logger.warn(`${what} is ${declaredByteLength} bytes, over the limit of ${limits.maxBytesPerImage} bytes.`);
            }
            return null;
        }

        let content: Buffer;
        try {
            content = Buffer.from(await response.arrayBuffer());
        } catch (error) {
            throw new MailImageFetchError(what, error instanceof Error ? error.message : String(error));
        }

        try {
            await this.scaledImagesCacheService.set(file.contentHash, path, {
                file: Readable.from(content),
                metaData: { size: content.byteLength, contentType: response.headers.get("content-type") ?? "application/octet-stream" },
            });
        } catch (error) {
            this.logger.warn(`Storing ${what} in the scaled images cache failed: ${String(error)}`);
        }
        return content;
    }

    private parsePath(path: string): DamImageUrlParams | undefined {
        if (!path.startsWith(this.imagesPath)) {
            return undefined;
        }
        const match = path
            .slice(this.imagesPath.length)
            .match(/^(?:preview|([0-9a-f]{40}))(?:\/([0-9a-f]{32}))?\/([0-9a-f-]{36})\/crop:([^/]+)\/resize:(\d+):(\d+)\/([^/?#]+)$/);
        if (!match) {
            return undefined;
        }
        const [, hash, contentHash, fileId, crop, resizeWidth, resizeHeight, filename] = match;
        const cropParts = crop.split(":");
        const focalPoint = (cropParts.length === 1 ? cropParts[0] : cropParts[2]) as FocalPoint;
        if (!Object.values(FocalPoint).includes(focalPoint)) {
            return undefined;
        }
        const cropValues =
            cropParts.length === 5
                ? { cropWidth: Number(cropParts[0]), cropHeight: Number(cropParts[1]), cropX: Number(cropParts[3]), cropY: Number(cropParts[4]) }
                : {};
        if (focalPoint !== FocalPoint.SMART && cropParts.length !== 5) {
            return undefined;
        }

        return {
            hash,
            contentHash,
            fileId,
            focalPoint,
            ...cropValues,
            resizeWidth: Number(resizeWidth),
            resizeHeight: Number(resizeHeight),
            filename,
        };
    }

    private isValidHash({ hash, fileId, filename, focalPoint, cropWidth, cropHeight, cropX, cropY }: DamImageUrlParams): boolean {
        return hash === this.imagesService.createHash({ fileId, filename, focalPoint, cropWidth, cropHeight, cropX, cropY });
    }
}
