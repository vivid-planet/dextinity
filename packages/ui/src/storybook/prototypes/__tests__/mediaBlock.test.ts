import { describe, expect, it } from "vitest";

import {
    changeVideoOption,
    createMediaFields,
    mediaSummary,
    missingMedia,
    moveToVideoType,
    suggestedVideoType,
    validateMedia,
    videoOptions,
    vimeoId,
    youTubeId,
} from "../cmsPrototype/mediaBlock";

const youTube = (source: string) => ({ ...createMediaFields(), activeType: "youTubeVideo", "youTubeVideo.youtubeIdentifier": source });
const vimeo = (source: string) => ({ ...createMediaFields(), activeType: "vimeoVideo", "vimeoVideo.vimeoIdentifier": source });

describe("changeVideoOption", () => {
    it("turns autoplay on when the controls are turned off", () => {
        const { fields, reasons } = changeVideoOption(createMediaFields(), "damVideo", "showControls", false);
        expect(videoOptions(fields, "damVideo")).toMatchObject({ autoplay: true, showControls: false });
        expect(Object.keys(reasons)).toEqual(["autoplay"]);
    });

    it("shows the controls again and unmarks a decorative video when autoplay is turned off", () => {
        const withoutControls = changeVideoOption(createMediaFields(), "damVideo", "showControls", false).fields;
        const decorative = changeVideoOption(withoutControls, "damVideo", "isDecorative", true).fields;
        const { fields, reasons } = changeVideoOption(decorative, "damVideo", "autoplay", false);
        expect(videoOptions(fields, "damVideo")).toMatchObject({ autoplay: false, showControls: true, isDecorative: false });
        expect(Object.keys(reasons)).toEqual(["showControls", "isDecorative"]);
    });

    it("changes only the options of its own type", () => {
        const { fields } = changeVideoOption(createMediaFields(), "damVideo", "loop", true);
        expect(videoOptions(fields, "youTubeVideo").loop).toBe(false);
    });
});

describe("video links", () => {
    it.each([
        "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        "https://www.youtube.com/watch?list=PL123&v=dQw4w9WgXcQ&t=10",
        "https://youtu.be/dQw4w9WgXcQ?t=10",
        "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
        " dQw4w9WgXcQ ",
    ])("finds the YouTube ID in %s", (source) => {
        expect(youTubeId(source)).toBe("dQw4w9WgXcQ");
    });

    it.each([
        "https://vimeo.com/76979871",
        "https://vimeo.com/76979871/8272103f6e",
        "https://vimeo.com/showcase/7008490/video/76979871",
        "https://vimeo.com/album/7008490/video/76979871",
        "https://vimeo.com/groups/7008490/videos/76979871",
        "https://vimeo.com/channels/staffpicks/76979871",
        "https://player.vimeo.com/video/76979871?h=8272103f6e",
        "76979871",
    ])("finds the Vimeo ID in %s", (source) => {
        expect(vimeoId(source)).toBe("76979871");
    });

    it("rejects links to anything else", () => {
        expect(youTubeId("https://www.youtube.com/")).toBeNull();
        expect(vimeoId("https://vimeo.com/features")).toBeNull();
    });
});

describe("suggestedVideoType", () => {
    it("suggests the service the link belongs to", () => {
        expect(suggestedVideoType(youTube("https://vimeo.com/76979871"))).toBe("vimeoVideo");
        expect(suggestedVideoType(vimeo("https://youtu.be/dQw4w9WgXcQ"))).toBe("youTubeVideo");
        expect(suggestedVideoType(youTube("https://youtu.be/dQw4w9WgXcQ"))).toBeNull();
        expect(suggestedVideoType(youTube(""))).toBeNull();
    });

    it("moves the link with the options chosen so far", () => {
        const looping = changeVideoOption(youTube("https://vimeo.com/76979871"), "youTubeVideo", "loop", true).fields;
        const moved = moveToVideoType(looping, "youTubeVideo", "vimeoVideo");
        expect(validateMedia(moved)).toEqual({});
        expect(moved["youTubeVideo.youtubeIdentifier"]).toBe("");
        expect(videoOptions(moved, "vimeoVideo").loop).toBe(true);
        expect(mediaSummary(moved)).toBe("Vimeo · 76979871");
    });

    it("keeps the other service's preview image when the moved video has none", () => {
        const fields = { ...youTube("https://vimeo.com/76979871"), "vimeoVideo.previewImage": "home-stage" };
        expect(moveToVideoType(fields, "youTubeVideo", "vimeoVideo")["vimeoVideo.previewImage"]).toBe("home-stage");
    });
});

describe("missingMedia and validateMedia", () => {
    it("accept empty fields as unfinished, not as wrong", () => {
        expect(validateMedia(createMediaFields())).toEqual({});
        expect(missingMedia(createMediaFields())).toBe("Image missing");
        expect(validateMedia(youTube(""))).toEqual({});
        expect(missingMedia(youTube(""))).toBe("YouTube link missing");
    });

    it("know files of the asset library that weren't chosen since the page was loaded", () => {
        expect(missingMedia({ ...createMediaFields(), activeType: "damVideo", "damVideo.damFileId": "library:customer-story" })).toBeUndefined();
    });

    it("check only the shown type", () => {
        const fields = { ...youTube("nonsense"), activeType: "image", "image.damFileId": "home-stage" };
        expect(validateMedia(fields)).toEqual({});
        expect(missingMedia(fields)).toBeUndefined();
        expect(Object.keys(validateMedia(youTube("nonsense")))).toEqual(["youTubeVideo.youtubeIdentifier"]);
    });
});
