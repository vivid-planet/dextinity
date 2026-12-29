import type { LibraryAsset } from "./assetLibrary/assetLibraryData";
import { findImage, findVideo, takeLibraryAsset } from "./blockAssets";

// The types and fields have the names and rules of the media block in the CMS, so content and habits carry over

export type VideoType = "damVideo" | "youTubeVideo" | "vimeoVideo";
export type MediaType = "image" | VideoType;
export type VideoOption = "autoplay" | "loop" | "showControls" | "isDecorative";

type Fields = Record<string, string>;

export const mediaTypeLabels: Record<MediaType, string> = {
    image: "Image",
    damVideo: "Video",
    youTubeVideo: "YouTube",
    vimeoVideo: "Vimeo",
};

export const mediaTypes: MediaType[] = ["image", "damVideo", "youTubeVideo", "vimeoVideo"];
const videoTypes: VideoType[] = ["damVideo", "youTubeVideo", "vimeoVideo"];

/** The field that holds what is shown, by type. Every type keeps its own fields, so switching the type loses nothing. */
export const mediaSourceKeys: Record<MediaType, string> = {
    image: "image.damFileId",
    damVideo: "damVideo.damFileId",
    youTubeVideo: "youTubeVideo.youtubeIdentifier",
    vimeoVideo: "vimeoVideo.vimeoIdentifier",
};

export function previewImageKey(type: VideoType) {
    return `${type}.previewImage`;
}

export type AspectRatioGroup = "Landscape" | "Square" | "Portrait";

export const aspectRatios: { value: string; group: AspectRatioGroup }[] = [
    { value: "16x9", group: "Landscape" },
    { value: "4x3", group: "Landscape" },
    { value: "3x2", group: "Landscape" },
    { value: "3x1", group: "Landscape" },
    { value: "2x1", group: "Landscape" },
    { value: "1x1", group: "Square" },
    { value: "9x16", group: "Portrait" },
    { value: "3x4", group: "Portrait" },
    { value: "2x3", group: "Portrait" },
    { value: "1x2", group: "Portrait" },
    { value: "1x3", group: "Portrait" },
];

export function aspectRatioLabel(value: string) {
    return value.replace("x", ":");
}

export function cssAspectRatio(value: string) {
    return value.replace("x", " / ");
}

export function createMediaFields(): Fields {
    return {
        activeType: "image",
        aspectRatio: "16x9",
        [mediaSourceKeys.image]: "",
        ...Object.assign(
            {},
            ...videoTypes.map((type) => ({
                [mediaSourceKeys[type]]: "",
                [`${type}.autoplay`]: "",
                [`${type}.loop`]: "",
                [`${type}.showControls`]: "true",
                [`${type}.isDecorative`]: "",
                [previewImageKey(type)]: "",
            })),
        ),
    };
}

export function activeMediaType(fields: Fields): MediaType {
    return mediaTypes.find((type) => type === fields.activeType) ?? "image";
}

export function videoOptions(fields: Fields, type: VideoType): Record<VideoOption, boolean> {
    const isOn = (option: VideoOption) => fields[`${type}.${option}`] === "true";
    return { autoplay: isOn("autoplay"), loop: isOn("loop"), showControls: isOn("showControls"), isDecorative: isOn("isDecorative") };
}

/**
 * Changes an option of a video and the options that depend on it: a video without autoplay and without controls couldn't be started, and
 * a video with controls can't be hidden from screen readers. `reasons` says why, for each option that changed along.
 */
export function changeVideoOption(fields: Fields, type: VideoType, option: VideoOption, isOn: boolean) {
    const options = { ...videoOptions(fields, type), [option]: isOn };
    const reasons: Partial<Record<VideoOption, string>> = {};
    if (!options.autoplay && !options.showControls) {
        if (option === "showControls") {
            options.autoplay = true;
            reasons.autoplay = "Turned on, because the video can’t be started without controls.";
        } else {
            options.showControls = true;
            reasons.showControls = "Turned on, because the video doesn’t start by itself.";
        }
    }
    if (options.showControls && options.isDecorative) {
        options.isDecorative = false;
        reasons.isDecorative = "Turned off, because screen readers have to reach the controls.";
    }
    const changed = Object.fromEntries(Object.entries(options).map(([key, value]) => [`${type}.${key}`, value ? "true" : ""]));
    return { fields: { ...fields, ...changed }, reasons };
}

const youTubeUrl =
    /(https?:\/\/)?(((m|www)\.)?(youtube(-nocookie)?|youtube\.googleapis)\.com.*(v\/|v=|vi=|vi\/|e\/|embed\/|user\/.*\/u\/\d+\/)|youtu\.be\/)([\w-]+)/;
// The number after `video/`, which the links of showcases, albums and groups have, or else the first one; an unlisted video's hash follows it
const vimeoUrl = /^(?:https?:\/\/)?(?:www\.|player\.)?vimeo\.com\/(?:(?:[\w-]+\/)*videos?\/|(?:[\w-]+\/)*?)([0-9]{6,11})(?:[/?#].*)?$/;

/** The ID of the video a YouTube link leads to, or that was entered on its own; `null` for anything else. */
export function youTubeId(source: string) {
    const text = source.trim();
    const id = youTubeUrl.exec(text)?.[8] ?? text;
    return /^[\w-]{11}$/.test(id) ? id : null;
}

/** The ID of the video a Vimeo link leads to, or that was entered on its own; `null` for anything else. */
export function vimeoId(source: string) {
    const text = source.trim();
    const id = vimeoUrl.exec(text)?.[1] ?? text;
    return /^[0-9]{6,11}$/.test(id) ? id : null;
}

export function embeddedVideoId(fields: Fields, type: "youTubeVideo" | "vimeoVideo") {
    const source = fields[mediaSourceKeys[type]] ?? "";
    return type === "youTubeVideo" ? youTubeId(source) : vimeoId(source);
}

/** The other video service, if the entered link belongs to it. */
export function suggestedVideoType(fields: Fields): "youTubeVideo" | "vimeoVideo" | null {
    const type = activeMediaType(fields);
    const source = fields[mediaSourceKeys[type]] ?? "";
    if (type === "youTubeVideo" && youTubeId(source) == null && vimeoId(source) != null) {
        return "vimeoVideo";
    }
    if (type === "vimeoVideo" && vimeoId(source) == null && youTubeId(source) != null) {
        return "youTubeVideo";
    }
    return null;
}

/** Moves the entered link to the other video service, with the options and, if there is one, the preview image chosen so far. */
export function moveToVideoType(fields: Fields, from: VideoType, to: VideoType): Fields {
    const moved = Object.fromEntries(Object.entries(videoOptions(fields, from)).map(([option, isOn]) => [`${to}.${option}`, isOn ? "true" : ""]));
    return {
        ...fields,
        ...moved,
        activeType: to,
        [mediaSourceKeys[to]]: fields[mediaSourceKeys[from]].trim(),
        [mediaSourceKeys[from]]: "",
        [previewImageKey(to)]: fields[previewImageKey(from)] || fields[previewImageKey(to)],
    };
}

/** The fields that show the file of the asset library, as an image or a video. */
export function mediaFieldsFor(asset: LibraryAsset): Fields {
    const type: MediaType = asset.kind === "video" ? "damVideo" : "image";
    return { activeType: type, [mediaSourceKeys[type]]: takeLibraryAsset(asset).id };
}

/** The image that stands for the block, in its list and before a video plays. */
export function mediaThumbnail(fields: Fields) {
    const type = activeMediaType(fields);
    if (type === "image") {
        return findImage(fields[mediaSourceKeys.image])?.src;
    }
    const previewImage = findImage(fields[previewImageKey(type)])?.src;
    return previewImage ?? (type === "damVideo" ? findVideo(fields[mediaSourceKeys.damVideo])?.src : undefined);
}

/** What the block shows, e.g. "Video · product-tour.mp4 · 1:24". */
export function mediaSummary(fields: Fields) {
    const type = activeMediaType(fields);
    const source = fields[mediaSourceKeys[type]];
    let details: (string | undefined)[];
    if (type === "image") {
        details = [findImage(source)?.name];
    } else if (type === "damVideo") {
        const video = findVideo(source);
        details = [video?.name, video?.duration];
    } else {
        details = [embeddedVideoId(fields, type) ?? undefined];
    }
    return [mediaTypeLabels[type], ...details].filter((part) => part != null).join(" · ");
}

/** What the shown type needs before the website shows the block. The other types only keep their fields. */
export function missingMedia(fields: Fields): string | undefined {
    const type = activeMediaType(fields);
    const source = fields[mediaSourceKeys[type]] ?? "";
    switch (type) {
        case "image":
            return findImage(source) == null ? "Image missing" : undefined;
        case "damVideo":
            return findVideo(source) == null ? "Video missing" : undefined;
        case "youTubeVideo":
        case "vimeoVideo":
            if (source.trim() === "") {
                return `${mediaTypeLabels[type]} link missing`;
            }
            return embeddedVideoId(fields, type) == null ? `No valid ${mediaTypeLabels[type]} link` : undefined;
    }
}

/** The error of the shown type: a link that leads to no video of the service. */
export function validateMedia(fields: Fields): Fields {
    const type = activeMediaType(fields);
    if (type === "image" || type === "damVideo") {
        return {};
    }
    const key = mediaSourceKeys[type];
    const isWrong = (fields[key] ?? "").trim() !== "" && embeddedVideoId(fields, type) == null;
    return isWrong ? { [key]: `This is not a ${mediaTypeLabels[type]} link or video ID` } : {};
}
