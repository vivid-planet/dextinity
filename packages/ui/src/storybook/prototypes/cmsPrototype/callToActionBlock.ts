import type { IconName } from "../../../components/icon/iconRegistry";
import { pickFields, prefixFields } from "./fieldPrefix";
import { completeLink, createLinkFields, missingLink, validateLink } from "./linkBlock";

type Fields = Record<string, string>;

// The values have the names of the call to action in the CMS, so content and habits carry over
export const buttonVariants = [
    { value: "primary", label: "Primary" },
    { value: "secondary", label: "Secondary" },
    { value: "text200", label: "Text small" },
    { value: "text300", label: "Text medium" },
    { value: "text400", label: "Text large" },
] as const;

export type ButtonVariant = (typeof buttonVariants)[number]["value"];

/** The icons a button can have by their name in the CMS, with the icon that shows them here. Those without a similar one are left out. */
export const buttonIcons: Record<string, IconName> = {
    "arrow-left": "arrow-left",
    "arrow-right": "arrow-right",
    check: "check",
    "chevron-up": "chevron-up",
    "chevron-down": "chevron-down",
    "chevron-left": "chevron-left",
    "chevron-right": "chevron-right",
    clipboard: "paste-add",
    close: "close",
    code: "code",
    database: "file-data",
    download: "download",
    error: "alert",
    "external-link": "link-external",
    "git-branch": "branch",
    globe: "globe",
    home: "home",
    image: "image",
    inbox: "archive-in",
    key: "key",
    layers: "layers",
    "life-buoy": "lifebuoy",
    loader: "hourglass",
    location: "pin",
    lock: "lock",
    "log-out": "logout",
    mail: "mail",
    map: "locate",
    maximize: "maximize",
    menu: "list",
    "message-circle": "chat-lines",
    minus: "minus",
    monitor: "device-desktop",
    move: "move",
    overview: "dashboard",
    phone: "phone-call",
    "pie-chart": "chart-bars",
    "play-circle": "play",
    plus: "plus",
    "quote-icon": "blockquote",
    search: "search",
    settings: "gear",
    shield: "shield-check",
    "shopping-bag": "store",
    smartphone: "device-phone",
    tablet: "device-tablet",
    tag: "tag",
    terminal: "code-block",
    "trending-down": "trend-down",
    "trending-up": "trend-up",
    tv: "window",
    upload: "cloud-upload",
    user: "user",
    users: "users",
    video: "video",
    voicemail: "microphone",
    watch: "clock",
    zap: "bolt",
};

/** Other words to find an icon by. */
export const buttonIconKeywords: Record<string, string> = {
    close: "cancel x",
    download: "save file",
    "external-link": "new window tab",
    globe: "world web language",
    image: "picture photo",
    location: "pin map address place",
    mail: "email envelope letter newsletter",
    map: "location address route",
    "message-circle": "chat comment contact",
    phone: "call telephone contact",
    "play-circle": "video film",
    settings: "gear options",
    "shopping-bag": "shop store buy",
    smartphone: "mobile phone app",
    user: "person profile account",
    users: "people team",
    watch: "clock time",
    zap: "bolt flash energy",
};

export const linkPrefix = "link.";

export function createCallToActionFields(): Fields {
    return { text: "", variant: "primary", icon: "none", iconPosition: "Left", ...prefixFields(createLinkFields(), linkPrefix) };
}

export function missingCallToAction(fields: Fields) {
    return fields.text.trim() === "" ? "Button text missing" : missingLink(pickFields(fields, linkPrefix));
}

export function validateCallToAction(fields: Fields): Fields {
    return prefixFields(validateLink(pickFields(fields, linkPrefix)), linkPrefix);
}

export function completeCallToAction(fields: Fields): Fields {
    return { ...fields, ...prefixFields(completeLink(pickFields(fields, linkPrefix)), linkPrefix) };
}
