import { type ContentStatus, flattenPages, type SitePage } from "./cmsData";
import type { Redirect } from "./CmsSiteContext";

/** With `keepTrailingHyphen`, for a slug being typed: its trailing hyphen is where the next word starts. */
export function slugify(name: string, { keepTrailingHyphen = false }: { keepTrailingHyphen?: boolean } = {}) {
    const slug = name
        .toLowerCase()
        .replace(/ä/g, "ae")
        .replace(/ö/g, "oe")
        .replace(/ü/g, "ue")
        .replace(/ß/g, "ss")
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+/, "");
    return keepTrailingHyphen ? slug : completeSlug(slug);
}

/** The slug without the trailing hyphen it may have while being typed. */
export function completeSlug(slug: string) {
    return slug.replace(/-+$/, "");
}

export function findInTree(pages: SitePage[], id: string): SitePage | undefined {
    for (const page of pages) {
        if (page.id === id) {
            return page;
        }
        const found = findInTree(page.children ?? [], id);
        if (found != null) {
            return found;
        }
    }
    return undefined;
}

export function updatePages(pages: SitePage[], ids: string[], update: (page: SitePage) => SitePage): SitePage[] {
    return pages.map((page) => {
        const children = page.children && updatePages(page.children, ids, update);
        const withChildren = children === page.children ? page : { ...page, children };
        return ids.includes(page.id) ? update(withChildren) : withChildren;
    });
}

export function setStatus(pages: SitePage[], ids: string[], status: ContentStatus) {
    return updatePages(pages, ids, (page) => ({ ...page, status }));
}

/** Removes the pages and, with them, the pages below them. */
export function removePages(pages: SitePage[], ids: string[]): SitePage[] {
    return pages
        .filter((page) => !ids.includes(page.id))
        .map((page) => (page.children ? { ...page, children: removePages(page.children, ids) } : page));
}

export function addChild(pages: SitePage[], parentId: string | null, child: SitePage): SitePage[] {
    if (parentId == null) {
        return [...pages, child];
    }
    return updatePages(pages, [parentId], (page) => ({ ...page, children: [...(page.children ?? []), child] }));
}

/** The ids of the pages and all pages below them. */
export function withDescendantIds(pages: SitePage[], ids: string[]): string[] {
    const result: string[] = [];
    const visit = (page: SitePage, isIncluded: boolean) => {
        const included = isIncluded || ids.includes(page.id);
        if (included) {
            result.push(page.id);
        }
        for (const child of page.children ?? []) {
            visit(child, included);
        }
    };
    for (const page of pages) {
        visit(page, false);
    }
    return result;
}

let copyCounter = 0;

/** A copy of the page with the pages below it, at the path, with the paths below it rebuilt from it. */
function copyTree(page: SitePage, path: string | undefined): SitePage {
    copyCounter += 1;
    const childBasePath = path == null || path === "/" ? "" : path;
    return {
        ...page,
        id: `${page.id}-copy-${copyCounter}`,
        path,
        status: "unpublished",
        icon: undefined,
        children: page.children?.map((child) =>
            copyTree(child, child.type === "link" ? child.path : `${childBasePath}/${child.path?.split("/").pop() ?? "page"}`),
        ),
    };
}

/** The paths of the pages below the page, relative to its path, as copyTree builds them. */
function subpagePathSuffixes(page: SitePage): string[] {
    return (page.children ?? []).flatMap((child) => {
        if (child.type === "link") {
            return [];
        }
        const suffix = `/${child.path?.split("/").pop() ?? "page"}`;
        return [suffix, ...subpagePathSuffixes(child).map((childSuffix) => `${suffix}${childSuffix}`)];
    });
}

function getUnusedPath(page: SitePage, path: string | undefined, usedPaths: Set<string | undefined>) {
    if (page.type === "link" || path == null) {
        return path;
    }
    const suffixes = subpagePathSuffixes(page);
    const isUsed = (candidate: string) => usedPaths.has(candidate) || suffixes.some((suffix) => usedPaths.has(`${candidate}${suffix}`));
    let unusedPath = path;
    for (let number = 1; isUsed(unusedPath); number++) {
        unusedPath = number === 1 ? `${path}-copy` : `${path}-copy-${number}`;
    }
    usedPaths.add(unusedPath);
    return unusedPath;
}

/**
 * Puts a copy of each page, with the pages below it, right after the page. A page below another chosen page is copied with that one.
 * Copies start unpublished.
 */
export function duplicatePages(pages: SitePage[], ids: string[], redirects: Redirect[] = []): { pages: SitePage[]; copyIds: string[] } {
    const copyIds: string[] = [];
    const usedPaths = new Set([...flattenPages(pages).map((page) => page.path), ...manualRedirectSources(redirects)]);
    const duplicate = (siblings: SitePage[]): SitePage[] =>
        siblings.flatMap((page) => {
            if (ids.includes(page.id)) {
                const copy = { ...copyTree(page, getUnusedPath(page, page.path, usedPaths)), label: `${page.label} (copy)` };
                copyIds.push(copy.id);
                return [page, copy];
            }
            return [page.children ? { ...page, children: duplicate(page.children) } : page];
        });
    return { pages: duplicate(pages), copyIds };
}

/** The pages above a page, from the root; `undefined` when the page isn't in the tree. */
export function findTrail(pages: SitePage[], id: string): SitePage[] | undefined {
    for (const page of pages) {
        if (page.id === id) {
            return [];
        }
        const trail = findTrail(page.children ?? [], id);
        if (trail != null) {
            return [page, ...trail];
        }
    }
    return undefined;
}

/**
 * Inserts copies of the pages, with the pages below them, as the last children of the target. A page below another copied page comes
 * along with that one. Copies start unpublished; their paths follow the target's.
 */
export function pastePages(pages: SitePage[], ids: string[], targetId: string, redirects: Redirect[] = []): { pages: SitePage[]; copyIds: string[] } {
    const target = findInTree(pages, targetId);
    if (target == null) {
        return { pages, copyIds: [] };
    }
    const topLevelIds = ids.filter((id) => !(findTrail(pages, id) ?? []).some((ancestor) => ids.includes(ancestor.id)));
    const targetPath = localParentPath([...(findTrail(pages, targetId) ?? []), target]);
    const usedPaths = new Set([...flattenPages(pages).map((page) => page.path), ...manualRedirectSources(redirects)]);
    const copies = topLevelIds.flatMap((id) => {
        const page = findInTree(pages, id);
        if (page == null) {
            return [];
        }
        const path = page.type === "link" ? page.path : `${targetPath}/${page.path?.split("/").pop() ?? "page"}`;
        return [copyTree(page, getUnusedPath(page, path, usedPaths))];
    });
    return {
        pages: updatePages(pages, [targetId], (page) => ({ ...page, children: [...(page.children ?? []), ...copies] })),
        copyIds: copies.map((copy) => copy.id),
    };
}

export interface PathChange {
    pageId: string;
    from: string;
    to: string;
}

function rebasePaths(page: SitePage, parentPath: string, changes: PathChange[], slug = page.path?.split("/").pop() ?? page.id): SitePage {
    const isLink = page.type === "link";
    const path = isLink ? page.path : `${parentPath}/${slug}`;
    // A page that was a link page until now had no local address that could redirect
    if (!isLink && page.path?.startsWith("/") && path != null && path !== page.path) {
        changes.push({ pageId: page.id, from: page.path, to: path });
    }
    const childParentPath = isLink || path == null || path === "/" ? parentPath : path;
    return { ...page, path, children: page.children?.map((child) => rebasePaths(child, childParentPath, changes)) };
}

/**
 * The path the pages below the last page of the trail continue from. A link page's URL is on another host, so the pages below it take
 * the path of the nearest page above it with a local path.
 */
export function localParentPath(trail: SitePage[]) {
    const pathParent = trail.findLast((page) => page.type !== "link");
    return pathParent?.path == null || pathParent.path === "/" ? "" : pathParent.path;
}

/** The local paths of the changed pages that other pages already have. */
function findTakenPaths(otherPages: SitePage[], changedPages: SitePage[]) {
    const otherPaths = new Set(flattenPages(otherPages).map((page) => page.path));
    return flattenPages(changedPages).flatMap((page) => (page.type !== "link" && page.path != null && otherPaths.has(page.path) ? [page.path] : []));
}

/**
 * Moves the pages, with the pages below them, before or after the target or inside it as its last children, or to the end of the top
 * level without a target, and builds their paths
 * anew below their new parent, or below the nearest page above it with a local path when the parent is a link page. Link pages keep
 * their URL. Returns the old and new path of every page whose path changed, for the redirects, and the new paths that other pages
 * already have, in which case the move must not happen.
 */
export function movePages(
    pages: SitePage[],
    ids: string[],
    targetId: string | null,
    position: "before" | "after" | "inside",
): { pages: SitePage[]; parent: SitePage | undefined; pathChanges: PathChange[]; takenPaths: string[] } {
    const topLevelIds = ids.filter((id) => !(findTrail(pages, id) ?? []).some((ancestor) => ids.includes(ancestor.id)));
    const moved = topLevelIds.flatMap((id) => {
        const page = findInTree(pages, id);
        return page != null ? [page] : [];
    });
    const remaining = removePages(pages, topLevelIds);
    const targetTrail = targetId != null ? (findTrail(remaining, targetId) ?? []) : [];
    const target = targetId != null ? findInTree(remaining, targetId) : undefined;
    const parentTrail = position === "inside" && target != null ? [...targetTrail, target] : targetTrail;
    const parent = parentTrail.at(-1);
    const pathChanges: PathChange[] = [];
    const rebased = moved.map((page) => rebasePaths(page, localParentPath(parentTrail), pathChanges));
    const takenPaths = findTakenPaths(remaining, rebased);

    const insert = (siblings: SitePage[]): SitePage[] =>
        siblings.flatMap((page) => {
            if (page.id === targetId) {
                if (position === "inside") {
                    return [{ ...page, children: [...(page.children ?? []), ...rebased] }];
                }
                return position === "before" ? [...rebased, page] : [page, ...rebased];
            }
            return [page.children ? { ...page, children: insert(page.children) } : page];
        });

    return { pages: targetId != null ? insert(remaining) : [...remaining, ...rebased], parent, pathChanges, takenPaths };
}

export type DocumentType = "page" | "link" | "predefined";

const predefinedTemplate = "Predefined page";

export function documentTypeOf(page: SitePage): DocumentType {
    return page.type === "link" ? "link" : page.template === predefinedTemplate ? "predefined" : "page";
}

export interface PageSettings {
    name: string;
    slug: string;
    /** The URL a link page leads to. */
    linkTarget: string;
    documentType: DocumentType;
    hiddenInMenu: boolean;
    /** The template of a content page; other document types have a fixed one. */
    template?: string;
}

export function templateFor(documentType: DocumentType, template?: string) {
    return documentType === "predefined" ? predefinedTemplate : template === predefinedTemplate || template == null ? "Content page" : template;
}

/**
 * Applies the settings to the page. A new slug or document type builds the paths of the page and the pages below it anew, like moving
 * does. Returns the old and new path of every page whose path changed, for the redirects, the change of a link page's URL, for the
 * redirects that lead to it, the new paths that other pages already have, in which case the change must not happen, and all new local
 * paths.
 */
export function changePageSettings(
    pages: SitePage[],
    id: string,
    settings: PageSettings,
): { pages: SitePage[]; pathChanges: PathChange[]; linkTargetChanges: PathChange[]; takenPaths: string[]; newPaths: string[] } {
    const page = findInTree(pages, id);
    if (page == null) {
        return { pages, pathChanges: [], linkTargetChanges: [], takenPaths: [], newPaths: [] };
    }
    const isLink = settings.documentType === "link";
    const updated: SitePage = {
        ...page,
        label: settings.name,
        hiddenInMenu: settings.hiddenInMenu,
        type: isLink ? "link" : page.type === "link" ? undefined : page.type,
        path: isLink ? settings.linkTarget : page.path,
        template: isLink ? page.template : templateFor(settings.documentType, settings.template ?? page.template),
    };
    const pathChanges: PathChange[] = [];
    // The home page stays at the root of the site
    const slug = page.path === "/" ? "" : completeSlug(settings.slug);
    const rebased = rebasePaths(updated, localParentPath(findTrail(pages, id) ?? []), pathChanges, slug);
    // The page's old address leads to the link's URL, so links to it and earlier redirects still arrive somewhere
    if (isLink && page.type !== "link" && page.path?.startsWith("/") && settings.linkTarget !== "") {
        pathChanges.unshift({ pageId: id, from: page.path, to: settings.linkTarget });
    }
    // The redirects from the address the page had before it became a link follow its URL, or its address when it becomes a page again
    const linkTargetChanges =
        page.type === "link" && page.path != null && rebased.path != null && rebased.path !== page.path
            ? [{ pageId: id, from: page.path, to: rebased.path }]
            : [];
    return {
        pages: updatePages(pages, [id], () => rebased),
        pathChanges,
        linkTargetChanges,
        takenPaths: findTakenPaths(removePages(pages, [id]), [rebased]),
        // Also the path of a link page that becomes a page again, which has no old local path to change from
        newPaths: flattenPages([rebased]).flatMap((changed) =>
            changed.type !== "link" && changed.path != null && changed.path !== findInTree(pages, changed.id)?.path ? [changed.path] : [],
        ),
    };
}

function localPagePaths(pages: SitePage[]) {
    return new Set(flattenPages(pages).flatMap((page) => (page.type !== "link" && page.path != null ? [page.path] : [])));
}

/**
 * The path changes that get a redirect. A subpage of a page that becomes a link can take over the page's old address, which then leads to
 * the subpage instead.
 */
export function redirectingPathChanges(pathChanges: PathChange[], pages: SitePage[]) {
    const pagePaths = localPagePaths(pages);
    return pathChanges.filter((pathChange) => !pagePaths.has(pathChange.from));
}

/**
 * Adds an automatic redirect from every old path to the new one. Automatic redirects to an old path, or to the old URL of a link page
 * they were created for, lead to the new one instead and from then on belong to the page they lead to. Automatic redirects from a path a
 * page has now go away.
 */
export function redirectsAfterPathChanges(
    redirects: Redirect[],
    pathChanges: PathChange[],
    comment: string,
    { pages, linkTargetChanges = [] }: { pages: SitePage[]; linkTargetChanges?: PathChange[] },
): Redirect[] {
    const pagePaths = localPagePaths(pages);
    const createdRedirects = redirectingPathChanges(pathChanges, pages).map((pathChange) => ({
        id: `redirect-${pathChange.pageId}-${Date.now()}`,
        source: pathChange.from,
        target: pathChange.to,
        type: "automatic" as const,
        comment,
        created: "Today",
        pageId: pathChange.pageId,
    }));
    const pathChangeTo = new Map(pathChanges.map((pathChange) => [pathChange.from, pathChange]));
    const updatedRedirects = redirects
        .filter((redirect) => !(redirect.type === "automatic" && pagePaths.has(redirect.source)))
        .map((redirect) => {
            if (redirect.type !== "automatic") {
                return redirect;
            }
            // A URL isn't unique like a path, so only the redirects of the link page itself follow its new URL
            const change =
                linkTargetChanges.find(
                    (linkTargetChange) => linkTargetChange.pageId === redirect.pageId && linkTargetChange.from === redirect.target,
                ) ?? pathChangeTo.get(redirect.target);
            return change == null ? redirect : { ...redirect, target: change.to, pageId: change.pageId };
        });
    return [...createdRedirects, ...updatedRedirects];
}

function manualRedirectSources(redirects: Redirect[]) {
    return redirects.filter((redirect) => redirect.type === "manual").map((redirect) => redirect.source);
}

/**
 * The paths that a manual redirect leads away from. A page there would never be reached, so a page can't get one of these paths until the
 * redirect is deleted. Automatic redirects go away by themselves when a page gets their path.
 */
export function findRedirectedPaths(redirects: Redirect[], paths: Array<string | undefined>) {
    const sources = new Set(manualRedirectSources(redirects));
    return paths.filter((path): path is string => path != null && sources.has(path));
}
