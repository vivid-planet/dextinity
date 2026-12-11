import { describe, expect, it } from "vitest";

import { createDamVideoBlock, type DamVideoBlockState } from "./createDamVideoBlock";

const videoDamFile = {
    id: "video-1",
    name: "video.mp4",
    size: 1000,
    mimetype: "video/mp4",
    contentHash: "video-hash",
    title: null,
    altText: null,
    aiContentType: null,
    archived: false,
    scope: null,
    fileUrl: "https://example.com/video.mp4",
    captions: null,
};

const previewImageDamFile = {
    id: "image-1",
    name: "preview.png",
    size: 100,
    mimetype: "image/png",
    contentHash: "image-hash",
    title: null,
    altText: null,
    aiContentType: null,
    archived: false,
    scope: null,
    image: null,
    fileUrl: "https://example.com/preview.png",
};

const videoSettings = { autoplay: null, loop: null, showControls: null, isDecorative: null };

const createState = (state: Partial<DamVideoBlockState> = {}): DamVideoBlockState => ({
    damFile: null,
    ...videoSettings,
    previewImage: { damFile: null, cropArea: null },
    ...state,
});

describe("createDamVideoBlock", () => {
    it("should create a block named DamVideo", () => {
        expect(createDamVideoBlock().name).toBe("DamVideo");
    });

    it("should allow setting the name", () => {
        expect(createDamVideoBlock({ name: "TeaserVideo" }).name).toBe("TeaserVideo");
    });

    it("should allow overriding the tags", () => {
        expect(createDamVideoBlock({ tags: ["Movie"] }).tags).toEqual(["Movie"]);
    });

    it("should allow overriding the block", () => {
        const block = createDamVideoBlock({}, (block) => ({ ...block, name: "MyCustomDamVideo" }));

        expect(block.name).toBe("MyCustomDamVideo");
    });

    describe("dependencies", () => {
        it("should return the video file and the preview image", () => {
            const block = createDamVideoBlock();

            expect(
                block.dependencies?.(createState({ damFile: videoDamFile, previewImage: { damFile: previewImageDamFile, cropArea: null } })),
            ).toEqual([
                { targetGraphqlObjectType: "DamFile", id: "video-1", data: { damFile: videoDamFile } },
                { targetGraphqlObjectType: "DamFile", id: "image-1", data: { damFile: previewImageDamFile } },
            ]);
        });

        it("should return the preview image even when no video file is set", () => {
            const block = createDamVideoBlock();

            expect(block.dependencies?.(createState({ previewImage: { damFile: previewImageDamFile, cropArea: null } }))).toEqual([
                { targetGraphqlObjectType: "DamFile", id: "image-1", data: { damFile: previewImageDamFile } },
            ]);
        });

        it("should return no dependencies for an empty block", () => {
            const block = createDamVideoBlock();

            expect(block.dependencies?.(createState())).toEqual([]);
        });
    });

    describe("when the API block doesn't support a preview image", () => {
        const block = createDamVideoBlock({ name: "TeaserVideo", controls: false, previewImage: false });
        const storedInput = { damFileId: "video-1" } as unknown as Parameters<typeof block.input2State>[0];
        const storedOutput = { damFileId: "video-1" } as unknown as Parameters<typeof block.output2State>[0];

        it("should have no preview image in its state", () => {
            expect(block.defaultValues()).not.toHaveProperty("previewImage");
            expect(block.input2State(storedInput)).not.toHaveProperty("previewImage");
        });

        it("should create a preview state", () => {
            const state = block.input2State(storedInput);

            expect(() =>
                block.createPreviewState(state, { apiUrl: "https://example.com", damBasePath: "dam" } as unknown as Parameters<
                    typeof block.createPreviewState
                >[1]),
            ).not.toThrow();
        });

        it("should send neither the controls nor the preview image to the API", () => {
            const state = block.input2State({ ...storedInput, autoplay: true, loop: true, showControls: true });

            expect(block.state2Output(state)).toEqual({ damFileId: null });
        });

        it("should return only the video file as dependency", () => {
            expect(block.dependencies?.(block.input2State(storedInput))).toEqual([]);
        });

        it("should create state from output without querying the preview image", async () => {
            const apolloClient = { query: async () => ({ data: { damFile: videoDamFile } }) };
            const context = { apolloClient } as unknown as Parameters<typeof block.output2State>[1];

            await expect(block.output2State(storedOutput, context)).resolves.not.toHaveProperty("previewImage");
        });

        it("should replace the video file without a preview image", () => {
            expect(
                block.replaceDependenciesInOutput(storedOutput, [{ type: "DamFile", originalId: "video-1", replaceWithId: "video-2" }]),
            ).toMatchObject({ damFileId: "video-2" });
        });
    });

    describe("state2Output", () => {
        const state = createState({ damFile: videoDamFile, autoplay: true, loop: false, showControls: false, isDecorative: true });

        it("should send all options by default", () => {
            expect(createDamVideoBlock().state2Output(state)).toEqual({
                damFileId: "video-1",
                previewImage: { damFileId: null, cropArea: null },
                autoplay: true,
                loop: false,
                showControls: false,
                isDecorative: true,
            });
        });

        it("should leave out a disabled option", () => {
            expect(createDamVideoBlock({ name: "VideoWithoutControls", controls: false }).state2Output(state)).toEqual({
                damFileId: "video-1",
                previewImage: { damFileId: null, cropArea: null },
            });
            expect(createDamVideoBlock({ name: "VideoWithoutPreviewImage", previewImage: false }).state2Output(state)).toEqual({
                damFileId: "video-1",
                autoplay: true,
                loop: false,
                showControls: false,
                isDecorative: true,
            });
        });
    });

    describe("replaceDependenciesInOutput", () => {
        it("should replace the video file and the preview image file", () => {
            const block = createDamVideoBlock();

            expect(
                block.replaceDependenciesInOutput(
                    { ...videoSettings, damFileId: "video-1", previewImage: { damFileId: "image-1", cropArea: null } },
                    [
                        { type: "DamFile", originalId: "video-1", replaceWithId: "video-2" },
                        { type: "DamFile", originalId: "image-1", replaceWithId: "image-2" },
                    ],
                ),
            ).toEqual({ ...videoSettings, damFileId: "video-2", previewImage: { damFileId: "image-2", cropArea: null } });
        });

        it("should keep ids without a replacement", () => {
            const block = createDamVideoBlock();

            expect(
                block.replaceDependenciesInOutput(
                    { ...videoSettings, damFileId: "video-1", previewImage: { damFileId: "image-1", cropArea: null } },
                    [{ type: "DamFile", originalId: "image-1", replaceWithId: "image-2" }],
                ),
            ).toEqual({ ...videoSettings, damFileId: "video-1", previewImage: { damFileId: "image-2", cropArea: null } });
        });
    });
});
