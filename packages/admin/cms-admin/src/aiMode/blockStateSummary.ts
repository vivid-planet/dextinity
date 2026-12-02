import type { BlockInterface } from "../blocks/types";
import { collectListItemRoutes } from "./blockRoutes";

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
    textContents?: string[];
    blocks?: BlockOutline[];
};

type ScalarValue = string | number | boolean;

/** A block's scalar fields by name, and those of the blocks in its block fields by their route segments, e.g. `{ title: { text: "…" } }`. */
type BlockFields = { [name: string]: ScalarValue | Array<ScalarValue | Record<string, ScalarValue>> | BlockFields };

type BlockDetails = {
    fields?: BlockFields;
    /** The texts of `extractTextContents` that aren't the value of a field, e.g. of rich text. */
    textContents?: string[];
};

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

const collectOutlines = (state: unknown, visited: WeakSet<object>, outlinedStates: WeakSet<object>): CollectResult => {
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
        if (isPlainDataObject(state.props)) {
            outlinedStates.add(state.props);
        }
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
        if (typeof value === "object") {
            return collectFieldTexts(value);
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
 * Collects the fields of the block and of the blocks below it, walking the children its definition reports. The fields of a block in a
 * list, which has an outline, are its own, by its key. Those of any other child, e.g. of a block field or of the active variant of a
 * one-of block, are nested in its parent's fields by the child's segment, as in its route.
 */
const collectDetails = (
    block: BlockInterface,
    state: unknown,
    outlinedStates: WeakSet<object>,
    detailsByKey: Map<string, BlockDetails>,
): { fields: BlockFields; texts: string[]; allTexts: string[] } => {
    const fields = collectOwnFields(state);
    const childTexts: string[] = [];
    const nestedTexts: string[] = [];

    for (const child of block.getChildren?.(state).children ?? []) {
        if (isPlainDataObject(state) && isInactiveChild(state, child.segment)) {
            continue;
        }
        if (isPlainDataObject(child.state) && outlinedStates.has(child.state)) {
            if (!detailsByKey.has(child.segment)) {
                detailsByKey.set(child.segment, toBlockDetails(child.block, child.state, outlinedStates, detailsByKey));
            }
            childTexts.push(...extractTexts(child.block, child.state));
        } else {
            const nested = collectDetails(child.block, child.state, outlinedStates, detailsByKey);
            if (Object.keys(nested.fields).length > 0) {
                fields[child.segment] = nested.fields;
            }
            childTexts.push(...nested.allTexts);
            nestedTexts.push(...nested.texts);
        }
    }

    // What the block's extractTextContents reports beyond its children's, e.g. its rich text.
    const ownTexts = subtractTexts(extractTexts(block, state), childTexts);
    return { fields, texts: [...ownTexts, ...nestedTexts], allTexts: [...childTexts, ...ownTexts] };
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

const toBlockDetails = (
    block: BlockInterface,
    state: unknown,
    outlinedStates: WeakSet<object>,
    detailsByKey: Map<string, BlockDetails>,
): BlockDetails => {
    const { fields, texts } = collectDetails(block, state, outlinedStates, detailsByKey);
    const textContents = subtractTexts(texts, collectFieldTexts(fields));
    return {
        ...(Object.keys(fields).length > 0 ? { fields } : {}),
        ...(textContents.length > 0 ? { textContents } : {}),
    };
};

// The full block output of a page is easily tens of kilobytes of JSON (mostly styling, media metadata,
// and rich text internals), which overflows the agent's context. Reduce it to what the agent can act on:
// the block structure (so block keys can be matched against the selected block route), the fields of every
// block by name, the texts that aren't a field (e.g. of rich text), the referenced DAM files, link targets
// (pages, URLs, email addresses, phone numbers), and platform videos (usable with the MCP server's DAM and
// page tree tools).
/** @experimental */
export const summarizeBlockStateForAiMode = (block: BlockInterface, state: unknown, { route }: { route?: string } = {}) => {
    const outlinedStates = new WeakSet<object>();
    const { blocks, files, links, videos } = collectOutlines(state, new WeakSet(), outlinedStates);
    const detailsByKey = new Map<string, BlockDetails>();
    const rootDetails = toBlockDetails(block, state, outlinedStates, detailsByKey);
    const routes = route ? collectListItemRoutes({ route, block, state }) : new Map<string, { route: string; type?: string }>();
    return {
        ...rootDetails,
        blocks: completeOutlines(blocks, routes, detailsByKey),
        ...(files.length > 0 ? { files } : {}),
        ...(links.length > 0 ? { links } : {}),
        ...(videos.length > 0 ? { videos } : {}),
    };
};

// The outline is collected without the block definitions, which the routes and fields need; the definitions are what those are
// collected with, and they don't know the files, links, and videos. The key is what both have.
const completeOutlines = (
    outlines: BlockOutline[],
    routes: Map<string, { route: string; type?: string }>,
    detailsByKey: Map<string, BlockDetails>,
): BlockOutline[] =>
    outlines.map(({ key, type, blocks, ...references }) => {
        const listItem = routes.get(key);
        const itemType = type ?? listItem?.type;
        return {
            key,
            ...(listItem ? { route: listItem.route } : {}),
            ...(itemType ? { type: itemType } : {}),
            ...references,
            ...detailsByKey.get(key),
            ...(blocks ? { blocks: completeOutlines(blocks, routes, detailsByKey) } : {}),
        };
    });
