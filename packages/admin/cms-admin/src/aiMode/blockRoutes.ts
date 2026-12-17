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

type BlockOnRoute = { block: BlockInterface; state: unknown; segment: string };

export type ResolvedBlock = {
    root: AiModeBlockRoot;
    route: string;
    block: BlockInterface;
    state: unknown;
    /** What the parent reports about the block, e.g. the type and visibility of a list item; none for a root. */
    child?: BlockChild;
    /** The blocks from the root down to the block's parent, each with the segment of the next block on the route. */
    ancestors: BlockOnRoute[];
};

export const joinRoute = (segments: readonly string[]): string => segments.join("/");

export const splitRoute = (route: string): string[] => route.split("/").filter((segment) => segment.length > 0);

/**
 * A route names a block by the segments that lead to it from a root, each one as the parent block's `children` report it: the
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
    let child: BlockChild | undefined;
    const ancestors: BlockOnRoute[] = [];

    for (const [position, segment] of segments.entries()) {
        const parentRoute = joinRoute([root.name, ...segments.slice(0, position)]);
        const children = block.children?.get(state);
        if (!children) {
            throw new Error(
                `The route "${route}" goes below "${parentRoute}", whose block holds no blocks that can be addressed. Change what is below it by updating "${parentRoute}" itself.`,
            );
        }

        const next = children.find((candidate) => candidate.segment === segment);
        if (!next && isField(block, state, segment)) {
            throw new Error(
                `"${segment}" is a field of the block at "${parentRoute}", not a block that a route can address. To change it, update "${parentRoute}" with "${segment}" in its props.`,
            );
        }
        if (!next) {
            throw new Error(
                `"${parentRoute}" holds no block "${segment}". The blocks it holds: ${children.length > 0 ? children.map((candidate) => `"${candidate.segment}"`).join(", ") : "none"}.`,
            );
        }

        ancestors.push({ block, state, segment });
        block = next.block;
        state = next.state;
        child = next;
    }

    return { root, route: joinRoute([root.name, ...segments]), block, state, child, ancestors };
}

const isField = (block: BlockInterface, state: unknown, name: string): boolean => {
    try {
        const output = block.state2Output(state);
        return output !== null && typeof output === "object" && name in output;
    } catch {
        return false;
    }
};

/**
 * Returns the state of the block's root with the block's state replaced. Each block on the route replaces its child's state in its
 * own, so every block off the route keeps its state.
 */
export function replaceBlockState(resolved: ResolvedBlock, state: unknown): unknown {
    return resolved.ancestors.reduceRight<unknown>((childState, { block, state: parentState, segment }) => {
        if (!block.children) {
            // resolveBlockRoute only descends into blocks that report their children.
            throw new Error(`The block "${block.name}" has no children.`);
        }
        return block.children.replace(parentState, segment, childState);
    }, state);
}

/**
 * The routes of every child below the block, e.g. of the blocks of a page's content, by the child's segment. A segment can occur
 * more than once, e.g. the keys of the blocks inside a pasted block, which keeps the keys of the copied one.
 */
export function collectChildRoutes({
    route,
    block,
    state,
}: {
    route: string;
    block: BlockInterface;
    state: unknown;
}): Map<string, Array<{ route: string; type?: string }>> {
    const routes = new Map<string, Array<{ route: string; type?: string }>>();

    const collect = (parentRoute: string, parentBlock: BlockInterface, parentState: unknown) => {
        for (const child of parentBlock.children?.get(parentState) ?? []) {
            const childRoute = joinRoute([parentRoute, child.segment]);
            routes.set(child.segment, [...(routes.get(child.segment) ?? []), { route: childRoute, type: child.type }]);
            collect(childRoute, child.block, child.state);
        }
    };
    collect(route, block, state);

    return routes;
}
