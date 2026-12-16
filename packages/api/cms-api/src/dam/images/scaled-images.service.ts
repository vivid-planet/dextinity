import { forwardRef, Inject, Injectable } from "@nestjs/common";

import { BlobStorageBackendService } from "../../blob-storage/backends/blob-storage-backend.service.js";
import { createHashedPath } from "../../blob-storage/utils/create-hashed-path.util.js";
import { FocalPoint } from "../../file-utils/focal-point.enum.js";
import { getCenteredPosition, getMaxDimensionsFromArea } from "../../file-utils/images.util.js";
import { Extension, Gravity, ResizingType } from "../../imgproxy/imgproxy.enum.js";
import { ImgproxyService } from "../../imgproxy/imgproxy.service.js";
import type { DamConfig } from "../dam.config.js";
import { DAM_CONFIG } from "../dam.constants.js";
import type { FileInterface } from "../files/entities/file.entity.js";
import { ImageParams } from "./dto/image.params.js";

@Injectable()
export class ScaledImagesService {
    constructor(
        @Inject(DAM_CONFIG) private readonly config: DamConfig,
        private readonly imgproxyService: ImgproxyService,
        @Inject(forwardRef(() => BlobStorageBackendService)) private readonly blobStorageBackendService: BlobStorageBackendService,
    ) {}

    /**
     * The imgproxy path of an image variant: the file cropped and resized as the image route's URL describes it, in the given format.
     * Also the key of the variant in `ScaledImagesCacheService`.
     */
    createImgproxyPath(
        file: FileInterface,
        { cropArea, resizeWidth, resizeHeight, focalPoint }: Pick<ImageParams, "cropArea" | "resizeWidth" | "resizeHeight" | "focalPoint">,
        format: Extension,
    ): string {
        if (!file.image) {
            throw new Error(`File ${file.id} is not an image`);
        }

        let cropWidth: number;
        let cropHeight: number;
        let cropOffsetX: number;
        let cropOffsetY: number;
        let cropGravity: Gravity;

        const aspectRatio = resizeWidth / resizeHeight;

        if (focalPoint === FocalPoint.SMART) {
            const maxDimensions = getMaxDimensionsFromArea(
                {
                    width: file.image.width,
                    height: file.image.height,
                },
                aspectRatio,
            );

            cropWidth = maxDimensions.width;
            cropHeight = maxDimensions.height;
            cropOffsetX = 0;
            cropOffsetY = 0;
            cropGravity = Gravity.SMART;
        } else {
            const maxDimensions = getMaxDimensionsFromArea(
                {
                    width: file.image.width * ((cropArea.width as number) / 100),
                    height: file.image.height * ((cropArea.height as number) / 100),
                },
                aspectRatio,
            );
            const position = getCenteredPosition(
                maxDimensions,
                {
                    width: file.image.width * ((cropArea.width as number) / 100),
                    height: file.image.height * ((cropArea.height as number) / 100),
                    x: file.image.width * ((cropArea.x as number) / 100),
                    y: file.image.height * ((cropArea.y as number) / 100),
                },
                focalPoint,
            );

            cropWidth = maxDimensions.width;
            cropHeight = maxDimensions.height;
            cropOffsetX = position.x;
            cropOffsetY = position.y;
            cropGravity = Gravity.NORTHWEST;
        }

        return this.imgproxyService
            .builder()
            .crop(cropWidth, cropHeight, cropGravity, cropOffsetX, cropOffsetY)
            .resize(ResizingType.AUTO, resizeWidth)
            .format(format)
            .generateUrl(
                `${this.blobStorageBackendService.getBackendFilePathPrefix()}${this.config.filesDirectory}/${createHashedPath(file.contentHash)}`,
            );
    }
}
