import { validate } from "class-validator";
import { describe, expect, it } from "vitest";

import { VimeoVideoBlock } from "./vimeo-video.block.js";
import { YouTubeVideoBlock } from "./YouTubeVideoBlock/you-tube-video.block.js";

const playbackOptions = { autoplay: true, showControls: false, loop: true, isDecorative: true };
const previewImage = { damFileId: null, cropArea: null };

describe("BaseVideoBlockInput", () => {
    it.each([
        ["YouTubeVideoBlock", YouTubeVideoBlock.blockInputFactory({ youtubeIdentifier: "dQw4w9WgXcQ", ...playbackOptions, previewImage })],
        ["VimeoVideoBlock", VimeoVideoBlock.blockInputFactory({ vimeoIdentifier: "76979871", ...playbackOptions, previewImage })],
    ])("should accept the playback options of %s", async (_, input) => {
        expect(await validate(input, { whitelist: true, forbidNonWhitelisted: true })).toEqual([]);
    });
});
