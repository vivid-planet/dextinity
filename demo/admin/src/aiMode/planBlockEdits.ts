import type { BlockContext, BlockInterface, BlockListItem, BlockListMethods } from "@dextinity/cms-admin";

import { asBlockProps, mergeBlockProps, toBlockState } from "./blockProps";
import { type BlockRoot, type BlockRootStates, joinRoute, replaceBlockState, resolveBlockRoute, type ResolvedBlock, splitRoute } from "./blockRoutes";

export type BlockEditOperation =
    | {
          operation: "insert";
          /** The route of the list to insert into, e.g. "content". */
          route: string;
          /** A key of the list's `supportedBlocks`, e.g. "heading"; not needed for a list of a single type. */
          type?: string;
          /** The block's fields, in the shape the block is saved in — the same JSON the API's save mutation takes. */
          props: unknown;
          index?: number;
      }
    | {
          operation: "update";
          route: string;
          /** The fields to change; the ones left out keep their value. */
          props: unknown;
      }
    | {
          operation: "remove";
          route: string;
      }
    | {
          operation: "move";
          route: string;
          /** Counted in the resulting order; see `clampMoveIndex`. */
          index: number;
      }
    | {
          operation: "show" | "hide";
          route: string;
      };

/** The positions are the ones the batch produced, i.e. as of that operation having been applied. */
export type BlockEditResult =
    | { operation: "insert"; route: string; type: string; index: number; warnings?: string[] }
    | { operation: "update"; route: string; warnings?: string[] }
    | { operation: "remove"; route: string; type: string; index: number }
    | { operation: "move"; route: string; type: string; from: number; index: number }
    | { operation: "show" | "hide"; route: string; type: string; index: number; wasVisible: boolean };

/** Asking for the state a block is already in — the position it holds, the visibility it has — changes nothing. */
export const isBlockEditChange = (result: BlockEditResult): boolean => {
    switch (result.operation) {
        case "move":
            return result.from !== result.index;
        case "show":
            return !result.wasVisible;
        case "hide":
            return result.wasVisible;
        case "insert":
        case "update":
        case "remove":
            return true;
    }
};

type EditBlocksRequest = {
    /** Applied in the order given; see `planBlockEdits`. */
    operations: BlockEditOperation[];
};

type EditBlocksResult = {
    results: BlockEditResult[];
};

export type EditBlocks = (request: EditBlocksRequest) => Promise<EditBlocksResult>;

// The positions the agent reads back are 1-based: it counts the operations it wrote, not the array
// indexes it did not think about.
export const describeOperation = (position: number, operation?: string) =>
    operation ? `Operation ${position + 1} ("${operation}")` : `Operation ${position + 1}`;

/** How the agent gets the fields of the block at a route, starting from the schema of the route's root. */
const describeSchemaLookup = ({ root, route, type }: { root: BlockRoot; route: string; type?: string }) =>
    `call get_block_schema for "${root.schemaBlockName}" and follow "${route}"${type ? ` and then the type "${type}"` : ""} through its inputFields to the block name, then call get_block_schema for that name`;

/**
 * The operations are planned in order against a working copy, so each one sees the blocks as the
 * preceding ones left them: a block removed earlier in the batch is gone, and a position counts the
 * blocks a preceding insertion added. Blocks inserted by the batch cannot be addressed by a later
 * operation, though — their keys are generated here, so the agent cannot have referred to one.
 *
 * Planning is what the conversion through the block definitions happens in (see `toBlockState`),
 * which is why it is asynchronous: everything that can fail has failed before anything is applied,
 * so a rejected batch leaves the content untouched rather than half-changed. There is no undo for
 * these changes beyond not saving, which makes an all-or-nothing batch the only one the user can
 * reason about.
 *
 * Every change replaces the state of only the blocks on the route to the changed one, through the
 * parents' `replaceChildBlockState`, so the other blocks keep their state, the user's unsaved changes
 * included. The caller must apply the returned states only to the very states it planned against, and
 * reject the batch when the user changed them while the conversions were awaited.
 */
export async function planBlockEdits({
    roots,
    states,
    operations,
    isBlockInsertable = () => true,
    blockContext,
}: {
    roots: readonly BlockRoot[];
    states: BlockRootStates;
    operations: BlockEditOperation[];
    /** Whether a block may be inserted, e.g. in the current content scope, as in the admin's own block picker. */
    isBlockInsertable?: (block: BlockInterface) => boolean;
    blockContext: BlockContext;
}): Promise<{
    /** The new states of the roots the batch changes; empty when no operation changes anything. */
    changedStates: BlockRootStates;
    results: BlockEditResult[];
}> {
    const results: BlockEditResult[] = [];
    const planned: BlockRootStates = { ...states };
    const changedStates: BlockRootStates = {};

    for (const [position, edit] of operations.entries()) {
        try {
            const { result, change } = await planOperation({ roots, states: planned, edit, isBlockInsertable, blockContext });

            results.push(result);
            if (change) {
                planned[change.root] = change.state;
                changedStates[change.root] = change.state;
            }
        } catch (error) {
            const reason = error instanceof Error ? error.message : String(error);
            const scope = operations.length === 1 ? "so nothing was applied" : `so none of the ${operations.length} operations were applied`;

            throw new Error(`${describeOperation(position, edit.operation)} failed, ${scope} and the content is unchanged. ${reason}`);
        }
    }

    return { changedStates, results };
}

type PlannedOperation = {
    result: BlockEditResult;
    /** None for an operation that changes nothing, so that a batch of only such operations doesn't mark the content as changed. */
    change: { root: string; state: unknown } | null;
};

async function planOperation({
    roots,
    states,
    edit,
    isBlockInsertable,
    blockContext,
}: {
    roots: readonly BlockRoot[];
    states: BlockRootStates;
    edit: BlockEditOperation;
    isBlockInsertable: (block: BlockInterface) => boolean;
    blockContext: BlockContext;
}): Promise<PlannedOperation> {
    switch (edit.operation) {
        case "update": {
            const target = resolveBlockRoute({ roots, states, route: edit.route });
            const patch = asBlockProps(edit.props);
            // Starting from the editor state rather than from what was last saved keeps the user's unsaved changes to the
            // fields the agent doesn't touch. The round trip drops the states of the inactive variants of the one-of blocks
            // inside the block, as those aren't part of the saved shape, so it is confined to the block being updated.
            const { state, warnings } = await toBlockState({
                block: target.block,
                blockName: `the block at "${target.route}"`,
                schemaLookup: describeSchemaLookup({ root: target.root, route: target.route }),
                props: mergeBlockProps(target.block.state2Output(target.state), patch),
                givenFields: Object.keys(patch),
                blockContext,
            });

            return {
                result: { operation: "update", route: target.route, ...(warnings.length > 0 ? { warnings } : {}) },
                change: { root: target.root.name, state: replaceBlockState(target, state) },
            };
        }
        case "insert": {
            const list = resolveBlockList({ roots, states, route: edit.route, action: "inserted into" });
            const insertableBlocks = Object.entries(list.blockList.supportedBlocks).filter(([, block]) => isBlockInsertable(block));
            const insertableTypes = insertableBlocks.map(([type]) => type).sort();
            const supportedTypes = Object.keys(list.blockList.supportedBlocks);
            const type = edit.type ?? (supportedTypes.length === 1 ? supportedTypes[0] : undefined);
            const block = insertableBlocks.find(([candidate]) => candidate === type)?.[1];
            if (!type || !block) {
                throw new Error(
                    `${type ? `Unknown block type "${type}"` : "No block type was given"}. The types that can be inserted into "${list.route}": ${insertableTypes.length > 0 ? insertableTypes.join(", ") : "none"}.`,
                );
            }

            const patch = asBlockProps(edit.props);
            // The agent's fields are merged into the block's default values, as a block converts only the fields it is
            // given: a field left out would otherwise stay empty rather than take its default.
            const { state, warnings } = await toBlockState({
                block,
                blockName: `the "${type}" block inserted into "${list.route}"`,
                schemaLookup: describeSchemaLookup({ root: list.root, route: list.route, type }),
                props: mergeBlockProps(block.state2Output(block.defaultValues()), patch),
                givenFields: Object.keys(patch),
                blockContext,
            });

            const visibleItems = list.items.filter((item) => item.visible);
            const isMaxVisibleBlocksReached = isAtMaximum(list.blockList, visibleItems.length);
            if (isMaxVisibleBlocksReached) {
                // As in the admin's own "add block", which adds a block hidden once the list shows as many as it may.
                warnings.push(
                    `The block was inserted hidden, because "${list.route}" shows at most ${describeCount(list.blockList.maxVisibleBlocks)}. To insert it visible, hide ${describeRoutes(list, visibleItems)} in a preceding operation of the same batch.`,
                );
            }

            const key = crypto.randomUUID();
            const index = clampInsertIndex(edit.index, list.items.length);
            const items = [...list.items.slice(0, index), { key, type, visible: !isMaxVisibleBlocksReached, state }, ...list.items.slice(index)];

            return {
                result: {
                    operation: "insert",
                    route: joinRoute([list.route, key]),
                    type,
                    index,
                    ...(warnings.length > 0 ? { warnings } : {}),
                },
                change: { root: list.root.name, state: replaceBlockState(list, list.blockList.setItems(list.state, items)) },
            };
        }
        case "remove": {
            const { list, item, index } = resolveListItem({ roots, states, route: edit.route, action: "removed" });
            if (item.visible) {
                checkMinimum({ list, action: "removed", route: edit.route });
            }

            return {
                result: { operation: "remove", route: joinRoute([list.route, item.key]), type: item.type, index },
                change: {
                    root: list.root.name,
                    state: replaceBlockState(
                        list,
                        list.blockList.setItems(
                            list.state,
                            list.items.filter((candidate) => candidate.key !== item.key),
                        ),
                    ),
                },
            };
        }
        case "move": {
            const { list, item, index: from } = resolveListItem({ roots, states, route: edit.route, action: "moved" });
            const index = clampMoveIndex(edit.index, list.items.length);
            const remaining = list.items.filter((candidate) => candidate.key !== item.key);

            return {
                result: { operation: "move", route: joinRoute([list.route, item.key]), type: item.type, from, index },
                change:
                    from === index
                        ? null
                        : {
                              root: list.root.name,
                              state: replaceBlockState(
                                  list,
                                  list.blockList.setItems(list.state, [...remaining.slice(0, index), item, ...remaining.slice(index)]),
                              ),
                          },
            };
        }
        case "show":
        case "hide": {
            const visible = edit.operation === "show";
            const { list, item, index } = resolveListItem({ roots, states, route: edit.route, action: visible ? "shown" : "hidden" });
            const wasVisible = item.visible;

            if (visible && !wasVisible) {
                const visibleItems = list.items.filter((candidate) => candidate.visible);
                if (isAtMaximum(list.blockList, visibleItems.length)) {
                    throw new Error(
                        `"${list.route}" shows at most ${describeCount(list.blockList.maxVisibleBlocks)}, so "${edit.route}" can only be shown once ${describeRoutes(list, visibleItems)} ${visibleItems.length === 1 ? "is" : "are"} hidden. Hide ${visibleItems.length === 1 ? "it" : "them"} in a preceding operation of the same batch.`,
                    );
                }
            }
            if (!visible && wasVisible) {
                checkMinimum({ list, action: "hidden", route: edit.route });
            }

            return {
                result: { operation: edit.operation, route: joinRoute([list.route, item.key]), type: item.type, index, wasVisible },
                change:
                    wasVisible === visible
                        ? null
                        : {
                              root: list.root.name,
                              state: replaceBlockState(
                                  list,
                                  list.blockList.setItems(
                                      list.state,
                                      list.items.map((candidate) => (candidate.key === item.key ? { ...candidate, visible } : candidate)),
                                  ),
                              ),
                          },
            };
        }
    }
}

type ResolvedBlockList = ResolvedBlock & {
    blockList: BlockListMethods<unknown>;
    items: BlockListItem[];
};

/** `action` is named for the error messages only. */
function resolveBlockList({
    roots,
    states,
    route,
    action,
}: {
    roots: readonly BlockRoot[];
    states: BlockRootStates;
    route: string;
    action: string;
}): ResolvedBlockList {
    const resolved = resolveBlockRoute({ roots, states, route });
    const list = asBlockList(resolved);
    if (!list) {
        throw new Error(
            `The block at "${resolved.route}" is no list of blocks, so no block can be ${action} it. Change its content by updating it instead.`,
        );
    }
    return list;
}

function asBlockList(resolved: ResolvedBlock): ResolvedBlockList | null {
    const { blockList } = resolved.block;
    if (!blockList) {
        return null;
    }

    const items = (resolved.block.childBlocks?.(resolved.state) ?? []).map((child) => ({
        key: child.segment,
        type: child.type ?? "",
        // Visible unless the state says otherwise: an older block state may not carry the flag.
        visible: child.visible !== false,
        state: child.state,
    }));

    return { ...resolved, blockList, items };
}

function resolveListItem({ roots, states, route, action }: { roots: readonly BlockRoot[]; states: BlockRootStates; route: string; action: string }): {
    list: ResolvedBlockList;
    item: BlockListItem;
    index: number;
} {
    // Resolving the whole route first reports a route that doesn't resolve, before its parent is asked to be a list.
    const resolved = resolveBlockRoute({ roots, states, route });
    const segments = splitRoute(resolved.route);
    const parentRoute = joinRoute(segments.slice(0, -1));
    const list = segments.length > 1 ? asBlockList(resolveBlockRoute({ roots, states, route: parentRoute })) : null;
    if (!list) {
        throw new Error(
            `The block at "${resolved.route}" is no item of a list, so it cannot be ${action}: only the blocks of a list can be inserted, removed, moved, shown, and hidden. Change its content by updating it${segments.length > 1 ? `, or the block at "${parentRoute}" that holds it` : ""}.`,
        );
    }

    const index = list.items.findIndex((candidate) => candidate.key === segments[segments.length - 1]);

    return { list, item: list.items[index], index };
}

const isAtMaximum = (blockList: BlockListMethods<unknown>, visibleCount: number) =>
    blockList.maxVisibleBlocks !== undefined && visibleCount >= blockList.maxVisibleBlocks;

function checkMinimum({ list, action, route }: { list: ResolvedBlockList; action: string; route: string }) {
    const { minVisibleBlocks } = list.blockList;
    const visibleCount = list.items.filter((item) => item.visible).length;
    if (minVisibleBlocks !== undefined && visibleCount <= minVisibleBlocks) {
        throw new Error(
            `"${list.route}" shows at least ${describeCount(minVisibleBlocks)}, so "${route}" cannot be ${action} until another one is shown. Show or insert one in a preceding operation of the same batch.`,
        );
    }
}

const describeCount = (count: number | undefined) => `${count} visible ${count === 1 ? "block" : "blocks"}`;

const describeRoutes = (list: ResolvedBlockList, items: readonly BlockListItem[]) =>
    items.map((item) => `"${joinRoute([list.route, item.key])}"`).join(", ");

function clampInsertIndex(index: number | undefined, blockCount: number): number {
    // NaN would survive the clamp below and then silently slice from 0, reporting a position the
    // block was not inserted at.
    if (index === undefined || Number.isNaN(index)) {
        return blockCount;
    }
    return Math.min(Math.max(Math.trunc(index), 0), blockCount);
}

/**
 * The position is the one in the resulting order, i.e. where the block sits once it has been taken
 * out and put back in, which is what the agent reads back off the block state summary afterwards.
 */
function clampMoveIndex(index: number, blockCount: number): number {
    const lastPosition = Math.max(blockCount - 1, 0);
    // Covers NaN (a non-numeric "index" the agent sent) as well as ±Infinity: NaN would survive the
    // clamp below and then silently slice from 0, reporting a position the block was not moved to.
    if (!Number.isFinite(index)) {
        throw new Error(`"index" must be the position to move the block to, a number between 0 and ${lastPosition}.`);
    }
    return Math.min(Math.max(Math.trunc(index), 0), lastPosition);
}
