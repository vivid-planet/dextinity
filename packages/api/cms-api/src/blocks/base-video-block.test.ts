import { validate } from "class-validator";
import { describe, expect, it } from "vitest";

import { VimeoVideoBlock } from "./vimeo-video.block";
import { YouTubeVideoBlock } from "./YouTubeVideoBlock/you-tube-video.block";

describe("BaseVideoBlockInput", () => {
    it.each([
        ["YouTubeVideoBlock", YouTubeVideoBlock.blockInputFactory({ youtubeIdentifier: "dQw4w9WgXcQ", previewImage: {} })],
        ["VimeoVideoBlock", VimeoVideoBlock.blockInputFactory({ vimeoIdentifier: "76979871", previewImage: {} })],
    ])("should accept the playback options of %s", async (_, input) => {
        Object.assign(input, { autoplay: true, showControls: false, loop: true, isDecorative: true });

        expect(await validate(input, { whitelist: true, forbidNonWhitelisted: true })).toEqual([]);
    });
});
