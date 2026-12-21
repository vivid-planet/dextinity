import { createContext, type ReactNode, useContext } from "react";

import type { IconName } from "../../../components/icon/iconRegistry";
import type { LibraryAsset } from "./assetLibrary/assetLibraryData";
import type { SitePage } from "./cmsData";

/** An action a prototype adds to the pages or assets of a scope, e.g. "Copy to…" in the Content Library. */
interface CmsScopeAction<Item> {
    label: string;
    icon: IconName;
    /** Gets the page or asset it was chosen for, or the selection, from the bulk action bar. */
    onClick: (items: Item[]) => void;
    disabled?: boolean;
    disabledReason?: string;
}

export type CmsPageAction = CmsScopeAction<SitePage>;

/**
 * How a prototype built on the CMS shows its pages for the scope it is in, e.g. the Content Library, which editors browse and copy from
 * but don't change. Without it, the page tree and the assets are the CMS's own.
 */
export interface CmsScope {
    /** The scope in the headers, e.g. "Content Library" or "Austria · German". */
    label: string;
    /** The page tree's title; without it, "Page tree". */
    pageTreeTitle?: string;
    pageTreeSubtitle?: string;
    /** Shown above the page tree, e.g. why the user can't change it. */
    pageTreeNotice?: ReactNode;
    /** The user can view the pages, but not add, change, move, or delete them. */
    readOnly?: boolean;
    /** Only published pages, as the website shows them, e.g. for editors browsing the Content Library. */
    onlyPublished?: boolean;
    /** Added to each page's row, menu and detail, and to the bulk action bar. */
    pageActions?: CmsPageAction[];
    /** Added to each file's menu and detail page, and to the bulk action bar. */
    assetActions?: CmsScopeAction<LibraryAsset>[];
    /** The asset library belongs to the scope, instead of being global. */
    assetsInScope?: boolean;
    /** The user can view and download the assets, but not upload, change, move, or delete them. */
    assetsReadOnly?: boolean;
}

export const CmsScopeContext = createContext<CmsScope | null>(null);

export function useCmsScope() {
    return useContext(CmsScopeContext);
}
