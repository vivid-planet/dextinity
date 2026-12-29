import { createContext, type PropsWithChildren, useContext, useState } from "react";

import { applyScenario, getCopyId, lengthen, type Scenario } from "../../scenario";
import { type SitePage, siteTree } from "./cmsData";
import { setLinkablePages } from "./linkBlock";
import type { PageBlock } from "./pageBlocks";

export interface Redirect {
    id: string;
    source: string;
    target: string;
    type: "automatic" | "manual";
    comment: string;
    created: string;
    /** The page an automatic redirect was created for. */
    pageId?: string;
}

const initialRedirects: Redirect[] = [
    { id: "redirect-1", source: "/company", target: "/about-us", type: "manual", comment: "Old navigation", created: "12 Mar 2026" },
    { id: "redirect-2", source: "/team", target: "/about-us/team", type: "manual", comment: "Campaign link", created: "2 Jun 2026" },
];

function copyPages(pages: SitePage[], round: number): SitePage[] {
    return pages.map((page) => ({ ...page, id: getCopyId(page.id, round), children: page.children && copyPages(page.children, round) }));
}

function stretchPages(pages: SitePage[]): SitePage[] {
    return pages.map((page) => ({ ...page, label: lengthen(page.label), children: page.children && stretchPages(page.children) }));
}

function scenarioPages(scenario: Scenario) {
    // The tree has a single root, so a few pages are a few below it
    if (scenario === "few") {
        return siteTree.map((root) => ({ ...root, children: root.children?.slice(0, 2).map((page) => ({ ...page, children: undefined })) }));
    }
    return applyScenario(siteTree, scenario, {
        copy: (page, round) => ({ ...copyPages([page], round)[0], label: `${page.label} (${round + 1})` }),
        stretch: (page) => stretchPages([page])[0],
    });
}

/** Copied blocks, kept across the pages of the prototype so they can be pasted on another page. */
export interface BlockClipboard {
    blocks: PageBlock[];
    /** The page the blocks were copied from. */
    sourcePageLabel: string;
    wereCut?: boolean;
}

const blockClipboardKey = "dextinity-cms-prototype-block-clipboard-v3";

function readBlockClipboard(): BlockClipboard | null {
    try {
        const stored = sessionStorage.getItem(blockClipboardKey);
        return stored != null ? JSON.parse(stored) : null;
    } catch {
        return null;
    }
}

interface CmsSite {
    pages: SitePage[];
    /** The pages the scenario started with, before any change in the prototype. */
    initialPages: SitePage[];
    setPages: (pages: SitePage[] | ((pages: SitePage[]) => SitePage[])) => void;
    redirects: Redirect[];
    setRedirects: (redirects: Redirect[] | ((redirects: Redirect[]) => Redirect[])) => void;
    blockClipboard: BlockClipboard | null;
    setBlockClipboard: (clipboard: BlockClipboard) => void;
}

const CmsSiteContext = createContext<CmsSite | null>(null);

/**
 * Keeps the page tree and its redirects together while moving between the pages of the prototype, so that a page moved in the tree
 * still matches the redirect that moving it created.
 */
export function CmsSiteProvider({
    scenario,
    scopePages,
    children,
}: PropsWithChildren<{
    scenario: Scenario;
    /** The pages of another scope, which a prototype keeps itself, e.g. one that switches between scopes. */
    scopePages?: { pages: SitePage[]; setPages: (pages: SitePage[] | ((pages: SitePage[]) => SitePage[])) => void };
}>) {
    const [initialPages] = useState(() => scopePages?.pages ?? scenarioPages(scenario));
    const [ownPages, setOwnPages] = useState(initialPages);
    const pages = scopePages?.pages ?? ownPages;
    const setPages = scopePages?.setPages ?? setOwnPages;
    // During rendering, because the blocks rendered inside already describe where their links lead
    setLinkablePages(pages);
    const [redirects, setRedirects] = useState(initialRedirects);
    // Also in the session storage, so copied blocks survive reloading the frame, as with the system clipboard
    const [blockClipboard, setBlockClipboardState] = useState(readBlockClipboard);
    const setBlockClipboard = (clipboard: BlockClipboard) => {
        setBlockClipboardState(clipboard);
        try {
            sessionStorage.setItem(blockClipboardKey, JSON.stringify(clipboard));
        } catch {
            // Without storage, e.g. when it is blocked or full, the copied blocks last until the page is reloaded
        }
    };
    return (
        <CmsSiteContext.Provider value={{ pages, initialPages, setPages, redirects, setRedirects, blockClipboard, setBlockClipboard }}>
            {children}
        </CmsSiteContext.Provider>
    );
}

export function useCmsSite() {
    const site = useContext(CmsSiteContext);
    if (site == null) {
        throw new Error("useCmsSite needs a CmsSiteProvider around it.");
    }
    return site;
}
