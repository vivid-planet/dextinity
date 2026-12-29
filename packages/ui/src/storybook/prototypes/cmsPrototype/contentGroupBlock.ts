import { pickFields, prefixFields } from "./fieldPrefix";
import { createMediaFields, mediaSummary, mediaThumbnail, missingMedia, validateMedia } from "./mediaBlock";

type Fields = Record<string, string>;

export const groupBackgrounds: { value: string; label: string; isDark?: boolean }[] = [
    { value: "background1", label: "Background 1" },
    { value: "background2", label: "Background 2" },
    { value: "background3", label: "Background 3", isDark: true },
    { value: "background4", label: "Background 4", isDark: true },
    { value: "media", label: "Media" },
];

export const overlayRange = { min: 0, max: 90, step: 10 };

const readableOverlay = "50";

export const groupMediaPrefix = "media.";

export function createContentGroupFields(): Fields {
    return { backgroundColor: "background1", overlay: "0", anchorName: "", ...prefixFields(createMediaFields(), groupMediaPrefix) };
}

export function groupMedia(fields: Fields) {
    return pickFields(fields, groupMediaPrefix);
}

/** Whether the group shows its media. Without an image or video, the website falls back to the first background. */
export function hasGroupMedia(fields: Fields) {
    return fields.backgroundColor === "media" && missingMedia(groupMedia(fields)) == null;
}

/** Choosing media the first time darkens it, as the light text would be hard to read on many images. */
export function changeGroupBackground(fields: Fields, backgroundColor: string): Fields {
    const isFirstMedia = backgroundColor === "media" && fields.overlay === "0" && missingMedia(groupMedia(fields)) != null;
    return { ...fields, backgroundColor, ...(isFirstMedia ? { overlay: readableOverlay } : {}) };
}

/** Whether the website shows the blocks inside in their inverted variant. The blocks themselves have no setting for it. */
export function isInverted(fields: Fields) {
    return hasGroupMedia(fields) || groupBackgrounds.some(({ value, isDark }) => isDark === true && value === fields.backgroundColor);
}

export function groupSummary(fields: Fields) {
    if (fields.backgroundColor === "media") {
        return `Background: ${missingMedia(groupMedia(fields)) == null ? mediaSummary(groupMedia(fields)) : "media, nothing chosen yet"}`;
    }
    return groupBackgrounds.find(({ value }) => value === fields.backgroundColor)?.label;
}

export function groupThumbnail(fields: Fields) {
    return hasGroupMedia(fields) ? mediaThumbnail(groupMedia(fields)) : undefined;
}

export function anchorNameError(name: string) {
    return /\s/.test(name.trim()) ? "Use no spaces, e.g. open-source" : undefined;
}

export function validateContentGroup(fields: Fields): Fields {
    const nameError = anchorNameError(fields.anchorName);
    return {
        ...(nameError != null ? { anchorName: nameError } : {}),
        ...(fields.backgroundColor === "media" ? prefixFields(validateMedia(groupMedia(fields)), groupMediaPrefix) : {}),
    };
}
