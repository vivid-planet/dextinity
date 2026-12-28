import { Icon } from "../../../components/icon/Icon";
import type { IconName } from "../../../components/icon/iconRegistry";
import type { SideNavGroup } from "../../../components/sideNav/SideNav";
import { interiorImage, portraitImage } from "../../sampleImages";
import { type AssetUsage, getDescendantFolderIds, type LibraryFolder } from "../cmsPrototype/assetLibrary/assetLibraryData";
import type { SitePage } from "../cmsPrototype/cmsData";
import { productAssetFolders, productAssets, productsPage } from "./contentLibraryProducts";
import { createAsset, createLibraryAsset, type ScopeAsset } from "./scopeAssets";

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

export type Role = "editor" | "libraryAdmin";

// Assets

const libraryAssetFolders: LibraryFolder[] = [
    { id: "lib-company", name: "Company", parentId: null, modified: "2026-11-05" },
    { id: "lib-people", name: "People", parentId: "lib-company", modified: "2026-10-12" },
    { id: "lib-documents", name: "Documents", parentId: null, modified: "2026-11-12" },
    { id: "lib-media", name: "Video", parentId: null, modified: "2026-10-01" },
    ...productAssetFolders,
];

const libraryAssets: ScopeAsset[] = [
    createLibraryAsset({ id: "team-stage", name: "team-stage.jpg", folderId: "lib-company", alt: "The team in front of the workshop" }),
    // The original was updated after Austria copied it, so Austria's copy has the old version
    createLibraryAsset({
        id: "office-vienna",
        name: "office-vienna.jpg",
        folderId: "lib-company",
        src: interiorImage,
        alt: "The office in Vienna",
        modified: "2026-11-05",
        contentHash: "office-vienna-v2",
    }),
    createLibraryAsset({ id: "office-graz", name: "office-graz.jpg", folderId: "lib-company", src: interiorImage, alt: "The office in Graz" }),
    createLibraryAsset({ id: "history-1998", name: "history-1998.jpg", folderId: "lib-company", alt: "The first office in 1998" }),
    createLibraryAsset({ id: "careers-stage", name: "careers-stage.jpg", folderId: "lib-company" }),
    createLibraryAsset({ id: "sustainability-stage", name: "sustainability-stage.jpg", folderId: "lib-company", alt: "Hills at sunset" }),
    // On no page, but still for everyone to copy
    createLibraryAsset({ id: "showroom", name: "showroom.jpg", folderId: "lib-company", src: interiorImage, alt: "The showroom" }),
    createLibraryAsset({ id: "showroom-2019", name: "showroom-2019.jpg", folderId: "lib-company", src: interiorImage, archived: true }),
    createLibraryAsset({ id: "portrait-anna", name: "anna-klein.jpg", folderId: "lib-people", src: portraitImage, alt: "Anna Klein" }),
    createLibraryAsset({ id: "portrait-max", name: "max-mustermann.jpg", folderId: "lib-people", src: portraitImage, alt: "Max Mustermann" }),
    createLibraryAsset({ id: "portrait-lena", name: "lena-berger.jpg", folderId: "lib-people", src: portraitImage, alt: "Lena Berger" }),
    createLibraryAsset({ id: "benefits-pdf", name: "benefits-overview.pdf", folderId: "lib-documents" }),
    createLibraryAsset({ id: "application-pdf", name: "application-guide.pdf", folderId: "lib-documents" }),
    createLibraryAsset({ id: "sustainability-report", name: "sustainability-report-2026.pdf", folderId: "lib-documents" }),
    createLibraryAsset({ id: "sustainability-video", name: "repair-day.mp4", folderId: "lib-media" }),
    ...productAssets,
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

export interface ContentPage extends SitePage {
    path: string;
    blocks: ContentBlock[];
    children?: ContentPage[];
}

interface EditedPage extends SitePage {
    blocks?: ContentBlock[];
    children?: EditedPage[];
}

/** The pages as the page tree returns them after a change: a page added there has no blocks yet, so it starts with a stage, and a link has none. */
export function toContentPages(pages: EditedPage[]): ContentPage[] {
    return pages.map((page) => ({
        ...page,
        path: page.path ?? "/",
        blocks: page.type === "link" ? [] : (page.blocks ?? [{ id: `${page.id}-stage`, type: "stage", title: page.label }]),
        children: page.children && toContentPages(page.children),
    }));
}

/** The pages editors see in the library: a page has to be published, and so do the pages above it. */
export function getPublishedPages(pages: ContentPage[]): ContentPage[] {
    return pages.filter(isPublished).map((page) => ({ ...page, children: page.children && getPublishedPages(page.children) }));
}

export function isPublished(page: SitePage) {
    return page.status == null || page.status === "published";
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
    productsPage,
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

function regularTree(scopeId: string, home: string, homeAssetId?: string): ContentPage[] {
    const id = (pageId: string) => `${scopeId}-${pageId}`;
    return [
        {
            id: id("home"),
            label: home,
            icon: <Icon name="home" />,
            status: "published",
            path: "/",
            blocks: [{ id: id("home-stage"), type: "stage", title: home, text: "Welcome.", assetId: homeAssetId }],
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
    folders: LibraryFolder[];
}

/** The content each scope starts with. Austria copied "About us" from the library before, so some of its assets are there already. */
export function getInitialContent(): Record<string, ScopeContent> {
    const atFolders: LibraryFolder[] = [
        { id: "at-de-folder-stages", name: "Stages", parentId: null, modified: "2026-10-20" },
        { id: "at-de-folder-library", name: "Content Library", parentId: null, modified: "2026-09-14" },
        { id: "at-de-folder-library-about", name: "About us – 2026-09-14", parentId: "at-de-folder-library", modified: "2026-09-14" },
    ];
    const copied = { folderId: "at-de-folder-library-about", modified: "2026-09-14", uploadedBy: "Max Mustermann" };
    const atAssets: ScopeAsset[] = [
        createAsset({ id: "at-de-asset-1", name: "home-stage.jpg", folderId: "at-de-folder-stages" }),
        // Copied from the library before: reused
        createAsset({ ...copied, id: "at-de-asset-2", name: "team-stage.jpg", originId: "team-stage", contentHash: "team-stage-v1" }),
        createAsset({
            ...copied,
            id: "at-de-asset-3",
            name: "anna-klein.jpg",
            src: portraitImage,
            originId: "portrait-anna",
            contentHash: "portrait-anna-v1",
        }),
        createAsset({
            ...copied,
            id: "at-de-asset-4",
            name: "max-mustermann.jpg",
            src: portraitImage,
            originId: "portrait-max",
            contentHash: "portrait-max-v1",
        }),
        // An older version of the original: the new version is copied as an asset of its own
        createAsset({
            ...copied,
            id: "at-de-asset-5",
            name: "office-vienna.jpg",
            src: interiorImage,
            originId: "office-vienna",
            contentHash: "office-vienna-v1",
        }),
        // Same file name, other content, not from the library: not taken for the library's asset
        createAsset({ id: "at-de-asset-6", name: "careers-stage.jpg", folderId: "at-de-folder-stages", contentHash: "local-careers" }),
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
        return original
            ? [
                  {
                      ...original,
                      id: `at-en-asset-${index}`,
                      folderId: "at-en-folder-library-about",
                      modified: "2026-10-02",
                      uploadedBy: "Max Mustermann",
                  },
              ]
            : [];
    });
    return {
        [libraryScopeId]: { pages: libraryPages, assets: libraryAssets, folders: libraryAssetFolders },
        "at-de": { pages: regularTree("at-de", "Startseite", "at-de-asset-1"), assets: atAssets, folders: atFolders },
        "at-en": {
            pages: regularTree("at-en", "Home"),
            assets: atEnAssets,
            folders: [
                { id: "at-en-folder-library", name: "Content Library", parentId: null, modified: "2026-10-02" },
                { id: "at-en-folder-library-about", name: "About us – 2026-10-02", parentId: "at-en-folder-library", modified: "2026-10-02" },
            ],
        },
        "de-de": { pages: regularTree("de-de", "Startseite"), assets: [], folders: [] },
        "ch-fr": { pages: regularTree("ch-fr", "Accueil"), assets: [], folders: [] },
        "ch-de": { pages: regularTree("ch-de", "Startseite"), assets: [], folders: [] },
    };
}

/** Where the pages show each asset, by the asset's id. */
export function getAssetUsages(pages: ContentPage[]): Map<string, AssetUsage[]> {
    const usages = new Map<string, AssetUsage[]>();
    for (const page of flattenPages(pages)) {
        for (const block of flattenBlocks(page.blocks)) {
            if (block.assetId != null) {
                const usage = { page: page.label, path: page.path, block: blockName(block), href: `#page-tree/${page.id}` };
                usages.set(block.assetId, [...(usages.get(block.assetId) ?? []), usage]);
            }
        }
    }
    return usages;
}

/**
 * What editors see of the library: the published pages with their assets, and the assets no page shows, unless they are archived. So
 * assets that only pages still in preparation show are missing, and so are the folders with nothing but missing assets.
 */
export function getEditorContent({ pages, assets, folders }: ScopeContent): ScopeContent {
    const publishedPages = getPublishedPages(pages);
    const usages = getAssetUsages(pages);
    const publishedUsages = getAssetUsages(publishedPages);
    const visibleAssets = assets.filter((asset) => publishedUsages.has(asset.id) || (!asset.archived && !usages.has(asset.id)));
    const visibleFolders = folders.filter((folder) => {
        const folderIds = [folder.id, ...getDescendantFolderIds(folders, folder.id)];
        const isInFolder = (asset: ScopeAsset) => folderIds.includes(asset.folderId);
        return !assets.some(isInFolder) || visibleAssets.some(isInFolder);
    });
    return { pages: publishedPages, assets: visibleAssets, folders: visibleFolders };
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
    if (pageId.startsWith("assets/")) {
        return findLibraryAsset(pageId.slice("assets/".length))?.name;
    }
    return undefined;
}
