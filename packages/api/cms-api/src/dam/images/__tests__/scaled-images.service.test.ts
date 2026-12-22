import { describe, expect, it } from "vitest";

import type { BlobStorageBackendService } from "../../../blob-storage/backends/blob-storage-backend.service";
import { FocalPoint } from "../../../file-utils/focal-point.enum";
import { ImgproxyBuilder } from "../../../imgproxy/imgproxy.builder";
import { Extension } from "../../../imgproxy/imgproxy.enum";
import type { ImgproxyService } from "../../../imgproxy/imgproxy.service";
import type { DamConfig } from "../../dam.config";
import type { FileInterface } from "../../files/entities/file.entity";
import type { ImageCropArea } from "../entities/image-crop-area.entity";
import { ScaledImagesService } from "../scaled-images.service";

const file = {
    id: "11111111-1111-1111-1111-111111111111",
    name: "photo.png",
    mimetype: "image/png",
    contentHash: "0123456789abcdef0123456789abcdef",
    image: { width: 4000, height: 2000, cropArea: { focalPoint: FocalPoint.SMART } },
} as FileInterface;

function createService() {
    return new ScaledImagesService(
        { filesDirectory: "files" } as DamConfig,
        { builder: () => new ImgproxyBuilder(80) } as unknown as ImgproxyService,
        { getBackendFilePathPrefix: () => "" } as unknown as BlobStorageBackendService,
    );
}

describe("ScaledImagesService.createImgproxyPath", () => {
    it("crops a smart crop area to the requested aspect ratio and resizes it in the given format", () => {
        const path = createService().createImgproxyPath(
            file,
            { cropArea: { focalPoint: FocalPoint.SMART } as ImageCropArea, focalPoint: FocalPoint.SMART, resizeWidth: 640, resizeHeight: 320 },
            Extension.JPG,
        );

        expect(path).toMatch(/^\/crop:4000:2000:sm\/resize:auto:640:0:0\/format:jpg\//);
    });

    it("crops a focus crop area at its position", () => {
        const cropArea = { focalPoint: FocalPoint.NORTHWEST, width: 50, height: 50, x: 10, y: 20 } as ImageCropArea;

        const path = createService().createImgproxyPath(
            file,
            { cropArea, focalPoint: FocalPoint.NORTHWEST, resizeWidth: 640, resizeHeight: 320 },
            Extension.PNG,
        );

        expect(path).toMatch(/^\/crop:2000:1000:nowe:400:400\/resize:auto:640:0:0\/format:png\//);
    });

    it("fills transparent areas with the given background", () => {
        const path = createService().createImgproxyPath(
            file,
            { cropArea: { focalPoint: FocalPoint.SMART } as ImageCropArea, focalPoint: FocalPoint.SMART, resizeWidth: 640, resizeHeight: 320 },
            Extension.JPG,
            { background: "ffffff" },
        );

        expect(path).toContain("/background:ffffff/");
    });

    it("throws for a file that isn't an image", () => {
        expect(() =>
            createService().createImgproxyPath(
                { ...file, image: undefined } as FileInterface,
                { cropArea: { focalPoint: FocalPoint.SMART } as ImageCropArea, focalPoint: FocalPoint.SMART, resizeWidth: 640, resizeHeight: 320 },
                Extension.PNG,
            ),
        ).toThrow("not an image");
    });
});
