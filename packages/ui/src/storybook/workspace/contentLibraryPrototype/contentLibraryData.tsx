import { Icon } from "../../../components/icon/Icon";
import type { IconName } from "../../../components/icon/iconRegistry";
import type { SideNavGroup } from "../../../components/sideNav/SideNav";
import type { TreeNode } from "../../../components/treeView/TreeView";
import { type LibraryAsset, libraryAssets, type LibraryFolder } from "../cmsPrototype/assetLibrary/assetLibraryData";
import type { SitePage } from "../cmsPrototype/cmsData";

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

interface Scope {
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
const scopes: Scope[] = [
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

// Assets

export interface ScopeContent {
    pages: SitePage[];
    /** The blocks of each page, by the page's id; the CMS's page tree keeps only the pages. */
    blocks: Record<string, ContentBlock[]>;
    assets: LibraryAsset[];
    folders: LibraryFolder[];
    /** The library asset each asset was copied from, by the asset's id; it stays the same across versions of the original. */
    origins: Record<string, string>;
}

const libraryDate = "2026-12-01";

function sampleOf(kind: LibraryAsset["kind"], index: number) {
    const samples = libraryAssets.filter((asset) => asset.kind === kind && !asset.archived);
    return samples[index % samples.length];
}

/** An asset of the library, drawn like the CMS's sample assets; `version` changes its content, as an update of the original does. */
function libraryAsset(id: string, name: string, folderId: string, sample: LibraryAsset, version = 1): LibraryAsset {
    return {
        ...sample,
        id,
        name,
        folderId,
        modified: libraryDate,
        uploadedBy: "Content Library team",
        usages: [],
        archived: false,
        alt: name.replace(/[-_]/g, " ").replace(/\.\w+$/, ""),
        title: "",
        contentHash: `${id}-v${version}`,
    };
}

const libraryAssetFolders: LibraryFolder[] = [
    { id: "lib-company", name: "Company", parentId: null, modified: libraryDate },
    { id: "lib-people", name: "People", parentId: null, modified: libraryDate },
    { id: "lib-documents", name: "Documents", parentId: null, modified: libraryDate },
    { id: "lib-video", name: "Video", parentId: null, modified: libraryDate },
];

const libraryAssetList: LibraryAsset[] = [
    libraryAsset("team-stage", "team-stage.jpg", "lib-company", sampleOf("image", 0)),
    // The original was updated after Austria copied it, so Austria's copy has the old version
    libraryAsset("office-vienna", "office-vienna.jpg", "lib-company", sampleOf("image", 1), 2),
    libraryAsset("office-graz", "office-graz.jpg", "lib-company", sampleOf("image", 2)),
    libraryAsset("history-1998", "history-1998.jpg", "lib-company", sampleOf("image", 3)),
    libraryAsset("portrait-anna", "anna-klein.jpg", "lib-people", sampleOf("image", 4)),
    libraryAsset("portrait-max", "max-mustermann.jpg", "lib-people", sampleOf("image", 5)),
    libraryAsset("portrait-lena", "lena-berger.jpg", "lib-people", sampleOf("image", 6)),
    libraryAsset("careers-stage", "careers-stage.jpg", "lib-company", sampleOf("image", 7)),
    libraryAsset("benefits-pdf", "benefits-overview.pdf", "lib-documents", sampleOf("document", 0)),
    libraryAsset("application-pdf", "application-guide.pdf", "lib-documents", sampleOf("document", 1)),
    libraryAsset("sustainability-stage", "sustainability-stage.jpg", "lib-company", sampleOf("image", 8)),
    libraryAsset("sustainability-report", "sustainability-report-2026.pdf", "lib-documents", sampleOf("document", 2)),
    libraryAsset("sustainability-video", "repair-day.mp4", "lib-video", sampleOf("video", 0)),
    libraryAsset("product-stage", "product-stage.jpg", "lib-company", sampleOf("image", 9)),
    libraryAsset("product-datasheet", "datasheet.pdf", "lib-documents", sampleOf("document", 3)),
];

export function findLibraryAsset(id: string) {
    return libraryAssetList.find((asset) => asset.id === id);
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

interface ContentPage extends TreeNode {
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

/** The pages as the CMS's page tree has them, and their blocks by page. */
function splitPages(pages: ContentPage[]): { pages: SitePage[]; blocks: Record<string, ContentBlock[]> } {
    const all = flattenPages(pages);
    const toSitePage = ({ blocks: _blocks, children, ...page }: ContentPage): SitePage => ({ ...page, children: children?.map(toSitePage) });
    return { pages: pages.map(toSitePage), blocks: Object.fromEntries(all.map((page) => [page.id, page.blocks])) };
}

/** The content each scope starts with. Austria copied "About us" from the library before, so some of its assets are there already. */
export function getInitialContent(): Record<string, ScopeContent> {
    const copyOf = (id: string, assetId: string, folderId: string, version = 1): LibraryAsset => {
        const original = findLibraryAsset(assetId) ?? libraryAssetList[0];
        return { ...original, id, folderId, modified: "2026-09-14", contentHash: `${assetId}-v${version}` };
    };
    const austriaGerman: ScopeContent = {
        ...splitPages(regularTree("at-de", "Startseite")),
        folders: [
            { id: "at-de-folder-stages", name: "Stages", parentId: null, modified: "2026-05-02" },
            { id: "at-de-folder-library", name: "Content Library", parentId: null, modified: "2026-09-14" },
            { id: "at-de-folder-library-about", name: "About us – 2026-09-14", parentId: "at-de-folder-library", modified: "2026-09-14" },
        ],
        assets: [
            { ...sampleOf("image", 10), id: "at-de-home-stage", name: "home-stage.jpg", folderId: "at-de-folder-stages", usages: [] },
            // Copied from the library before: reused
            copyOf("at-de-team-stage", "team-stage", "at-de-folder-library-about"),
            copyOf("at-de-anna", "portrait-anna", "at-de-folder-library-about"),
            copyOf("at-de-max", "portrait-max", "at-de-folder-library-about"),
            // An older version of the original: the new version is copied as an asset of its own
            copyOf("at-de-office-vienna", "office-vienna", "at-de-folder-library-about", 1),
            // Same file name, other content, not from the library: not taken for the library's asset
            { ...sampleOf("image", 11), id: "at-de-careers-stage", name: "careers-stage.jpg", folderId: "at-de-folder-stages", usages: [] },
        ],
        origins: {
            "at-de-team-stage": "team-stage",
            "at-de-anna": "portrait-anna",
            "at-de-max": "portrait-max",
            "at-de-office-vienna": "office-vienna",
        },
    };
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
    const austriaEnglishAssets = aboutAssetIds.map((assetId) => ({
        ...copyOf(`at-en-${assetId}`, assetId, "at-en-folder-library-about"),
        contentHash: findLibraryAsset(assetId)?.contentHash ?? assetId,
    }));
    const empty = { assets: [], folders: [], origins: {} };
    return {
        [libraryScopeId]: {
            ...splitPages(libraryPages),
            assets: libraryAssetList,
            folders: libraryAssetFolders,
            origins: Object.fromEntries(libraryAssetList.map((asset) => [asset.id, asset.id])),
        },
        "at-de": austriaGerman,
        "at-en": {
            ...splitPages(regularTree("at-en", "Home")),
            assets: austriaEnglishAssets,
            folders: [
                { id: "at-en-folder-library", name: "Content Library", parentId: null, modified: "2026-10-02" },
                { id: "at-en-folder-library-about", name: "About us – 2026-10-02", parentId: "at-en-folder-library", modified: "2026-10-02" },
            ],
            origins: Object.fromEntries(aboutAssetIds.map((assetId) => [`at-en-${assetId}`, assetId])),
        },
        "de-de": { ...splitPages(regularTree("de-de", "Startseite")), ...empty },
        "ch-fr": { ...splitPages(regularTree("ch-fr", "Accueil")), ...empty },
        "ch-de": { ...splitPages(regularTree("ch-de", "Startseite")), ...empty },
    };
}

export function flattenPages<Page extends { children?: Page[] }>(pages: Page[]): Page[] {
    return pages.flatMap((page) => [page, ...flattenPages(page.children ?? [])]);
}

export function findPageInTree(pages: SitePage[], id: string) {
    return flattenPages(pages).find((page) => page.id === id);
}

export function findPageTrail(pages: SitePage[], id: string): SitePage[] | undefined {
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
