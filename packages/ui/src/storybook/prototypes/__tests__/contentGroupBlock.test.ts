import { expect, it } from "vitest";

import { columnCount, columnLayouts } from "../cmsPrototype/columnsBlock";
import {
    changeGroupBackground,
    createContentGroupFields,
    groupSummary,
    hasGroupMedia,
    isInverted,
    validateContentGroup,
} from "../cmsPrototype/contentGroupBlock";

const group = (fields: Record<string, string>) => ({ ...createContentGroupFields(), ...fields });

it("shows the blocks inverted on dark backgrounds and on media", () => {
    expect(isInverted(group({}))).toBe(false);
    expect(isInverted(group({ backgroundColor: "background4" }))).toBe(true);
    expect(isInverted(group({ backgroundColor: "media", "media.image.damFileId": "home-stage" }))).toBe(true);
});

it("darkens media only when choosing it the first time", () => {
    expect(changeGroupBackground(group({}), "media").overlay).toBe("50");
    expect(changeGroupBackground(group({ "media.image.damFileId": "home-stage" }), "media").overlay).toBe("0");
    expect(changeGroupBackground(group({}), "background2").overlay).toBe("0");
});

it("falls back to a light background without media", () => {
    const fields = group({ backgroundColor: "media" });
    expect(hasGroupMedia(fields)).toBe(false);
    expect(isInverted(fields)).toBe(false);
    expect(groupSummary(fields)).toContain("nothing chosen yet");
});

it("checks the media only while it is the background", () => {
    const wrong = { "media.activeType": "youTubeVideo", "media.youTubeVideo.youtubeIdentifier": "wrong" };
    expect(validateContentGroup(group(wrong))).toEqual({});
    expect(Object.keys(validateContentGroup(group({ ...wrong, backgroundColor: "media" })))).toEqual(["media.youTubeVideo.youtubeIdentifier"]);
    expect(Object.keys(validateContentGroup(group({ anchorName: "open source" })))).toEqual(["anchorName"]);
});

it("has twelve column layouts that fill the 24 columns of the grid", () => {
    expect(columnLayouts).toHaveLength(12);
    expect(columnLayouts.filter(({ value }) => columnCount(value) === 1)).toHaveLength(4);
    for (const { tracks } of columnLayouts) {
        expect(tracks.reduce((sum, track) => sum + track, 0)).toBe(24);
    }
});
