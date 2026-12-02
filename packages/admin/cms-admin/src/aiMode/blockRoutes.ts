import type { BlockChild, BlockInterface } from "../blocks/types";

/**
 * A block the AI Mode's block editing starts from, e.g. the content of a page or a block field of a form.
 *
 * @experimental
 */
export type AiModeBlockRoot = {
    /** The first segment of the routes of the blocks in it, e.g. "content". */
    name: string;
    block: BlockInterface;
    /** The block's name in block-meta, where the agent looks up the schemas, e.g. "PageContent" for `PageContentBlock`. */
    schemaBlockName: string;
};

/** The states of the roots, by the roots' names. */
export type BlockRootStates = Record<string, unknown>;

export type ResolvedBlock = {
    root: AiModeBlockRoot;
    route: string;
    block: BlockInterface;
    state: unknown;
    /**
     * The children the route went through, from the root's child down to the block itself, as their parents' `getChildren` reported
     * them. The last one is the block itself, with its `listItem` for the item of a list; none for a root.
     */
    path: Array<BlockChild<unknown>>;
};

export const joinRoute = (segments: readonly string[]): string => segments.join("/");

export const splitRoute = (route: string): string[] => route.split("/").filter((segment) => segment.length > 0);

/**
 * A route names a block by the segments that lead to it from a root, each one as the parent block's `getChildren` reports it: the
 * key of a list item or a column, the name of a block field, the type of a one-of block's variant, or `block` for the block of an
 * optional block. E.g. `content/<key>/media/image` is the image variant of the media field of a block in the content.
 */
export function resolveBlockRoute({
    roots,
    states,
    route,
}: {
    roots: readonly AiModeBlockRoot[];
    states: BlockRootStates;
    route: string;
}): ResolvedBlock {
    const [rootName, ...segments] = splitRoute(route);
    const root = roots.find((candidate) => candidate.name === rootName);
    if (!root) {
        throw new Error(
            `The route "${route}" does not start at a block that can be edited. A route starts with one of: ${roots.map(({ name }) => name).join(", ")}.`,
        );
    }

    let block = root.block;
    let state = states[root.name];
    const path: Array<BlockChild<unknown>> = [];

    for (const [position, segment] of segments.entries()) {
        const parentRoute = joinRoute([root.name, ...segments.slice(0, position)]);
        const children = block.getChildren?.(state).children;
        if (!children) {
            throw new Error(
                `The route "${route}" goes below "${parentRoute}", whose block holds no blocks that can be addressed. Change what is below it by updating "${parentRoute}" itself.`,
            );
        }

        const child = children.find((candidate) => candidate.segment === segment);
        if (!child) {
            throw new Error(
                `"${parentRoute}" holds no block "${segment}". The blocks it holds: ${children.length > 0 ? children.map((candidate) => `"${candidate.segment}"`).join(", ") : "none"}.`,
            );
        }

        path.push(child);
        block = child.block;
        state = child.state;
    }

    return { root, route: joinRoute([root.name, ...segments]), block, state, path };
}

/**
 * Returns the state of the block's root with the block's state replaced. Each child on the route replaces its state in its parent's,
 * so every block off the route keeps its state.
 */
export function replaceBlockState(resolved: ResolvedBlock, state: unknown): unknown {
    return resolved.path.reduceRight<unknown>((childState, child) => child.replaceState(childState), state);
}

/** The route of every keyed child below the block, e.g. of the blocks of a page's content, by the child's key. */
export function collectListItemRoutes({
    route,
    block,
    state,
}: {
    route: string;
    block: BlockInterface;
    state: unknown;
}): Map<string, { route: string; type?: string }> {
    const routes = new Map<string, { route: string; type?: string }>();

    const collect = (parentRoute: string, parentBlock: BlockInterface, parentState: unknown) => {
        for (const child of parentBlock.getChildren?.(parentState).children ?? []) {
            const childRoute = joinRoute([parentRoute, child.segment]);
            if (!routes.has(child.segment)) {
                routes.set(child.segment, { route: childRoute, type: child.listItem?.type });
            }
            collect(childRoute, child.block, child.state);
        }
    };
    collect(route, block, state);

    return routes;
}
