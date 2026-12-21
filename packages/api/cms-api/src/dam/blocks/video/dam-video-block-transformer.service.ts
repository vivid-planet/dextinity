import { Injectable } from "@nestjs/common";

import type { BlockContext, BlockTransformerServiceInterface, TraversableTransformBlockResponse } from "../../../blocks/block.js";
import { DamFileAiContentType } from "../../files/entities/ai-content-type.enum.js";
import { FilesService } from "../../files/files.service.js";
import type { DamScopeInterface } from "../../types.js";
import type { DamVideoBlockDataInterface } from "./createDamVideoBlock.js";

type TransformResponse = {
    damFile?: {
        id: string;
        name: string;
        size: number;
        mimetype: string;
        contentHash: string;
        title?: string;
        altText?: string;
        aiContentType?: DamFileAiContentType;
        archived: boolean;
        scope?: DamScopeInterface;
        fileUrl: string;
    };
    autoplay?: boolean;
    loop?: boolean;
    showControls?: boolean;
    isDecorative?: boolean;
};

@Injectable()
export class DamVideoBlockTransformerService implements BlockTransformerServiceInterface<DamVideoBlockDataInterface, TransformResponse> {
    constructor(private readonly filesService: FilesService) {}

    async transformToPlain(block: DamVideoBlockDataInterface, { previewDamUrls }: BlockContext) {
        const ret: TraversableTransformBlockResponse = {
            damFile: null,
            autoplay: block.autoplay,
            loop: block.loop,
            showControls: block.showControls,
            isDecorative: block.isDecorative,
            previewImage: block.previewImage,
        };

        if (!block.damFileId) {
            return ret;
        }

        const file = await this.filesService.findOneById(block.damFileId);

        if (file && !this.filesService.isBlockedByLicense(file, { previewDamUrls })) {
            const captions = [];
            for (const caption of (await file.alternativesForThisFile.loadItems()).filter((alternative) => alternative.type === "captions")) {
                const captionFile = await caption.alternative.loadOrFail();

                if (this.filesService.isBlockedByLicense(captionFile, { previewDamUrls })) {
                    continue;
                }

                captions.push({
                    id: caption.id,
                    language: caption.language,
                    fileUrl: await this.filesService.createFileUrl(captionFile, { previewDamUrls }),
                });
            }

            ret.damFile = {
                id: file.id,
                name: file.name,
                size: file.size,
                mimetype: file.mimetype,
                contentHash: file.contentHash,
                title: file.title ?? null,
                altText: file.altText ?? null,
                aiContentType: file.aiContentType ?? null,
                archived: file.archived,
                scope: file.scope ?? null,
                fileUrl: await this.filesService.createFileUrl(file, { previewDamUrls }),
                captions: captions,
            };
        }

        return ret;
    }
}
