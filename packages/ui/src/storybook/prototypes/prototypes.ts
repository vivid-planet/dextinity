import { getCmsPageLabel } from "./cmsPrototype/cmsData";
import { getContentLibraryPageLabel } from "./contentLibraryPrototype/contentLibraryData";
import { contentLibraryMenus } from "./contentLibraryPrototype/contentLibraryOptions";
import { getHistoryPageLabel } from "./historyPrototype/historyData";
import { historyMenus } from "./historyPrototype/historyOptions";

/** A switch between the cases of a prototype, e.g. the user's role, which isn't part of its design. */
export interface PrototypeMenu {
    key: string;
    label: string;
    /** Stored as `workbench-menu-<story id>-<key>`, where the Workbench changes it. */
    setting: {
        storageKey: string;
        defaultValue: string;
        options: { value: string; title: string }[];
        get: () => string;
        store: (value: unknown) => void;
    };
}

/** A clickable prototype of an app, which `PrototypeApp` shows. */
export interface Prototype {
    appName: string;
    startPageId: string;
    /** The pages with a design, in the order of the navigation; the other entries of the navigation show a placeholder. */
    designedPageIds: string[];
    /** The label of a page the prototype knows, `undefined` for any other id. */
    getPageLabel: (pageId: string) => string | undefined;
    /** The switches the Workbench shows while the prototype is open. */
    menus?: PrototypeMenu[];
}

export const cmsPrototype: Prototype = {
    appName: "Website CMS",
    startPageId: "dashboard",
    designedPageIds: [
        "dashboard",
        "page-tree",
        "page-tree/home",
        "news",
        "news/article-1",
        "assets",
        "redirects",
        // The asset detail page in every format, from the library's demo folder
        "assets/landscape-3x2-6000x4000",
        "assets/landscape-16x9-1920x1080",
        "assets/ultrawide-21x9-5040x2160",
        "assets/panorama-10x3-4000x1200",
        "assets/square-1x1-3000x3000",
        "assets/portrait-3x4-3000x4000",
        "assets/portrait-2x3-4000x6000",
        "assets/portrait-9x16-1080x1920",
        "assets/small-icon-128x128",
        "assets/transparent-png-2400x1200",
        "assets/document-portrait-a4-3-pages",
        "assets/document-landscape-slides-12-pages",
        "assets/video-landscape-16x9-0-42",
        "assets/video-portrait-9x16-0-15",
        "assets/audio-0-34",
    ],
    getPageLabel: getCmsPageLabel,
};

export const contentLibraryPrototype: Prototype = {
    appName: "Content Library",
    startPageId: "page-tree",
    designedPageIds: [
        "page-tree",
        "page-tree/about",
        "page-tree/locations",
        "page-tree/sustainability",
        "page-tree/products",
        "page-tree/focus-one",
        "page-tree/liftwork-pro",
        "page-tree/teamblock-4",
        "page-tree/cornerflow-studio",
        "assets",
        "assets/team-stage",
        "assets/focus-one-datasheet",
        "assets/sustainability-video",
    ],
    getPageLabel: getContentLibraryPageLabel,
    menus: contentLibraryMenus,
};

export const historyPrototype: Prototype = {
    appName: "Product Catalog",
    startPageId: "history",
    designedPageIds: [
        "products",
        "products/liftwork-pro",
        "products/desk-lamp",
        "history",
        "history/liftwork-pro",
        "history/desk-lamp",
        "history/focus-mini",
        "history/example-woodworks",
    ],
    getPageLabel: getHistoryPageLabel,
    menus: historyMenus,
};
