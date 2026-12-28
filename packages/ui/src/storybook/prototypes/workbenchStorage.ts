import { getOriginalId } from "../scenario";
import type { Prototype } from "./prototypes";

// The Workbench of `@vivid/dextinity-workbench` shows the prototypes of this Storybook. This package can't depend on it, so the
// prototype writes what the Workbench reads from the browser's storage itself, in the keys and shapes the package's README documents
// under "Prototypes without the package"
const manifestsKey = "dextinity-workbench-prototypes";
const flowEdgesKey = "dextinity-ui-workspace-flow-edges";

interface PageAncestor {
    id: string;
    label: string;
    pageId?: string;
}

interface PrototypeManifest {
    id: string;
    appName: string;
    startPageId: string;
    designedPageIds: string[];
    pages: Record<string, { label: string; ancestors: PageAncestor[] }>;
    templates: { value: string; label: string }[];
    menus?: { key: string; label: string; options: Record<string, string>; defaultValue: string }[];
}

/** How the prototype went from one page to another: a link on the page or the app's navigation. */
export type FlowEdgeKind = "link" | "navigation";

interface FlowEdge {
    prototypeId: string;
    from: string;
    to: string;
    kind: FlowEdgeKind;
}

/** The id the Workbench knows the prototype by: the story's id in Storybook's `iframe.html`. */
export function getPrototypeId(location: Pick<Location, "search" | "pathname">) {
    return new URLSearchParams(location.search).get("id") ?? location.pathname;
}

// A detail page `<section>/<id>` is below its section's page, e.g. `news/article-1` below `news`
function getPageAncestors(pageId: string, getPageLabel: (pageId: string) => string | undefined): PageAncestor[] {
    const sections = pageId.split("/").slice(0, -1);
    return sections.flatMap((_, index) => {
        const ancestorId = sections.slice(0, index + 1).join("/");
        const label = getPageLabel(ancestorId);
        return label == null ? [] : [{ id: ancestorId, label, pageId: ancestorId }];
    });
}

export function createPrototypeManifest(id: string, prototype: Prototype): PrototypeManifest {
    const pageIds = new Set(prototype.designedPageIds);
    for (const pageId of prototype.designedPageIds) {
        for (const ancestor of getPageAncestors(pageId, prototype.getPageLabel)) {
            pageIds.add(ancestor.id);
        }
    }
    return {
        id,
        appName: prototype.appName,
        startPageId: prototype.startPageId,
        designedPageIds: prototype.designedPageIds,
        pages: Object.fromEntries(
            [...pageIds].map((pageId) => [
                pageId,
                { label: prototype.getPageLabel(pageId) ?? pageId, ancestors: getPageAncestors(pageId, prototype.getPageLabel) },
            ]),
        ),
        templates: [],
        menus: prototype.menus?.map(({ key, label, setting }) => ({
            key,
            label,
            options: Object.fromEntries(setting.options.map(({ value, title }) => [value, title])),
            defaultValue: setting.defaultValue,
        })),
    };
}

function readList<Item>(key: string): Item[] {
    try {
        const stored: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
        return Array.isArray(stored) ? (stored as Item[]) : [];
    } catch {
        return [];
    }
}

function writeList<Item>(key: string, items: Item[]) {
    try {
        localStorage.setItem(key, JSON.stringify(items));
    } catch {
        // Without storage, e.g. in a sandboxed frame, the Workbench shows the prototype as one page
    }
}

/** Lists the prototype's pages in the Workbench, replacing what it stored for the prototype before. */
export function storePrototypeManifest(manifest: PrototypeManifest) {
    const stored = readList<PrototypeManifest>(manifestsKey);
    const own = stored.find((candidate) => candidate.id === manifest.id);
    if (own && JSON.stringify(own) === JSON.stringify(manifest)) {
        return;
    }
    writeList(manifestsKey, [...stored.filter((candidate) => candidate.id !== manifest.id), manifest]);
}

/** Records a way through the prototype for the Workbench's flow map, once. */
export function addFlowEdge(foundEdge: FlowEdge) {
    // An extra entry of the `many` scenario opens its original's page, which is the page on the map
    const edge = { ...foundEdge, from: getOriginalId(foundEdge.from), to: getOriginalId(foundEdge.to) };
    if (edge.from === edge.to) {
        return;
    }
    const stored = readList<FlowEdge>(flowEdgesKey);
    const known = stored.some(
        (candidate) =>
            candidate.prototypeId === edge.prototypeId && candidate.from === edge.from && candidate.to === edge.to && candidate.kind === edge.kind,
    );
    if (!known) {
        writeList(flowEdgesKey, [...stored, edge]);
    }
}
