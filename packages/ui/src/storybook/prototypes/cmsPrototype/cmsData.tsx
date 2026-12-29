import type { AssetThumbnailBadge, AssetThumbnailType } from "../../../components/assetThumbnail/AssetThumbnail";
import { Icon } from "../../../components/icon/Icon";
import type { SideNavGroup, SideNavItem } from "../../../components/sideNav/SideNav";
import type { TreeNode } from "../../../components/treeView/TreeView";
import { documentImage, interiorImage, landscapeImage, portraitImage } from "../../sampleImages";
import { getOriginalId } from "../../scenario";
import { getFolderTrail, libraryAssets, libraryFolders } from "./assetLibrary/assetLibraryData";
import { cmsUsers } from "./users/usersData";

export const cmsNavGroups: SideNavGroup[] = [
    {
        label: "Content",
        items: [
            { id: "dashboard", label: "Overview", icon: <Icon name="dashboard" />, href: "#dashboard" },
            { id: "page-tree", label: "Page tree", icon: <Icon name="sitemap" />, href: "#page-tree" },
            {
                id: "structured-data",
                label: "Structured data",
                icon: <Icon name="braces" />,
                children: [
                    { id: "news", label: "News", href: "#news" },
                    { id: "news-v1", label: "News v1", href: "#news-v1" },
                    { id: "news-v1b", label: "News v1b", href: "#news-v1b" },
                    { id: "news-v2", label: "News v2", href: "#news-v2" },
                    { id: "news-v3", label: "News v3", href: "#news-v3" },
                    { id: "news-v4", label: "News v4", href: "#news-v4" },
                    { id: "events", label: "Events", href: "#events" },
                    { id: "products", label: "Products", href: "#products" },
                ],
            },
            { id: "assets", label: "Assets", icon: <Icon name="images" />, href: "#assets" },
        ],
    },
    {
        label: "Project",
        items: [
            { id: "main-navigation", label: "Main navigation", icon: <Icon name="menu" />, href: "#main-navigation" },
            { id: "redirects", label: "Redirects", icon: <Icon name="forward" />, href: "#redirects" },
            { id: "translations", label: "Translations", icon: <Icon name="translate" />, href: "#translations" },
        ],
    },
    {
        label: "Administration",
        items: [
            { id: "users", label: "Users", icon: <Icon name="user" />, href: "#users" },
            { id: "settings", label: "Settings", icon: <Icon name="gear" />, href: "#settings" },
        ],
    },
];

export const contentStatuses = ["published", "unpublished", "archived"] as const;

export type ContentStatus = (typeof contentStatuses)[number];

export function isContentStatus(value: string): value is ContentStatus {
    return contentStatuses.some((status) => status === value);
}

export interface SitePage extends TreeNode {
    template?: string;
    editor?: string;
    edited?: string;
    children?: SitePage[];
}

export const siteTree: SitePage[] = [
    {
        id: "home",
        label: "Home",
        icon: <Icon name="home" />,
        status: "published",
        path: "/",
        template: "Home",
        editor: "Anna Klein",
        edited: "12 min ago",
        children: [
            {
                id: "products",
                label: "Products",
                status: "published",
                path: "/products",
                template: "Overview",
                children: [
                    { id: "cms", label: "Content management", status: "published", path: "/products/content-management" },
                    { id: "commerce", label: "Commerce", status: "published", path: "/products/commerce" },
                    { id: "analytics", label: "Analytics", status: "unpublished", path: "/products/analytics" },
                ],
            },
            {
                id: "services",
                label: "Services",
                status: "published",
                path: "/services",
                template: "Overview",
                children: [
                    { id: "consulting", label: "Consulting", status: "published", path: "/services/consulting" },
                    { id: "support", label: "Support", status: "published", path: "/services/support" },
                ],
            },
            {
                id: "about",
                label: "About us",
                status: "published",
                path: "/about-us",
                editor: "Lena Berger",
                edited: "Yesterday",
                children: [
                    { id: "team", label: "Team", status: "published", path: "/about-us/team" },
                    { id: "history", label: "History", status: "archived", path: "/about-us/history" },
                    { id: "locations", label: "Locations", status: "published", path: "/about-us/locations" },
                ],
            },
            { id: "newsroom", label: "Newsroom", status: "published", path: "/news", template: "News list" },
            { id: "contact", label: "Contact", status: "published", path: "/contact", template: "Form" },
            { id: "shop", label: "Shop", type: "link", status: "published", path: "https://shop.example.com" },
            { id: "imprint", label: "Imprint", status: "published", path: "/imprint", hiddenInMenu: true },
            { id: "privacy", label: "Privacy", status: "published", path: "/privacy", hiddenInMenu: true },
        ],
    },
];

export function flattenPages(pages: SitePage[]): SitePage[] {
    return pages.flatMap((page) => [page, ...flattenPages(page.children ?? [])]);
}

const allSitePages = flattenPages(siteTree);

export function findPage(id: string) {
    return allSitePages.find((page) => page.id === getOriginalId(id));
}

export interface NewsArticle {
    id: string;
    title: string;
    teaser: string;
    category: string;
    author: string;
    date: string;
    status: ContentStatus;
    image: string;
}

export const newsCategories = ["Company", "Product", "Events", "Press"];

const newsTitles: [string, string][] = [
    [
        "Spring release: faster editing in the page tree",
        "The new release brings drag and drop to the page tree and a preview that follows the cursor.",
    ],
    ["We're opening an office in Graz", "From March, a team of twelve works in the new office close to the main square."],
    ["Meet us at the Digital Days in Vienna", "Visit our booth and see the new editor live."],
    ["Analytics now shows conversions per page", "Each page shows the conversions it led to, right in the admin."],
    ["Our sustainability report 2026", "Less travel, green hosting, and a repair day per quarter."],
    ["New partner for commerce integrations", "Shops connect in a few clicks, with stock and prices in sync."],
    ["Behind the scenes: how we test accessibility", "Every component is tested with a screen reader before it ships."],
    ["Webinar: structured content for editors", "One hour on content types, reuse, and translations."],
    ["Five questions for our new head of design", "On calm interfaces, fewer settings, and why the details matter."],
    ["Translations now sync with your agency", "Send pages to translation and get them back as drafts, ready to review."],
    ["Customer story: a city portal in eight languages", "How a municipality publishes to every district from one admin."],
    ["Scheduled publishing for every content type", "Pick a date, and the content goes live on its own, with a note to the team."],
    ["Join our hackathon in June", "Two days, five teams, and a jury from three partner companies."],
    ["Press release: record year for the platform", "More customers, more editors, and twice as many published pages."],
    ["Image editing without leaving the admin", "Crop, set a focus point, and add alt text right next to the page."],
    ["Our apprentices present their projects", "From a chatbot for the canteen to a new booking tool for meeting rooms."],
    ["Security update for all hosted sites", "We rolled out the update overnight; nothing changes for editors."],
    ["Recap: the editors' meetup in Salzburg", "Forty editors, a lot of coffee, and the wish list for next year."],
    ["New: reusable blocks across sites", "Build a block once and use it on every site of the group."],
    ["The office dog has her own page now", "Meet Luna, who sleeps through every release meeting."],
];

const authors = ["Anna Klein", "Max Mustermann", "Lena Berger"];
const statuses: ContentStatus[] = ["published", "published", "unpublished", "published", "archived", "published", "unpublished", "published"];
const images = [landscapeImage, interiorImage, portraitImage];

// The newest article is from the end of November; the others follow every few days, going back about ten months
const newestArticleDate = Date.UTC(2026, 10, 28);
const dayInMilliseconds = 86_400_000;

export const newsArticles: NewsArticle[] = Array.from({ length: 60 }, (_, index) => {
    const [title, teaser] = newsTitles[index % newsTitles.length];
    return {
        id: `article-${index + 1}`,
        title: index < newsTitles.length ? title : `${title} (${Math.floor(index / newsTitles.length) + 1})`,
        teaser,
        category: newsCategories[index % newsCategories.length],
        author: authors[index % authors.length],
        date: new Date(newestArticleDate - (index * 5 + (index % 3)) * dayInMilliseconds).toISOString().slice(0, 10),
        status: statuses[index % statuses.length],
        image: images[index % images.length],
    };
});

export function findArticle(id: string) {
    return newsArticles.find((article) => article.id === getOriginalId(id));
}

export interface Asset {
    id: string;
    name: string;
    folderId: string;
    type: AssetThumbnailType;
    src?: string;
    fileType?: string;
    duration?: string;
    badges?: AssetThumbnailBadge[];
    size: string;
    bytes?: number;
    dimensions?: string;
    uploaded: string;
    alt?: string;
    /** The languages of the captions, for a video. */
    captions?: string[];
    /** The part of the image that stays visible when it is cropped, from 0 to 1. */
    focalPoint?: { x: number; y: number };
    usedOn: { label: string; href: string }[];
}

/** The `object-position` that keeps the image's focal point visible. */
export function focalPosition({ focalPoint }: Asset) {
    return focalPoint != null ? `${focalPoint.x * 100}% ${focalPoint.y * 100}%` : undefined;
}

const sampleIcons = [
    {
        id: "icon-structure",
        name: "icon-structure.svg",
        drawing: '<path d="M16 4 28 10 16 16 4 10Z"/><path d="m4 16 12 6 12-6"/><path d="m4 22 12 6 12-6"/>',
    },
    {
        id: "icon-open",
        name: "icon-open.svg",
        drawing: '<rect x="6" y="14" width="20" height="14" rx="3"/><path d="M11 14V9a5 5 0 0 1 9.6-2"/>',
    },
    { id: "icon-shield", name: "icon-shield.svg", drawing: '<path d="M16 3 27 7v8c0 7-5 11-11 14C10 26 5 22 5 15V7Z"/><path d="m11 15 4 4 7-7"/>' },
    {
        id: "icon-globe",
        name: "icon-globe.svg",
        drawing: '<circle cx="16" cy="16" r="12"/><path d="M4 16h24M16 4c8 8 8 16 0 24M16 4c-8 8-8 16 0 24"/>',
    },
];

export const assets: Asset[] = [
    {
        id: "home-stage",
        name: "home-stage.jpg",
        folderId: "root",
        type: "image",
        src: landscapeImage,
        size: "2.4 MB",
        dimensions: "2400 × 1600",
        uploaded: "02.10.2026 by Anna Klein",
        alt: "Mountains above a lake in the morning light",
        usedOn: [{ label: "Home", href: "#page-tree/home" }],
    },
    {
        id: "office",
        name: "office-vienna.jpg",
        folderId: "root",
        type: "image",
        src: interiorImage,
        badges: ["missingAlt"],
        size: "3.1 MB",
        dimensions: "2400 × 1600",
        uploaded: "28.09.2026 by Lena Berger",
        usedOn: [
            { label: "About us", href: "#page-tree/about" },
            { label: "We're opening an office in Graz", href: "#news/article-2" },
        ],
    },
    {
        id: "portrait",
        name: "ceo-portrait.png",
        folderId: "root",
        type: "image",
        src: portraitImage,
        size: "840 KB",
        dimensions: "1200 × 1600",
        uploaded: "14.09.2026 by Max Mustermann",
        alt: "Portrait of the CEO",
        usedOn: [{ label: "Team", href: "#page-tree/team" }],
    },
    {
        id: "brochure",
        name: "product-brochure.pdf",
        folderId: "root",
        type: "document",
        src: documentImage,
        fileType: "PDF",
        size: "1.2 MB",
        uploaded: "01.09.2026 by Anna Klein",
        usedOn: [{ label: "Content management", href: "#page-tree/cms" }],
    },
    {
        id: "video",
        name: "product-tour.mp4",
        folderId: "root",
        type: "video",
        src: landscapeImage,
        duration: "1:24",
        size: "38 MB",
        dimensions: "1920 × 1080",
        uploaded: "20.08.2026 by Max Mustermann",
        usedOn: [],
    },
    ...Array.from({ length: 6 }, (_, index): Asset => ({
        id: `product-${index + 1}`,
        name: `product-${index + 1}.jpg`,
        folderId: "products",
        type: "image",
        src: images[index % images.length],
        size: "1.8 MB",
        dimensions: "2000 × 1333",
        uploaded: "10.08.2026 by Anna Klein",
        alt: `Product shot ${index + 1}`,
        usedOn: [{ label: "Products", href: "#page-tree/products" }],
    })),
    {
        id: "team-offsite",
        name: "team-offsite.jpg",
        folderId: "team",
        type: "image",
        src: interiorImage,
        size: "2.8 MB",
        dimensions: "2400 × 1600",
        uploaded: "05.07.2026 by Lena Berger",
        alt: "The team at the offsite",
        usedOn: [{ label: "Team", href: "#page-tree/team" }],
    },
    ...newsArticles.slice(0, 6).map((article): Asset => ({
        id: `news-${article.id}`,
        name: `${article.id}.jpg`,
        folderId: "news-2026",
        type: "image",
        src: article.image,
        size: "1.6 MB",
        dimensions: "1600 × 1067",
        uploaded: `${article.date.split("-").reverse().join(".")} by ${article.author}`,
        alt: article.title,
        usedOn: [{ label: article.title, href: `#news/${article.id}` }],
    })),
    {
        id: "logo",
        name: "logo.svg",
        folderId: "brand",
        type: "image",
        src: portraitImage,
        size: "12 KB",
        uploaded: "01.01.2026 by Max Mustermann",
        alt: "Example Inc.",
        usedOn: [],
    },
    ...sampleIcons.map(({ id, name, drawing }): Asset => ({
        id,
        name,
        folderId: "brand",
        type: "image",
        src: `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" stroke="#14b8b0" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${drawing}</svg>`)}`,
        size: "2 KB",
        uploaded: "01.02.2026 by Max Mustermann",
        usedOn: [],
    })),
    {
        id: "terms",
        name: "terms.pdf",
        folderId: "downloads",
        type: "document",
        src: documentImage,
        fileType: "PDF",
        size: "220 KB",
        uploaded: "12.03.2026 by Lena Berger",
        usedOn: [{ label: "Imprint", href: "#page-tree/imprint" }],
    },
];

function findNavItem(items: SideNavItem[], id: string): SideNavItem | undefined {
    for (const item of items) {
        const found = item.id === id ? item : findNavItem(item.children ?? [], id);
        if (found) {
            return found;
        }
    }
    return undefined;
}

/** The label of a page of the prototype: an entry of the navigation, a page of the page tree (`page-tree/<id>`), or an article (`news/<id>`). */
const accountSectionLabels: Record<string, string> = {
    preferences: "Preferences",
    notifications: "Notifications",
    activity: "Activity",
    connections: "Connections",
    shortcuts: "Keyboard shortcuts",
    about: "About",
};

export function getCmsPageLabel(pageId: string): string | undefined {
    const [section, id] = pageId.split("/");
    if (section === "account") {
        return id == null ? "Your account" : accountSectionLabels[id];
    }
    if (id == null) {
        return findNavItem(
            cmsNavGroups.flatMap((group) => group.items),
            section,
        )?.label;
    }
    if (section === "page-tree") {
        return findPage(id)?.label;
    }
    if (section === "users") {
        return cmsUsers.find((user) => user.id === id)?.name;
    }
    if (section === "news") {
        return id === "new" ? "New article" : findArticle(id)?.title;
    }
    if (section === "assets") {
        // Assets added in the prototype, e.g. by an upload, aren't in the mock data
        return libraryAssets.find((asset) => asset.id === getOriginalId(id))?.name ?? "Asset";
    }
    return undefined;
}

/** The folders of an asset's detail page (`assets/<id>`), as its breadcrumbs show them. */
export function getCmsAssetFolderTrail(pageId: string) {
    const [section, id] = pageId.split("/");
    const asset = section === "assets" && id != null ? libraryAssets.find((candidate) => candidate.id === getOriginalId(id)) : undefined;
    return asset ? getFolderTrail(libraryFolders, asset.folderId).map((folder) => ({ id: `asset-folder:${folder.id}`, label: folder.name })) : [];
}
