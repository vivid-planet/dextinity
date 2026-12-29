import { pickFields, prefixFields } from "./fieldPrefix";
import { createMediaFields, missingMedia } from "./mediaBlock";
import { plainText } from "./richText";

type Fields = Record<string, string>;

// The billboard teaser and the stages have the same content: text and buttons on a large image or video

export const heroMediaPrefix = "media.";

export type StageType = "" | "basicStage" | "logoStage";

export const stageTypes: { value: StageType; label: string }[] = [
    { value: "", label: "None" },
    { value: "basicStage", label: "Basic" },
    { value: "logoStage", label: "Logos" },
];

/** The website's carousel of logos needs this many to fill its width. */
export const minLogoCount = 10;

export function createHeroFields(): Fields {
    return {
        ...prefixFields(createMediaFields(), heroMediaPrefix),
        overlay: "50",
        eyebrow: "",
        headline: "",
        text: "",
        size: "size600",
    };
}

/** On nothing but a dark area, or without any words, neither makes sense. */
export function missingHero(fields: Fields) {
    if (plainText(fields.headline) === "" && plainText(fields.text) === "") {
        return "Headline or text missing";
    }
    return missingMedia(pickFields(fields, heroMediaPrefix));
}

export function hasStage(fields: Fields) {
    return fields.activeType !== "";
}
