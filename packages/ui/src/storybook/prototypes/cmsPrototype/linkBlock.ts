import { isSafeHref } from "../../../components/richTextEditor/isSafeHref";
import { findFile } from "./blockAssets";
import { flattenPages, type SitePage, siteTree } from "./cmsData";

// The targets and fields have the names of the link block in the CMS, so content and habits carry over

export type LinkType = "internal" | "external" | "damFileDownload" | "email" | "phone";

type Fields = Record<string, string>;

export const linkTypes: LinkType[] = ["internal", "external", "damFileDownload", "email", "phone"];

export const linkKeys = {
    targetPage: "internal.targetPage",
    /** The name of an anchor block, or the ID of a content group with `groupAnchorPrefix` before it. */
    targetPageAnchor: "internal.targetPageAnchor",
    /** The space above the anchor in px. Empty, the website keeps the header's height free. */
    anchorOffset: "internal.anchorOffset",
    targetUrl: "external.targetUrl",
    openInNewWindow: "external.openInNewWindow",
    noFollow: "external.noFollow",
    file: "damFileDownload.file",
    openFileType: "damFileDownload.openFileType",
    email: "email.email",
    phone: "phone.phone",
} as const;

/** Belongs to the link itself, not to one of its targets. */
export const linkTitleKey = "title";

export const groupAnchorPrefix = "group:";

let linkablePages: SitePage[] = flattenPages(siteTree);

/** Keeps the page tree's current state available to the links' summaries, which aren't components. */
export function setLinkablePages(pages: SitePage[]) {
    linkablePages = flattenPages(pages);
}

function findLinkedPage(fields: Fields) {
    return linkablePages.find(({ id }) => id === fields[linkKeys.targetPage]);
}

export function createLinkFields(): Fields {
    return {
        activeType: "internal",
        [linkTitleKey]: "",
        ...Object.fromEntries(Object.values(linkKeys).map((key) => [key, ""])),
        [linkKeys.openFileType]: "Download",
    };
}

export function activeLinkType(fields: Fields): LinkType {
    return linkTypes.find((type) => type === fields.activeType) ?? "internal";
}

/** Adds what is usually left out when typing a web address. */
export function completeUrl(url: string) {
    const text = url.trim();
    return /^[\w-]+(\.[\w-]+)+([/?#]\S*)?$/.test(text) ? `https://${text}` : text;
}

/** Leaves only digits and spaces, as the CMS keeps phone numbers. A zero in brackets isn't dialed after the country code. */
export function completePhone(phone: string) {
    return phone
        .replace(/^(\s*\+.*?)\(0\)/, "$1 ")
        .replace(/[()/.-]+/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

const isEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);
const isPhone = (text: string) => /^\+?[\d\s]*\d[\d\s]*$/.test(text);

/** Also takes email addresses, phone numbers, and other protocols, which existing content may have as a URL. */
function isUrl(text: string) {
    if (/^mailto:/i.test(text)) {
        return isEmail(text.slice(7).split("?")[0]);
    }
    if (/^tel:/i.test(text)) {
        return isPhone(text.slice(4));
    }
    return /^[a-z][a-z\d+.-]*:\/\/[^\s/]+\S*$/i.test(text) && URL.canParse(text) && isSafeHref(text);
}

interface TypedTarget {
    key: string;
    name: string;
    isValid: (text: string) => boolean;
    error: string;
    /** Tidies up what was typed. */
    complete: (text: string) => string;
}

const typedTargets: Partial<Record<LinkType, TypedTarget>> = {
    external: {
        key: linkKeys.targetUrl,
        name: "URL",
        isValid: isUrl,
        error: "Enter a URL like https://www.example.com",
        complete: completeUrl,
    },
    email: {
        key: linkKeys.email,
        name: "email address",
        isValid: isEmail,
        error: "Enter an email address like office@example.com",
        complete: (text) => text.trim(),
    },
    phone: {
        key: linkKeys.phone,
        name: "phone number",
        isValid: isPhone,
        error: "Enter a phone number like +43 1 234567",
        complete: completePhone,
    },
};

/** The link with the shown target tidied up, e.g. a URL with its protocol. */
export function completeLink(fields: Fields): Fields {
    const target = typedTargets[activeLinkType(fields)];
    return target != null ? { ...fields, [target.key]: target.complete(fields[target.key] ?? "") } : fields;
}

/** Whether a target is chosen or typed, also a wrong one. */
export function hasLinkTarget(fields: Fields) {
    const target = typedTargets[activeLinkType(fields)];
    return target != null ? (fields[target.key] ?? "").trim() !== "" : missingLink(fields) == null;
}

/** The error of the shown target. An empty one isn't wrong. */
export function validateLink(fields: Fields): Fields {
    const target = typedTargets[activeLinkType(fields)];
    // Leaving the field completes the target, so one still being typed counts as what it becomes
    const text = target != null ? target.complete(fields[target.key] ?? "") : "";
    return target != null && text !== "" && !target.isValid(text) ? { [target.key]: target.error } : {};
}

/** What the website needs before it shows the link. */
export function missingLink(fields: Fields): string | undefined {
    const type = activeLinkType(fields);
    if (type === "internal") {
        return findLinkedPage(fields) == null ? "Link target missing" : undefined;
    }
    if (type === "damFileDownload") {
        return findFile(fields[linkKeys.file]) == null ? "File for the link missing" : undefined;
    }
    const target = typedTargets[type];
    if (target == null) {
        return undefined;
    }
    if ((fields[target.key] ?? "").trim() === "") {
        return `Link: ${target.name} missing`;
    }
    return validateLink(fields)[target.key] != null ? `Link: ${target.name} not valid` : undefined;
}

/** Where the link leads, e.g. "Contact · /contact". */
export function linkSummary(fields: Fields): string | undefined {
    switch (activeLinkType(fields)) {
        case "internal": {
            const page = findLinkedPage(fields);
            const anchor = fields[linkKeys.targetPageAnchor] ?? "";
            const place = anchor === "" ? undefined : anchor.startsWith(groupAnchorPrefix) ? "to a content group" : `#${anchor}`;
            return page == null ? undefined : [page.label, place].filter(Boolean).join(" · ");
        }
        case "damFileDownload":
            return findFile(fields[linkKeys.file])?.name;
        case "external":
            return fields[linkKeys.targetUrl] || undefined;
        case "email":
            return fields[linkKeys.email] || undefined;
        case "phone":
            return fields[linkKeys.phone] || undefined;
    }
}

const linkHrefPrefix = "#link?";

/** The link as the target of a rich text's link, which holds a single string. */
export function linkToHref(fields: Fields) {
    const type = activeLinkType(fields);
    const used = Object.entries(fields).filter(([key, value]) => (key === linkTitleKey || key.startsWith(`${type}.`)) && value !== "");
    return `${linkHrefPrefix}${new URLSearchParams([["activeType", type], ...used])}`;
}

/** Pasted addresses aren't always encoded, and a lone `%` can't be decoded. */
function decodeEmail(email: string) {
    try {
        return decodeURIComponent(email);
    } catch {
        return email;
    }
}

/** Also reads the targets of pasted links. */
export function hrefToLink(href: string | null): Fields {
    const empty = createLinkFields();
    const text = href?.trim() ?? "";
    if (text.startsWith(linkHrefPrefix)) {
        return { ...empty, ...Object.fromEntries(new URLSearchParams(text.slice(linkHrefPrefix.length))) };
    }
    if (/^mailto:/i.test(text)) {
        return { ...empty, activeType: "email", [linkKeys.email]: decodeEmail(text.slice(7).split("?")[0]) };
    }
    if (/^tel:/i.test(text)) {
        return { ...empty, activeType: "phone", [linkKeys.phone]: text.slice(4) };
    }
    if (/^https?:/i.test(text)) {
        return { ...empty, activeType: "external", [linkKeys.targetUrl]: text };
    }
    const [path, anchor = ""] = text.split("#");
    const page = path !== "" ? linkablePages.find((linkable) => linkable.path === path) : undefined;
    return page != null ? { ...empty, [linkKeys.targetPage]: page.id, [linkKeys.targetPageAnchor]: anchor } : empty;
}
