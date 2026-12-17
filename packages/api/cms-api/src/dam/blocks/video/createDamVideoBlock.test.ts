import { validate, validateSync } from "class-validator";
import { describe, expect, it } from "vitest";

import { transformToBlockSave } from "../../../blocks/block.js";
import { BlockMigration } from "../../../blocks/migrations/BlockMigration.js";
import type { BlockMigrationInterface } from "../../../blocks/migrations/types.js";
import { typeSafeBlockMigrationPipe } from "../../../blocks/migrations/typeSafeBlockMigrationPipe.js";
import { createDamVideoBlock, DamVideoBlock } from "./createDamVideoBlock.js";

class AddLoopMigration
    extends BlockMigration<(from: { damFileId?: string }) => { damFileId?: string; loop: boolean }>
    implements BlockMigrationInterface
{
    public readonly toVersion = 1;

    protected migrate(props: { damFileId?: string }) {
        return { ...props, loop: true };
    }
}

interface ExportedBlockData {
    damFileId?: string;
    autoplay?: boolean;
    showControls?: boolean;
    loop?: boolean;
    previewImage: unknown;
}

class RemoveControlsAndPreviewImageMigration
    extends BlockMigration<(from: ExportedBlockData) => { damFileId?: string }>
    implements BlockMigrationInterface
{
    public readonly toVersion = 1;

    protected migrate({ damFileId }: ExportedBlockData) {
        return { damFileId };
    }
}

const damFileId = "0a3a4f9c-1b19-4f7e-bd0a-8e0b6b1a2c3d";
const noControls = { autoplay: null, showControls: null, loop: null, isDecorative: null };
const emptyPreviewImageInput = { damFileId: null, cropArea: null };
const emptyPreviewImage = { ...emptyPreviewImageInput, $$coreVersion: 1 };

describe("createDamVideoBlock", () => {
    it("should support controls and preview image by default", () => {
        expect(DamVideoBlock.name).toBe("DamVideo");
        expect(DamVideoBlock.blockMeta.fields.map((field) => field.name)).toEqual([
            "autoplay",
            "showControls",
            "loop",
            "isDecorative",
            "previewImage",
            "damFile",
        ]);
        expect(DamVideoBlock.blockInputMeta.fields.map((field) => field.name)).toEqual([
            "autoplay",
            "showControls",
            "loop",
            "isDecorative",
            "previewImage",
            "damFileId",
        ]);
    });

    it("should leave out the preview image when it isn't supported", () => {
        const block = createDamVideoBlock({ previewImage: false }, "VideoWithoutPreviewImage");

        expect(block.blockMeta.fields.map((field) => field.name)).toEqual(["autoplay", "showControls", "loop", "isDecorative", "damFile"]);
        expect(block.blockInputMeta.fields.map((field) => field.name)).toEqual(["autoplay", "showControls", "loop", "isDecorative", "damFileId"]);
    });

    it("should leave out the controls when they aren't supported", () => {
        const block = createDamVideoBlock({ controls: false }, "VideoWithoutControls");

        expect(block.blockMeta.fields.map((field) => field.name)).toEqual(["previewImage", "damFile"]);
        expect(block.blockInputMeta.fields.map((field) => field.name)).toEqual(["previewImage", "damFileId"]);
    });

    it("should leave out everything but the file when nothing is supported", () => {
        const block = createDamVideoBlock({ controls: false, previewImage: false }, "FileOnlyVideo");

        expect(block.blockMeta.fields.map((field) => field.name)).toEqual(["damFile"]);
        expect(block.blockInputMeta.fields.map((field) => field.name)).toEqual(["damFileId"]);
    });

    it("should store only the supported options", () => {
        const block = createDamVideoBlock({ controls: false, previewImage: false }, "StoringFileOnlyVideo");
        const input = block.blockInputFactory({
            damFileId,
            autoplay: true,
            showControls: true,
            loop: true,
            isDecorative: true,
            previewImage: emptyPreviewImageInput,
        });

        expect(transformToBlockSave(input.transformToBlockData())).toEqual({ damFileId, $$vendorVersion: 1, $$coreVersion: 1 });
    });

    it("should reject input for a disabled option", async () => {
        const block = createDamVideoBlock({ controls: false, previewImage: false }, "ValidatingFileOnlyVideo");
        const input = block.blockInputFactory({
            damFileId,
            autoplay: true,
            showControls: true,
            loop: true,
            isDecorative: true,
            previewImage: emptyPreviewImageInput,
        });

        const errors = await validate(input, { whitelist: true, forbidNonWhitelisted: true });

        expect(errors.map((error) => error.property)).toEqual(["autoplay", "showControls", "loop", "isDecorative", "previewImage"]);
    });

    it("should accept input for the enabled options", async () => {
        const block = createDamVideoBlock({}, "ValidatingFullVideo");
        const input = block.blockInputFactory({
            damFileId,
            autoplay: true,
            showControls: true,
            loop: true,
            isDecorative: true,
            previewImage: emptyPreviewImageInput,
        });

        expect(await validate(input, { whitelist: true, forbidNonWhitelisted: true })).toEqual([]);
    });

    it("should create input for a block without a preview image", () => {
        const block = createDamVideoBlock({ previewImage: false }, "InputWithoutPreviewImage");
        const input = block.blockInputFactory({ damFileId, autoplay: true, showControls: null, loop: null });

        expect(transformToBlockSave(input.transformToBlockData())).toEqual({
            damFileId,
            autoplay: true,
            showControls: null,
            loop: null,
            isDecorative: null,
            $$vendorVersion: 1,
            $$coreVersion: 1,
        });
    });

    it("should create input for a block that supports nothing but the file", () => {
        const block = createDamVideoBlock({ controls: false, previewImage: false }, "InputWithFileOnly");
        const input = block.blockInputFactory({ damFileId });

        expect(transformToBlockSave(input.transformToBlockData())).toEqual({ damFileId, $$vendorVersion: 1, $$coreVersion: 1 });
    });

    it("should store the supported options", () => {
        const block = createDamVideoBlock({}, "StoringFullVideo");
        const input = block.blockInputFactory({ damFileId, autoplay: true, showControls: null, loop: null, previewImage: emptyPreviewImageInput });

        expect(transformToBlockSave(input.transformToBlockData())).toEqual({
            damFileId,
            autoplay: true,
            showControls: null,
            loop: null,
            isDecorative: null,
            previewImage: emptyPreviewImage,
            $$vendorVersion: 1,
            $$coreVersion: 1,
        });
    });

    it("should require a preview image in the input when it is supported", () => {
        const block = createDamVideoBlock({}, "InputRequiringPreviewImage");

        const errors = validateSync(block.blockInputFactory({ damFileId, ...noControls }));

        expect(errors.map((error) => error.property)).toEqual(["previewImage"]);
    });
});

describe("createDamVideoBlock preview image default", () => {
    it("should default a missing preview image to an empty one", () => {
        const block = createDamVideoBlock({}, "DefaultingPreviewImage");
        const data = block.blockDataFactory({ damFileId, autoplay: true, $$vendorVersion: 1 });

        expect(data.previewImage?.constructor.name).toBe("PixelImageBlockData");
        expect(data.childBlocksInfo().map((child) => child.name)).toEqual(["PixelImage"]);
        expect(transformToBlockSave(data)).toEqual({
            damFileId,
            autoplay: true,
            showControls: null,
            loop: null,
            isDecorative: null,
            previewImage: emptyPreviewImage,
            $$vendorVersion: 1,
            $$coreVersion: 1,
        });
    });

    it("should default a preview image of content that is past the block's migrations", () => {
        // Content stored while the preview image wasn't supported: no migration reaches it, because its
        // version is already the block's latest.
        const block = createDamVideoBlock({}, { name: "DefaultingPastMigrations", migrate: { version: 1, migrations: [AddLoopMigration] } });
        const data = block.blockDataFactory({ damFileId, autoplay: true, $$version: 1, $$vendorVersion: 1 });

        expect(data.previewImage?.constructor.name).toBe("PixelImageBlockData");
        expect(transformToBlockSave(data)).toEqual({
            damFileId,
            autoplay: true,
            showControls: null,
            loop: null,
            isDecorative: null,
            previewImage: emptyPreviewImage,
            $$version: 1,
            $$vendorVersion: 1,
            $$coreVersion: 1,
        });
    });

    it("should keep a stored preview image", () => {
        const block = createDamVideoBlock({}, "KeepingPreviewImage");

        expect(transformToBlockSave(block.blockDataFactory({ damFileId, previewImage: { damFileId }, $$vendorVersion: 1 }))).toEqual({
            damFileId,
            ...noControls,
            previewImage: { damFileId, cropArea: null, $$coreVersion: 1 },
            $$vendorVersion: 1,
            $$coreVersion: 1,
        });
    });

    it("should not add a preview image to a block that doesn't support one", () => {
        const block = createDamVideoBlock({ previewImage: false }, "NoDefaultWithoutSupport");

        expect(transformToBlockSave(block.blockDataFactory({ damFileId, autoplay: true, $$vendorVersion: 1 }))).toEqual({
            damFileId,
            autoplay: true,
            showControls: null,
            loop: null,
            isDecorative: null,
            $$vendorVersion: 1,
            $$coreVersion: 1,
        });
    });

    it("should default the preview image only once", () => {
        const block = createDamVideoBlock({}, "DefaultingOnlyOnce");
        const once = transformToBlockSave(block.blockDataFactory({ damFileId }));

        expect(transformToBlockSave(block.blockDataFactory(once))).toEqual(once);
    });
});

describe("createDamVideoBlock migrations", () => {
    it("should add a preview image to data from before the exported block had one", () => {
        expect(transformToBlockSave(DamVideoBlock.blockDataFactory({ damFileId }))).toEqual({
            damFileId,
            ...noControls,
            previewImage: emptyPreviewImage,
            $$vendorVersion: 1,
            $$coreVersion: 1,
        });
    });

    it("should move the version of data saved before the migration moved into the vendor chain", () => {
        const previewImage = { damFile: { id: damFileId } };

        expect(transformToBlockSave(DamVideoBlock.blockDataFactory({ damFileId, previewImage, $$version: 1 }))).toEqual({
            damFileId,
            ...noControls,
            previewImage: { ...previewImage, ...emptyPreviewImage },
            $$vendorVersion: 1,
            $$coreVersion: 1,
        });
    });

    it("should carry the exported block's vendor migrations in a block created by the factory", () => {
        const block = createDamVideoBlock({ controls: false }, "VendorMigratedVideo");

        expect(transformToBlockSave(block.blockDataFactory({ damFileId }))).toEqual({
            damFileId,
            previewImage: emptyPreviewImage,
            $$vendorVersion: 1,
            $$coreVersion: 1,
        });
    });

    it("should apply migrations passed to the factory", () => {
        const block = createDamVideoBlock(
            { controls: false, previewImage: false },
            { name: "MigratedVideo", migrate: { version: 1, migrations: typeSafeBlockMigrationPipe([AddLoopMigration]) } },
        );

        expect(transformToBlockSave(block.blockDataFactory({ damFileId, $$vendorVersion: 1 }))).toEqual({
            damFileId,
            loop: true,
            $$version: 1,
            $$vendorVersion: 1,
            $$coreVersion: 1,
        });
    });

    describe("replacing the exported block with one created by the factory", () => {
        const block = createDamVideoBlock(
            { controls: false, previewImage: false },
            {
                name: "ReplacingVideo",
                migrate: { version: 1, migrations: typeSafeBlockMigrationPipe([RemoveControlsAndPreviewImageMigration]) },
            },
        );
        const options = { autoplay: true, showControls: false, loop: true };

        it.each([
            ["from before the preview image", { damFileId, ...options }],
            ["saved before the migration moved into the vendor chain", { damFileId, ...options, previewImage: {}, $$version: 1 }],
            ["saved with the vendor chain", { damFileId, ...options, previewImage: {}, $$vendorVersion: 1 }],
        ])("should remove the unsupported options from content %s", (_, data) => {
            const saved = transformToBlockSave(block.blockDataFactory(data));

            expect(saved).toEqual({ damFileId, $$version: 1, $$vendorVersion: 1, $$coreVersion: 1 });
        });
    });
});
