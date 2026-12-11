import { Expose, Transform } from "class-transformer";
import { IsBoolean, IsUUID } from "class-validator";

import {
    type Block,
    BlockData,
    type BlockDataInterface,
    type BlockIndexData,
    BlockInput,
    type BlockMetaField,
    BlockMetaFieldKind,
    createBlock,
    type ExtractBlockInput,
    isBlockDataInterface,
    type SimpleBlockInputInterface,
} from "../../../blocks/block.js";
import { ChildBlock } from "../../../blocks/decorators/child-block.js";
import { ChildBlockInput } from "../../../blocks/decorators/child-block-input.js";
import { AnnotationBlockMeta, BlockField } from "../../../blocks/decorators/field.js";
import type { BlockFactoryNameOrOptions } from "../../../blocks/factories/types.js";
import type { MigrateVendorOptions } from "../../../blocks/migrations/types.js";
import { typeSafeBlockMigrationPipe } from "../../../blocks/migrations/typeSafeBlockMigrationPipe.js";
import { IsNullable } from "../../../common/validators/is-nullable.js";
import { DamFileAiContentType } from "../../files/entities/ai-content-type.enum.js";
import { FILE_ENTITY } from "../../files/entities/file.entity.js";
import { PixelImageBlock } from "../pixel-image.block.js";
import { DamVideoBlockTransformerService } from "./dam-video-block-transformer.service.js";
import { AddPreviewImageMigration } from "./migrations/1-add-preview-image.migration.js";

/**
 * What the block stores besides the video file itself. Disable anything the site implementation doesn't use.
 * A disabled option is neither part of the block's data nor of its input.
 */
interface CreateDamVideoBlockOptions {
    /**
     * The playback options autoplay, loop, show controls and decorative. Bundled because they depend on each other
     * (a video with neither autoplay nor controls can't be played, a video with controls can't be decorative), so
     * they're all offered or none.
     * @default true
     */
    controls?: boolean;
    /**
     * The poster image shown before playback.
     * @default true
     */
    previewImage?: boolean;
}

export interface DamVideoBlockDataInterface extends BlockDataInterface {
    damFileId: string | null;
    autoplay?: boolean | null;
    showControls?: boolean | null;
    loop?: boolean | null;
    isDecorative?: boolean | null;
    previewImage?: BlockDataInterface;
}

interface DamVideoBlockInputInterface extends SimpleBlockInputInterface {
    damFileId: string | null;
    autoplay?: boolean | null;
    showControls?: boolean | null;
    loop?: boolean | null;
    isDecorative?: boolean | null;
    previewImage?: ExtractBlockInput<typeof PixelImageBlock>;
}

const migrateVendor: MigrateVendorOptions = {
    version: 1,
    migrations: typeSafeBlockMigrationPipe([AddPreviewImageMigration]),
    // The migration counted in the block's version before it moved into the vendor chain
    legacyVersions: 1,
};

export function createDamVideoBlock(
    { controls: supportsControls = true, previewImage: supportsPreviewImage = true }: CreateDamVideoBlockOptions,
    nameOrOptions: BlockFactoryNameOrOptions,
): Block<DamVideoBlockDataInterface, DamVideoBlockInputInterface> {
    const name = typeof nameOrOptions === "string" ? nameOrOptions : nameOrOptions.name;
    const migrate = typeof nameOrOptions === "string" ? undefined : nameOrOptions.migrate;

    class DamVideoBlockData extends BlockData {
        damFileId: string | null = null;

        autoplay?: boolean | null;

        showControls?: boolean | null;

        loop?: boolean | null;

        isDecorative?: boolean | null;

        previewImage?: BlockDataInterface;

        async transformToPlain() {
            return DamVideoBlockTransformerService;
        }

        indexData(): BlockIndexData {
            if (!this.damFileId) {
                return {};
            }

            return {
                dependencies: [
                    {
                        targetEntityName: FILE_ENTITY,
                        id: this.damFileId,
                    },
                ],
            };
        }
    }

    class DamVideoBlockInput extends BlockInput {
        autoplay?: boolean | null;

        showControls?: boolean | null;

        loop?: boolean | null;

        isDecorative?: boolean | null;

        previewImage?: ExtractBlockInput<typeof PixelImageBlock>;

        @IsNullable()
        @IsUUID()
        damFileId: string | null;

        transformToBlockData(): BlockDataInterface {
            const data = new DamVideoBlockData();

            data.damFileId = this.damFileId;

            if (supportsControls) {
                data.autoplay = this.autoplay;
                data.showControls = this.showControls;
                data.loop = this.loop;
                data.isDecorative = this.isDecorative;
            }

            if (supportsPreviewImage) {
                data.previewImage = this.previewImage?.transformToBlockData();
            }

            return data;
        }
    }

    // Applied imperatively, so that a disabled option has no field at all: it is absent from the block meta, and
    // the whitelist validation rejects input for it. The order they are applied in is the order of the block meta.
    if (supportsControls) {
        for (const field of ["autoplay", "showControls", "loop", "isDecorative"]) {
            BlockField({ type: "boolean", nullable: true })(DamVideoBlockData.prototype, field);

            BlockField({ type: "boolean", nullable: true })(DamVideoBlockInput.prototype, field);
            IsBoolean()(DamVideoBlockInput.prototype, field);
            IsNullable()(DamVideoBlockInput.prototype, field);
        }
    }

    if (supportsPreviewImage) {
        ChildBlock(PixelImageBlock)(DamVideoBlockData.prototype, "previewImage");
        ChildBlockInput(PixelImageBlock)(DamVideoBlockInput.prototype, "previewImage");

        // Default a missing preview image to an empty one, so content that was stored before the block had
        // one loads as a child block. `Expose` is what makes the transform run when the stored data has no
        // preview image at all, `ChildBlock` alone leaves it undefined.
        Expose()(DamVideoBlockData.prototype, "previewImage");
        Transform(({ value }) => (isBlockDataInterface(value) ? value : PixelImageBlock.blockDataFactory(value ?? {})), { toClassOnly: true })(
            DamVideoBlockData.prototype,
            "previewImage",
        );
    }

    class Meta extends AnnotationBlockMeta {
        get fields(): BlockMetaField[] {
            return [
                ...super.fields,
                {
                    name: "damFile",
                    kind: BlockMetaFieldKind.NestedObject,
                    nullable: true,
                    object: {
                        fields: [
                            {
                                name: "id",
                                kind: BlockMetaFieldKind.String,
                                nullable: false,
                            },
                            {
                                name: "name",
                                kind: BlockMetaFieldKind.String,
                                nullable: false,
                            },
                            {
                                name: "size",
                                kind: BlockMetaFieldKind.Number,
                                nullable: false,
                            },
                            {
                                name: "mimetype",
                                kind: BlockMetaFieldKind.String,
                                nullable: false,
                            },
                            {
                                name: "contentHash",
                                kind: BlockMetaFieldKind.String,
                                nullable: false,
                            },
                            {
                                name: "title",
                                kind: BlockMetaFieldKind.String,
                                nullable: true,
                            },
                            {
                                name: "altText",
                                kind: BlockMetaFieldKind.String,
                                nullable: true,
                            },
                            {
                                name: "aiContentType",
                                kind: BlockMetaFieldKind.Enum,
                                enum: Object.values(DamFileAiContentType),
                                nullable: true,
                            },
                            {
                                name: "archived",
                                kind: BlockMetaFieldKind.Boolean,
                                nullable: false,
                            },
                            {
                                name: "scope",
                                kind: BlockMetaFieldKind.Json,
                                nullable: true,
                            },
                            {
                                name: "fileUrl",
                                kind: BlockMetaFieldKind.String,
                                nullable: false,
                            },
                            {
                                name: "captions",
                                kind: BlockMetaFieldKind.NestedObjectList,
                                nullable: true,
                                object: {
                                    fields: [
                                        {
                                            name: "id",
                                            kind: BlockMetaFieldKind.String,
                                            nullable: false,
                                        },
                                        {
                                            name: "language",
                                            kind: BlockMetaFieldKind.String,
                                            nullable: false,
                                        },
                                        {
                                            name: "fileUrl",
                                            kind: BlockMetaFieldKind.String,
                                            nullable: false,
                                        },
                                    ],
                                },
                            },
                        ],
                    },
                },
            ];
        }
    }

    class InputMeta extends AnnotationBlockMeta {
        get fields(): BlockMetaField[] {
            return [
                ...super.fields,
                {
                    name: "damFileId",
                    kind: BlockMetaFieldKind.String,
                    nullable: true,
                },
            ];
        }
    }

    return createBlock(DamVideoBlockData, DamVideoBlockInput, {
        name,
        blockMeta: new Meta(DamVideoBlockData),
        blockInputMeta: new InputMeta(DamVideoBlockInput),
        migrate,
        migrateVendor,
    });
}

export const DamVideoBlock = createDamVideoBlock({}, "DamVideo");
