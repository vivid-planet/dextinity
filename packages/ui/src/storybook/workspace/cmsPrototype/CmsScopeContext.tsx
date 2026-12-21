import { createContext, type ReactNode, useContext } from "react";

import type { IconName } from "../../../components/icon/iconRegistry";
import type { SitePage } from "./cmsData";

/** An action a prototype adds to a page of the page tree, e.g. "Copy to…" in the Content Library. */
export interface CmsPageAction {
    label: string;
    icon: IconName;
    onClick: (page: SitePage) => void;
    disabled?: boolean;
    disabledReason?: string;
}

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
    /** Added to each page's menu and detail. */
    pageActions?: CmsPageAction[];
    /** The asset library belongs to the scope, instead of being global. */
    assetsInScope?: boolean;
}

export const CmsScopeContext = createContext<CmsScope | null>(null);

export function useCmsScope() {
    return useContext(CmsScopeContext);
}
