import type { BlockInterface } from "../blocks/types";
import { collectChildRoutes } from "./blockRoutes";

type DamFileReference = {
    id: string;
    name: string;
};

type LinkReference = { pageTreeNodeId: string; name: string; path?: string } | { url: string } | { email: string } | { phone: string };

type VideoReference = {
    platform: "youtube" | "vimeo";
    identifier: string;
};

type BlockOutline = {
    key: string;
    /** Where the edit tools find the block, see `resolveBlockRoute`. */
    route?: string;
    type?: string;
    hidden?: true;
    files?: DamFileReference[];
    links?: LinkReference[];
    videos?: VideoReference[];
    fields?: BlockFields;
    childBlocks?: ChildBlocks;
    textContents?: string[];
    blocks?: BlockOutline[];
};

type ScalarValue = string | number | boolean;

/** A block's own fields by name, which an update of the block sets in its props. */
type BlockFields = { [name: string]: ScalarValue | Array<ScalarValue | Record<string, ScalarValue>> };

/**
 * The blocks inside a block that aren't in a list, e.g. of a block field or the active variant of a one-of block, by the segment that
 * continues the route below the block, e.g. `{ title: { route: "content/<key>/title", fields: { text: "…" } } }`.
 */
type ChildBlocks = { [segment: string]: ChildBlockDetails };

type ChildBlockDetails = { route?: string; fields?: BlockFields; childBlocks?: ChildBlocks };

type BlockDetails = {
    fields?: BlockFields;
    childBlocks?: ChildBlocks;
    /** The texts of `extractTextContents` that aren't the value of a field, e.g. of rich text. */
    textContents?: string[];
};

/** The state of each outlined block, the props of its list item, by which the block's details are found. */
type OutlinedStates = WeakMap<BlockOutline, object>;

type CollectResult = {
    blocks: BlockOutline[];
    files: DamFileReference[];
    links: LinkReference[];
    videos: VideoReference[];
};

const emptyResult: CollectResult = { blocks: [], files: [], links: [], videos: [] };

const mergeResults = (results: CollectResult[]): CollectResult => {
    return {
        blocks: results.flatMap((result) => result.blocks),
        files: results.flatMap((result) => result.files),
        links: results.flatMap((result) => result.links),
        videos: results.flatMap((result) => result.videos),
    };
};

const isChildBlockState = (value: object): value is { key: string; type?: unknown; visible?: unknown; props: unknown } => {
    return typeof (value as { key?: unknown }).key === "string" && "props" in value;
};

// Block states can embed React elements (e.g. a layout option's preview element), whose component
// objects are self-referential, and may contain class instances — neither must be walked.
const isPlainDataObject = (value: unknown): value is Record<string, unknown> => {
    if (value == null || typeof value !== "object" || "$$typeof" in value) {
        return false;
    }
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
};

const isOptionalBlockState = (value: object): value is { visible: boolean; block: unknown } => {
    return typeof (value as { visible?: unknown }).visible === "boolean" && "block" in value;
};

const isDamFile = (value: unknown): value is { id: string; name: string } => {
    return (
        value != null &&
        typeof value === "object" &&
        typeof (value as { id?: unknown }).id === "string" &&
        typeof (value as { name?: unknown }).name === "string"
    );
};

const isTargetPage = (value: unknown): value is { id: string; name: string; path?: string } => {
    return (
        value != null &&
        typeof value === "object" &&
        typeof (value as { id?: unknown }).id === "string" &&
        typeof (value as { name?: unknown }).name === "string"
    );
};

// A one-of block (e.g. media or a link) keeps the states of all its variants; only the active one is rendered.
const isOneOfBlockState = (value: object): value is { attachedBlocks: { type: string; props: unknown }[]; activeType?: string } => {
    return Array.isArray((value as { attachedBlocks?: unknown }).attachedBlocks) && "activeType" in value;
};

// Recognized by the active variant of the link block, because "email" and "phone" are names a block could also
// give a field that holds text rather than a link.
const toEmailOrPhoneLink = ({ type, props }: { type: string; props: unknown }): LinkReference | null => {
    if (type === "email" && isPlainDataObject(props) && typeof props.email === "string" && props.email.length > 0) {
        return { email: props.email };
    }
    if (type === "phone" && isPlainDataObject(props) && typeof props.phone === "string" && props.phone.length > 0) {
        return { phone: props.phone };
    }
    return null;
};

const deduplicate = <T>(references: T[]): T[] => {
    return [...new Map(references.map((reference) => [JSON.stringify(reference), reference])).values()];
};

const collectOutlines = (state: unknown, visited: WeakSet<object>, outlinedStates: OutlinedStates): CollectResult => {
    if (Array.isArray(state)) {
        if (visited.has(state)) {
            return emptyResult;
        }
        visited.add(state);
        return mergeResults(state.map((item) => collectOutlines(item, visited, outlinedStates)));
    }
    if (!isPlainDataObject(state) || visited.has(state)) {
        return emptyResult;
    }
    visited.add(state);
    if (isChildBlockState(state)) {
        const inner = collectOutlines(state.props, visited, outlinedStates);
        const outline: BlockOutline = { key: state.key };
        if (typeof state.type === "string") {
            outline.type = state.type;
        }
        if (state.visible === false) {
            outline.hidden = true;
        }
        const files = deduplicate(inner.files);
        if (files.length > 0) {
            outline.files = files;
        }
        const links = deduplicate(inner.links);
        if (links.length > 0) {
            outline.links = links;
        }
        const videos = deduplicate(inner.videos);
        if (videos.length > 0) {
            outline.videos = videos;
        }
        if (inner.blocks.length > 0) {
            outline.blocks = inner.blocks;
        }
        if (isPlainDataObject(state.props)) {
            outlinedStates.set(outline, state.props);
        }
        return { blocks: [outline], files: [], links: [], videos: [] };
    }

    const results: CollectResult[] = [];
    for (const [propertyName, value] of Object.entries(state)) {
        if (propertyName === "damFile" && isDamFile(value)) {
            results.push({ ...emptyResult, files: [{ id: value.id, name: value.name }] });
        } else if (propertyName === "targetPage" && isTargetPage(value)) {
            results.push({
                ...emptyResult,
                links: [{ pageTreeNodeId: value.id, name: value.name, ...(typeof value.path === "string" ? { path: value.path } : {}) }],
            });
        } else if (propertyName === "targetUrl" && typeof value === "string" && value.length > 0) {
            results.push({ ...emptyResult, links: [{ url: value }] });
        } else if ((propertyName === "youtubeIdentifier" || propertyName === "vimeoIdentifier") && typeof value === "string" && value.length > 0) {
            results.push({ ...emptyResult, videos: [{ platform: propertyName === "youtubeIdentifier" ? "youtube" : "vimeo", identifier: value }] });
        } else if (propertyName === "attachedBlocks" && isOneOfBlockState(state)) {
            const activeBlock = state.attachedBlocks.find((attachedBlock) => attachedBlock.type === state.activeType);
            const linkReference = activeBlock ? toEmailOrPhoneLink(activeBlock) : null;
            if (linkReference) {
                results.push({ ...emptyResult, links: [linkReference] });
            } else if (activeBlock) {
                results.push(collectOutlines(activeBlock.props, visited, outlinedStates));
            }
        } else {
            results.push(collectOutlines(value, visited, outlinedStates));
        }
    }
    return mergeResults(results);
};

const isScalarValue = (value: unknown): value is ScalarValue => typeof value === "string" || typeof value === "number" || typeof value === "boolean";

const isFlatDataObject = (value: unknown): value is Record<string, ScalarValue> =>
    isPlainDataObject(value) && Object.values(value).every((entry) => entry == null || isScalarValue(entry));

// A list of plain values, e.g. the alternative links of the SEO block. Anything nested deeper is media metadata, rich text, or the
// state of child blocks, which the outline and the fields of the child blocks cover.
const isFlatList = (value: unknown): value is Array<ScalarValue | Record<string, ScalarValue>> =>
    Array.isArray(value) && value.length > 0 && value.every((item) => isScalarValue(item) || isFlatDataObject(item));

// Unset fields are left out, which keeps the summary small; the agent reads a missing field as empty.
const collectOwnFields = (state: unknown): BlockFields => {
    if (!isPlainDataObject(state)) {
        return {};
    }
    const fields: BlockFields = {};
    for (const [name, value] of Object.entries(state)) {
        if ((isScalarValue(value) && value !== "") || isFlatList(value)) {
            fields[name] = value;
        }
    }
    return fields;
};

const collectFieldTexts = (fields: BlockFields): string[] =>
    Object.values(fields).flatMap((value) => {
        if (typeof value === "string") {
            return [value];
        }
        if (Array.isArray(value)) {
            return value.flatMap((item) => (typeof item === "string" ? [item] : Object.values(item).filter((entry) => typeof entry === "string")));
        }
        return [];
    });

const extractTexts = (block: BlockInterface, state: unknown): string[] =>
    (block.extractTextContents?.(state, { includeInvisibleContent: false }) ?? []).filter((text) => text.length > 0);

// The inactive variants of a one-of block and the block of an optional block that is turned off aren't rendered. The latter is reported
// with its default values, which would read as content.
const isInactiveChild = (state: Record<string, unknown>, segment: string): boolean =>
    (isOneOfBlockState(state) && segment !== state.activeType) || (isOptionalBlockState(state) && !state.visible);

/**
 * Collects the fields of the block and of the blocks below it, walking the children its definition reports. The details of a block in a
 * list, which has an outline, are reported next to its outline. Any other child, e.g. of a block field or the active variant of a
 * one-of block, is reported in its parent's child blocks by its segment, apart from the parent's own fields, so that the agent doesn't
 * take a field for a block it can address by a route, or the other way round.
 */
const collectDetails = ({
    block,
    state,
    route,
    outlinedBlockStates,
    detailsByState,
}: {
    block: BlockInterface;
    state: unknown;
    route?: string;
    outlinedBlockStates: WeakSet<object>;
    detailsByState: WeakMap<object, BlockDetails>;
}): { fields: BlockFields; childBlocks: ChildBlocks; texts: string[]; allTexts: string[] } => {
    const fields = collectOwnFields(state);
    const ownFieldTexts = collectFieldTexts(fields);
    const childBlocks: ChildBlocks = {};
    const childTexts: string[] = [];
    const nestedTexts: string[] = [];

    for (const child of block.children?.get(state) ?? []) {
        if (isPlainDataObject(state) && isInactiveChild(state, child.segment)) {
            continue;
        }
        const childRoute = route !== undefined ? `${route}/${child.segment}` : undefined;
        if (isPlainDataObject(child.state) && outlinedBlockStates.has(child.state)) {
            detailsByState.set(
                child.state,
                toBlockDetails({ block: child.block, state: child.state, route: childRoute, outlinedBlockStates, detailsByState }),
            );
            childTexts.push(...extractTexts(child.block, child.state));
        } else {
            const nested = collectDetails({ block: child.block, state: child.state, route: childRoute, outlinedBlockStates, detailsByState });
            const childBlock: ChildBlockDetails = {
                ...(childRoute !== undefined ? { route: childRoute } : {}),
                ...(Object.keys(nested.fields).length > 0 ? { fields: nested.fields } : {}),
                ...(Object.keys(nested.childBlocks).length > 0 ? { childBlocks: nested.childBlocks } : {}),
            };
            if (Object.keys(childBlock).length > 0) {
                childBlocks[child.segment] = childBlock;
            }
            childTexts.push(...nested.allTexts);
            nestedTexts.push(...nested.texts);
        }
    }

    // What the block's extractTextContents reports beyond its children's. A text that is the value of one of the block's own fields
    // is in its fields already. A field of another block may have the same value, e.g. a title the same as a rich text.
    const ownTexts = subtractTexts(extractTexts(block, state), childTexts);
    const ownTextsOutsideFields = subtractTexts(ownTexts, ownFieldTexts);
    return { fields, childBlocks, texts: [...ownTextsOutsideFields, ...nestedTexts], allTexts: [...childTexts, ...ownTexts] };
};

const subtractTexts = (texts: string[], textsToRemove: string[]): string[] => {
    const remaining = [...textsToRemove];
    return texts.filter((text) => {
        const index = remaining.indexOf(text);
        if (index === -1) {
            return true;
        }
        remaining.splice(index, 1);
        return false;
    });
};

const toBlockDetails = (options: Parameters<typeof collectDetails>[0]): BlockDetails => {
    const { fields, childBlocks, texts: textContents } = collectDetails(options);
    return {
        ...(Object.keys(fields).length > 0 ? { fields } : {}),
        ...(Object.keys(childBlocks).length > 0 ? { childBlocks } : {}),
        ...(textContents.length > 0 ? { textContents } : {}),
    };
};

// The full block output of a page is easily tens of kilobytes of JSON (mostly styling, media metadata,
// and rich text internals), which overflows the agent's context. Reduce it to what the agent can act on:
// the block structure (so block keys can be matched against the selected block route), the fields of every
// block by name, apart from the blocks inside it and their routes, the texts that aren't a field (e.g. of rich text), the referenced DAM files, link targets
// (pages, URLs, email addresses, phone numbers), and platform videos (usable with the MCP server's DAM and
// page tree tools).
/** @experimental */
export const summarizeBlockStateForAiMode = (block: BlockInterface, state: unknown, { route }: { route?: string } = {}) => {
    const outlinedStates: OutlinedStates = new WeakMap();
    const { blocks, files, links, videos } = collectOutlines(state, new WeakSet(), outlinedStates);
    const detailsByState = new WeakMap<object, BlockDetails>();
    const rootDetails = toBlockDetails({
        block,
        state,
        route,
        outlinedBlockStates: new WeakSet(collectOutlinedStates(blocks, outlinedStates)),
        detailsByState,
    });
    const details = { outlinedStates, detailsByState };
    return {
        ...rootDetails,
        blocks: route
            ? completeOutlines({ outlines: blocks, details, routes: collectChildRoutes({ route, block, state }), parentRoute: route })
            : completeOutlines({ outlines: blocks, details }),
        ...(files.length > 0 ? { files } : {}),
        ...(links.length > 0 ? { links } : {}),
        ...(videos.length > 0 ? { videos } : {}),
    };
};

const collectOutlinedStates = (outlines: BlockOutline[], outlinedStates: OutlinedStates): object[] =>
    outlines.flatMap((outline) => {
        const state = outlinedStates.get(outline);
        return [...(state ? [state] : []), ...collectOutlinedStates(outline.blocks ?? [], outlinedStates)];
    });

// The outline is collected without the block definitions, which a route and the fields need; the definitions are what those are
// collected with, and they don't know the files, links, and videos. A block's fields are found by its state, which both have. For
// its route, the key is what both have, but it is unique only below the block that holds it, so a block's route is looked up below
// the route of the block it is outlined in: the nearest one there.
const completeOutlines = ({
    outlines,
    details,
    routes,
    parentRoute,
}: {
    outlines: BlockOutline[];
    details: { outlinedStates: OutlinedStates; detailsByState: WeakMap<object, BlockDetails> };
    routes?: Map<string, Array<{ route: string; type?: string }>>;
    parentRoute?: string;
}): BlockOutline[] =>
    outlines.map((outline) => {
        const { key, type, blocks, ...references } = outline;
        const [child] = (routes?.get(key) ?? [])
            .filter((candidate) => candidate.route.startsWith(`${parentRoute}/`))
            .sort((first, second) => first.route.length - second.route.length);
        const itemType = type ?? child?.type;
        const state = details.outlinedStates.get(outline);
        return {
            key,
            ...(child ? { route: child.route } : {}),
            ...(itemType ? { type: itemType } : {}),
            ...references,
            ...(state ? details.detailsByState.get(state) : {}),
            ...(blocks ? { blocks: completeOutlines({ outlines: blocks, details, routes, parentRoute: child?.route ?? parentRoute }) } : {}),
        };
    });
