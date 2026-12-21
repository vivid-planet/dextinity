import { Icon } from "../../../components/icon/Icon";
import type { IconName } from "../../../components/icon/iconRegistry";
import type { SideNavGroup } from "../../../components/sideNav/SideNav";
import type { TreeNode } from "../../../components/treeView/TreeView";
import { documentImage, interiorImage, landscapeImage, portraitImage } from "../../sampleImages";

export const contentLibraryNavGroups: SideNavGroup[] = [
    {
        label: "Content",
        items: [
            { id: "dashboard", label: "Overview", icon: <Icon name="dashboard" />, href: "#dashboard" },
            { id: "page-tree", label: "Page tree", icon: <Icon name="sitemap" />, href: "#page-tree" },
            { id: "assets", label: "Assets", icon: <Icon name="images" />, href: "#assets" },
        ],
    },
    {
        label: "Project",
        items: [
            { id: "main-navigation", label: "Main navigation", icon: <Icon name="menu" />, href: "#main-navigation" },
            { id: "redirects", label: "Redirects", icon: <Icon name="forward" />, href: "#redirects" },
        ],
    },
];

// Scopes

export const libraryScopeId = "library";

export interface Scope {
    id: string;
    /** The values of the scope switcher's dimensions: site and language. */
    site: string;
    language: string;
    label: string;
}

export const sites = [
    { value: libraryScopeId, label: "Content Library", shortLabel: "Library" },
    { value: "at", label: "Austria", shortLabel: "AT" },
    { value: "de", label: "Germany", shortLabel: "DE" },
    { value: "ch", label: "Switzerland", shortLabel: "CH" },
];

export const languages = [
    { value: "en", label: "English", shortLabel: "en" },
    { value: "de", label: "German", shortLabel: "de" },
    { value: "fr", label: "French", shortLabel: "fr" },
];

/** The library has one language; the regular scopes are a site in a language. */
export const scopes: Scope[] = [
    { id: libraryScopeId, site: libraryScopeId, language: "en", label: "Content Library" },
    { id: "at-de", site: "at", language: "de", label: "Austria · German" },
    { id: "at-en", site: "at", language: "en", label: "Austria · English" },
    { id: "de-de", site: "de", language: "de", label: "Germany · German" },
    { id: "ch-fr", site: "ch", language: "fr", label: "Switzerland · French" },
    { id: "ch-de", site: "ch", language: "de", label: "Switzerland · German" },
];

export function findScope(id: string) {
    return scopes.find((scope) => scope.id === id) ?? scopes[0];
}

/** The scope of a choice in the scope switcher; a combination without content falls back to the site's first language. */
export function scopeForSwitcherValue([site, language]: string[]) {
    return scopes.find((scope) => scope.site === site && scope.language === language) ?? scopes.find((scope) => scope.site === site) ?? scopes[0];
}

/** How many regular scopes the editor may write to, as the prototype's setting. */
export type WritableScopesSetting = "several" | "one" | "none";

export function getWritableScopeIds(setting: WritableScopesSetting) {
    switch (setting) {
        case "several":
            return ["at-de", "at-en", "de-de"];
        case "one":
            return ["at-de"];
        case "none":
            return [];
    }
}

export type Role = "editor" | "libraryEditor";

export const roleLabels: Record<Role, string> = { editor: "Editor", libraryEditor: "Library editor" };

// Assets

export type AssetKind = "image" | "video" | "document";

export interface AssetFolder {
    id: string;
    name: string;
    parentId: string | null;
}

export interface ScopeAsset {
    id: string;
    name: string;
    kind: AssetKind;
    src: string;
    folderId: string | null;
    /** The library asset a copy was made from, which stays the same across versions of the original. */
    originId?: string;
    /** Identifies the file's content: a new version of the original, or a changed local copy, has another one. */
    hash: string;
}

function libraryAsset(id: string, name: string, kind: AssetKind, src: string, folderId: string, hash = `${id}-v1`): ScopeAsset {
    return { id, name, kind, src, folderId, originId: id, hash };
}

const libraryAssetFolders: AssetFolder[] = [
    { id: "lib-company", name: "Company", parentId: null },
    { id: "lib-people", name: "People", parentId: null },
    { id: "lib-documents", name: "Documents", parentId: null },
    { id: "lib-media", name: "Video", parentId: null },
];

const libraryAssets: ScopeAsset[] = [
    libraryAsset("team-stage", "team-stage.jpg", "image", landscapeImage, "lib-company"),
    // The original was updated after Austria copied it, so Austria's copy has the old version
    libraryAsset("office-vienna", "office-vienna.jpg", "image", interiorImage, "lib-company", "office-vienna-v2"),
    libraryAsset("office-graz", "office-graz.jpg", "image", interiorImage, "lib-company"),
    libraryAsset("history-1998", "history-1998.jpg", "image", landscapeImage, "lib-company"),
    libraryAsset("portrait-anna", "anna-klein.jpg", "image", portraitImage, "lib-people"),
    libraryAsset("portrait-max", "max-mustermann.jpg", "image", portraitImage, "lib-people"),
    libraryAsset("portrait-lena", "lena-berger.jpg", "image", portraitImage, "lib-people"),
    libraryAsset("careers-stage", "careers-stage.jpg", "image", landscapeImage, "lib-company"),
    libraryAsset("benefits-pdf", "benefits-overview.pdf", "document", documentImage, "lib-documents"),
    libraryAsset("application-pdf", "application-guide.pdf", "document", documentImage, "lib-documents"),
    libraryAsset("sustainability-stage", "sustainability-stage.jpg", "image", landscapeImage, "lib-company"),
    libraryAsset("sustainability-report", "sustainability-report-2026.pdf", "document", documentImage, "lib-documents"),
    libraryAsset("sustainability-video", "repair-day.mp4", "video", landscapeImage, "lib-media"),
    libraryAsset("product-stage", "product-stage.jpg", "image", landscapeImage, "lib-company"),
    libraryAsset("product-datasheet", "datasheet.pdf", "document", documentImage, "lib-documents"),
];

export function findLibraryAsset(id: string) {
    return libraryAssets.find((asset) => asset.id === id);
}

// Pages and blocks

export type BlockType = "stage" | "text" | "imageText" | "columns" | "teaserList" | "teaser" | "download" | "video" | "callToAction";

export interface ContentBlock {
    id: string;
    type: BlockType;
    /** The name an editor gave the block; without it, the block is called by its type. */
    name?: string;
    title: string;
    text?: string;
    /** The asset the block shows, in the scope the block is in; `null` when a copy left it out. */
    assetId?: string | null;
    /** The page a call to action links to, in the scope the block is in; `null` when a copy couldn't keep it. */
    linkPageId?: string | null;
    children?: ContentBlock[];
}

export const blockTypes: Record<BlockType, { label: string; icon: IconName; accepts?: BlockType[] }> = {
    stage: { label: "Stage", icon: "image" },
    text: { label: "Text", icon: "paragraph" },
    imageText: { label: "Image & Text", icon: "image" },
    columns: { label: "Columns", icon: "columns-3", accepts: ["text", "imageText", "download", "video", "callToAction"] },
    teaserList: { label: "Teaser list", icon: "grid", accepts: ["teaser"] },
    teaser: { label: "Teaser", icon: "image" },
    download: { label: "Download", icon: "file" },
    video: { label: "Video", icon: "video" },
    callToAction: { label: "Call to action", icon: "arrow-right" },
};

/** The block types a page's main content takes. */
export const mainContentAccepts: BlockType[] = ["stage", "text", "imageText", "columns", "teaserList", "download", "video", "callToAction"];

export function blockName(block: ContentBlock) {
    return block.name ?? blockTypes[block.type].label;
}

export interface ContentPage extends TreeNode {
    path: string;
    blocks: ContentBlock[];
    edited?: string;
    children?: ContentPage[];
}

function teaser(id: string, title: string, assetId: string): ContentBlock {
    return { id, type: "teaser", title, assetId };
}

const libraryPages: ContentPage[] = [
    {
        id: "about",
        label: "About us",
        icon: <Icon name="folder" />,
        status: "published",
        path: "/about-us",
        edited: "3 days ago",
        blocks: [
            { id: "about-stage", type: "stage", title: "About us", text: "Software that lasts, made in Austria.", assetId: "team-stage" },
            {
                id: "about-intro",
                type: "text",
                name: "Introduction",
                title: "Who we are",
                text: "Since 1998 we build digital products that stay in use for many years.",
            },
            {
                id: "about-office",
                type: "imageText",
                name: "Our office",
                title: "Where we work",
                text: "Our team works from Vienna and Graz.",
                assetId: "office-vienna",
            },
            { id: "about-cta", type: "callToAction", title: "Meet the team", linkPageId: "team" },
        ],
        children: [
            {
                id: "team",
                label: "Team",
                status: "published",
                path: "/about-us/team",
                blocks: [
                    { id: "team-text", type: "text", title: "The people behind the product", text: "Twelve people, three disciplines." },
                    {
                        id: "team-teasers",
                        type: "teaserList",
                        name: "Management",
                        title: "Management",
                        children: [
                            teaser("team-anna", "Anna Klein", "portrait-anna"),
                            teaser("team-max", "Max Mustermann", "portrait-max"),
                            teaser("team-lena", "Lena Berger", "portrait-lena"),
                        ],
                    },
                ],
            },
            {
                id: "history",
                label: "History",
                status: "published",
                path: "/about-us/history",
                blocks: [
                    { id: "history-text", type: "text", title: "Since 1998", text: "From a two-person studio to a product company." },
                    { id: "history-image", type: "imageText", title: "The first office", text: "A former print shop.", assetId: "history-1998" },
                ],
            },
            {
                id: "locations",
                label: "Locations",
                status: "published",
                path: "/about-us/locations",
                blocks: [
                    {
                        id: "locations-columns",
                        type: "columns",
                        name: "Offices",
                        title: "Our offices",
                        children: [
                            { id: "locations-vienna", type: "imageText", title: "Vienna", text: "Main office", assetId: "office-vienna" },
                            { id: "locations-graz", type: "imageText", title: "Graz", text: "Since 2026", assetId: "office-graz" },
                        ],
                    },
                    { id: "locations-cta", type: "callToAction", title: "Get in touch", linkPageId: "contact" },
                ],
            },
            {
                id: "careers",
                label: "Careers",
                status: "published",
                path: "/about-us/careers",
                blocks: [
                    { id: "careers-stage", type: "stage", title: "Work with us", text: "We're hiring.", assetId: "careers-stage" },
                    { id: "careers-benefits", type: "download", title: "Our benefits", assetId: "benefits-pdf" },
                ],
                children: [
                    {
                        id: "job-template",
                        label: "Job ad template",
                        status: "unpublished",
                        path: "/about-us/careers/job-ad",
                        blocks: [
                            { id: "job-text", type: "text", title: "Your tasks", text: "Describe the role in three to five points." },
                            { id: "job-guide", type: "download", title: "How to apply", assetId: "application-pdf" },
                            { id: "job-cta", type: "callToAction", title: "Back to all jobs", linkPageId: "careers" },
                        ],
                    },
                ],
            },
        ],
    },
    {
        id: "sustainability",
        label: "Sustainability",
        icon: <Icon name="folder" />,
        status: "published",
        path: "/sustainability",
        edited: "Yesterday",
        blocks: [
            {
                id: "sustainability-stage",
                type: "stage",
                title: "Sustainability",
                text: "Less travel, green hosting, a repair day per quarter.",
                assetId: "sustainability-stage",
            },
            { id: "sustainability-video", type: "video", name: "Repair day", title: "Repair day", assetId: "sustainability-video" },
            { id: "sustainability-report", type: "download", title: "Report 2026", assetId: "sustainability-report" },
        ],
    },
    {
        id: "product",
        label: "Product page",
        icon: <Icon name="folder" />,
        status: "published",
        path: "/product",
        edited: "2 weeks ago",
        blocks: [
            { id: "product-stage", type: "stage", title: "Product name", text: "One sentence on what it does.", assetId: "product-stage" },
            {
                id: "product-columns",
                type: "columns",
                name: "Key facts",
                title: "Key facts",
                children: [
                    { id: "product-fact-1", type: "text", title: "Fast", text: "Set up in a day." },
                    { id: "product-fact-2", type: "text", title: "Secure", text: "Hosted in the EU." },
                    { id: "product-datasheet", type: "download", title: "Datasheet", assetId: "product-datasheet" },
                ],
            },
        ],
    },
    {
        id: "legal",
        label: "Legal texts",
        icon: <Icon name="folder" />,
        status: "published",
        path: "/legal",
        blocks: [{ id: "legal-text", type: "text", title: "Legal texts", text: "Templates reviewed by our legal team." }],
        children: [
            {
                id: "imprint",
                label: "Imprint",
                status: "published",
                path: "/legal/imprint",
                blocks: [{ id: "imprint-text", type: "text", title: "Imprint", text: "Company, address, register number." }],
            },
            {
                id: "privacy",
                label: "Privacy policy",
                status: "published",
                path: "/legal/privacy",
                blocks: [{ id: "privacy-text", type: "text", title: "Privacy policy", text: "What we store and why." }],
            },
        ],
    },
];

function regularTree(scopeId: string, home: string, extra: ContentPage[] = []): ContentPage[] {
    const id = (pageId: string) => `${scopeId}-${pageId}`;
    return [
        {
            id: id("home"),
            label: home,
            icon: <Icon name="home" />,
            status: "published",
            path: "/",
            blocks: [{ id: id("home-stage"), type: "stage", title: home, text: "Welcome." }],
            children: [
                {
                    id: id("products"),
                    label: "Products",
                    status: "published",
                    path: "/products",
                    blocks: [
                        { id: id("products-text"), type: "text", title: "Products", text: "Everything we offer." },
                        { id: id("products-columns"), type: "columns", name: "Highlights", title: "Highlights", children: [] },
                    ],
                },
                {
                    id: id("company"),
                    label: "Company",
                    status: "published",
                    path: "/company",
                    blocks: [
                        { id: id("company-text"), type: "text", title: "Company", text: "Who we are." },
                        { id: id("company-teasers"), type: "teaserList", name: "Team", title: "Team", children: [] },
                    ],
                    children: extra,
                },
                {
                    id: id("contact"),
                    label: "Contact",
                    status: "published",
                    path: "/contact",
                    blocks: [{ id: id("contact-text"), type: "text", title: "Contact", text: "Write to us." }],
                },
            ],
        },
    ];
}

export interface ScopeContent {
    pages: ContentPage[];
    assets: ScopeAsset[];
    folders: AssetFolder[];
}

/** The content each scope starts with. Austria copied "About us" from the library before, so some of its assets are there already. */
export function getInitialContent(): Record<string, ScopeContent> {
    const atFolders: AssetFolder[] = [
        { id: "at-de-folder-stages", name: "Stages", parentId: null },
        { id: "at-de-folder-library", name: "Content Library", parentId: null },
        { id: "at-de-folder-library-about", name: "About us – 2026-09-14", parentId: "at-de-folder-library" },
    ];
    const atAssets: ScopeAsset[] = [
        { id: "at-de-asset-1", name: "home-stage.jpg", kind: "image", src: landscapeImage, folderId: "at-de-folder-stages", hash: "home-stage" },
        // Copied from the library before: reused
        {
            id: "at-de-asset-2",
            name: "team-stage.jpg",
            kind: "image",
            src: landscapeImage,
            folderId: "at-de-folder-library-about",
            originId: "team-stage",
            hash: "team-stage-v1",
        },
        {
            id: "at-de-asset-3",
            name: "anna-klein.jpg",
            kind: "image",
            src: portraitImage,
            folderId: "at-de-folder-library-about",
            originId: "portrait-anna",
            hash: "portrait-anna-v1",
        },
        {
            id: "at-de-asset-4",
            name: "max-mustermann.jpg",
            kind: "image",
            src: portraitImage,
            folderId: "at-de-folder-library-about",
            originId: "portrait-max",
            hash: "portrait-max-v1",
        },
        // An older version of the original: the new version is copied as an asset of its own
        {
            id: "at-de-asset-5",
            name: "office-vienna.jpg",
            kind: "image",
            src: interiorImage,
            folderId: "at-de-folder-library-about",
            originId: "office-vienna",
            hash: "office-vienna-v1",
        },
        // Same file name, other content, not from the library: not taken for the library's asset
        {
            id: "at-de-asset-6",
            name: "careers-stage.jpg",
            kind: "image",
            src: landscapeImage,
            folderId: "at-de-folder-stages",
            hash: "local-careers",
        },
    ];
    // English Austria has every asset of "About us" and its subpages
    const aboutAssetIds = [
        "team-stage",
        "office-vienna",
        "office-graz",
        "history-1998",
        "portrait-anna",
        "portrait-max",
        "portrait-lena",
        "careers-stage",
        "benefits-pdf",
        "application-pdf",
    ];
    const atEnAssets = aboutAssetIds.flatMap((assetId, index) => {
        const original = findLibraryAsset(assetId);
        return original ? [{ ...original, id: `at-en-asset-${index}`, folderId: "at-en-folder-library-about" }] : [];
    });
    return {
        [libraryScopeId]: { pages: libraryPages, assets: libraryAssets, folders: libraryAssetFolders },
        "at-de": { pages: regularTree("at-de", "Startseite"), assets: atAssets, folders: atFolders },
        "at-en": {
            pages: regularTree("at-en", "Home"),
            assets: atEnAssets,
            folders: [
                { id: "at-en-folder-library", name: "Content Library", parentId: null },
                { id: "at-en-folder-library-about", name: "About us – 2026-10-02", parentId: "at-en-folder-library" },
            ],
        },
        "de-de": { pages: regularTree("de-de", "Startseite"), assets: [], folders: [] },
        "ch-fr": { pages: regularTree("ch-fr", "Accueil"), assets: [], folders: [] },
        "ch-de": { pages: regularTree("ch-de", "Startseite"), assets: [], folders: [] },
    };
}

export function flattenPages(pages: ContentPage[]): ContentPage[] {
    return pages.flatMap((page) => [page, ...flattenPages(page.children ?? [])]);
}

export function findPageInTree(pages: ContentPage[], id: string) {
    return flattenPages(pages).find((page) => page.id === id);
}

export function findPageTrail(pages: ContentPage[], id: string): ContentPage[] | undefined {
    for (const page of pages) {
        if (page.id === id) {
            return [];
        }
        const trail = findPageTrail(page.children ?? [], id);
        if (trail) {
            return [page, ...trail];
        }
    }
    return undefined;
}

export function flattenBlocks(blocks: ContentBlock[]): ContentBlock[] {
    return blocks.flatMap((block) => [block, ...flattenBlocks(block.children ?? [])]);
}

export function getContentLibraryPageLabel(pageId: string) {
    switch (pageId) {
        case "dashboard":
            return "Overview";
        case "page-tree":
            return "Page tree";
        case "assets":
            return "Assets";
        case "main-navigation":
            return "Main navigation";
        case "redirects":
            return "Redirects";
    }
    if (pageId.startsWith("page-tree/")) {
        const id = pageId.slice("page-tree/".length);
        return flattenPages(libraryPages).find((page) => page.id === id)?.label;
    }
    return undefined;
}
