import type { BlockContext, BlockInterface } from "@dextinity/cms-admin";

import { asBlockProps, mergeBlockProps, toBlockState } from "./blockProps";
import { type BlockEditRoot, type BlockTreeNode, type BlockTreePath, findBlock, replaceBlockState } from "./blockTree";

export type BlockEditOperation =
    | {
          operation: "insert";
          /** The address of the block to insert into: a list of blocks, such as a page's content. See `findBlock`. */
          parent: string;
          /** The type of the block, a key of the list's `supportedBlocks`, e.g. "heading". A list of one block has no types. */
          type?: string;
          /** The block's fields, in the shape the block is saved in — the same JSON the API's save mutation takes. */
          props?: unknown;
          index?: number;
      }
    | {
          operation: "update";
          /** The address of the block, see `findBlock`. */
          key: string;
          /** The fields to change; the ones left out keep their value. */
          props: unknown;
      }
    | {
          operation: "remove";
          key: string;
      }
    | {
          operation: "move";
          key: string;
          /** The position in the resulting order, clamped to the list. */
          index: number;
      }
    | {
          operation: "show" | "hide";
          key: string;
      };

/** The positions are the ones the batch produced, i.e. as of that operation having been applied. */
export type BlockEditResult =
    | {
          operation: "insert";
          key: string;
          parent: string;
          type?: string;
          index: number;
          visible: boolean;
          warnings?: string[];
      }
    | {
          operation: "update";
          key: string;
          type?: string;
          warnings?: string[];
      }
    | { operation: "remove"; key: string; type?: string; index: number }
    | {
          operation: "move";
          key: string;
          type?: string;
          from: number;
          index: number;
      }
    | {
          operation: "show" | "hide";
          key: string;
          type?: string;
          index: number;
          wasVisible: boolean;
      };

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

type PlanContext = {
    roots: readonly BlockEditRoot[];
    /** Whether a block may be inserted in the current content scope, as `isBlockSupported` of the blocks config decides. */
    isBlockInsertable: (block: BlockInterface) => boolean;
    blockContext: BlockContext;
};

/**
 * The operations are planned in order against a working copy of the roots' states, so each one sees the blocks as
 * the preceding ones left them: a block removed earlier in the batch is gone, and a position counts the blocks a
 * preceding insertion added. Blocks inserted by the batch cannot be addressed by a later operation, though — their
 * keys are generated here, so the agent cannot have referred to one.
 *
 * Planning is what the conversion through the block definitions happens in (see `toBlockState`), which is why it is
 * asynchronous and why it is separate from applying: everything that can fail has failed before anything is
 * applied, so a rejected batch leaves the roots untouched rather than half-changed. There is no undo for these
 * changes beyond not saving, which makes an all-or-nothing batch the only one the user can reason about.
 *
 * The planned states replace the roots' states. The caller must therefore only apply them when the roots still have
 * the states they were planned against, and reject the batch when the user changed them while the conversions were
 * awaited.
 */
export async function planBlockEdits({
    roots,
    states,
    operations,
    isBlockInsertable = () => true,
    blockContext,
}: {
    roots: readonly BlockEditRoot[];
    /** The roots' states, by the roots' names. */
    states: Record<string, unknown>;
    operations: BlockEditOperation[];
    isBlockInsertable?: (block: BlockInterface) => boolean;
    blockContext: BlockContext;
}): Promise<{
    /** The new states of the roots the batch changes, or null when no operation changes anything. */
    states: Record<string, unknown> | null;
    results: BlockEditResult[];
}> {
    const results: BlockEditResult[] = [];
    let planned = states;
    const changedRoots = new Set<string>();

    for (const [position, edit] of operations.entries()) {
        try {
            const { result, change } = await planOperation({ edit, states: planned, context: { roots, isBlockInsertable, blockContext } });

            results.push(result);
            if (change) {
                planned = { ...planned, [change.root]: change.state };
                changedRoots.add(change.root);
            }
        } catch (error) {
            const reason = error instanceof Error ? error.message : String(error);
            const scope = operations.length === 1 ? "so nothing was applied" : `so none of the ${operations.length} operations were applied`;

            throw new Error(`${describeOperation(position, edit.operation)} failed, ${scope} and the content is unchanged. ${reason}`);
        }
    }

    return {
        states: changedRoots.size > 0 ? Object.fromEntries([...changedRoots].map((root) => [root, planned[root]])) : null,
        results,
    };
}

type PlannedOperation = { result: BlockEditResult; change: { root: string; state: unknown } | null };

const typeOf = (node: BlockTreeNode) => (node.type !== undefined ? { type: node.type } : {});

async function planOperation({
    edit,
    states,
    context,
}: {
    edit: BlockEditOperation;
    states: Record<string, unknown>;
    context: PlanContext;
}): Promise<PlannedOperation> {
    switch (edit.operation) {
        case "insert":
            return planInsert({ edit, path: findBlock({ roots: context.roots, states, address: edit.parent }), context });
        case "update":
            return planUpdate({ edit, path: findBlock({ roots: context.roots, states, address: edit.key }), context });
        default:
            return planListChange({ edit, path: findBlock({ roots: context.roots, states, address: edit.key }) });
    }
}

async function planInsert({
    edit,
    path: { root, nodes },
    context: { isBlockInsertable, blockContext },
}: {
    edit: Extract<BlockEditOperation, { operation: "insert" }>;
    path: BlockTreePath;
    context: PlanContext;
}): Promise<PlannedOperation> {
    const parent = nodes[nodes.length - 1];
    const list = parent.block.childBlockList;
    if (!list) {
        throw new Error(
            `The block "${edit.parent}" holds no list of blocks, so nothing can be inserted into it. Insert into a list, e.g. a root such as the content, or update the block instead.`,
        );
    }

    let block: BlockInterface;
    if (list.supportedBlocks) {
        // As the Admin's own block picker, which offers fewer blocks in some content scopes.
        const insertableBlocks = Object.fromEntries(Object.entries(list.supportedBlocks).filter(([, candidate]) => isBlockInsertable(candidate)));
        const insertableTypes = Object.keys(insertableBlocks).sort().join(", ");
        if (edit.type === undefined) {
            throw new Error(`"${edit.parent}" holds blocks of several types, so the insertion needs a "type". Insertable types: ${insertableTypes}.`);
        }
        if (!insertableBlocks[edit.type]) {
            throw new Error(`Unknown block type "${edit.type}". Insertable types: ${insertableTypes}.`);
        }
        block = insertableBlocks[edit.type];
    } else {
        block = list.block;
    }

    const type = list.supportedBlocks ? edit.type : undefined;
    const blockProps = edit.props === undefined ? {} : asBlockProps(edit.props);
    // The agent's fields are merged into the block's default values, as the Admin's own "add block" starts from
    // them: a block converts only the fields it is given, so a field left out would otherwise stay empty rather than
    // take its default — an image block without `aspectRatio` shows an empty select.
    const { state, warnings } = await toBlockState({
        block,
        type: type ?? block.name,
        schemaRootBlockName: root.schemaBlockName,
        props: mergeBlockProps(block.state2Output(block.defaultValues()), blockProps),
        givenFields: Object.keys(blockProps),
        blockContext,
    });

    const { state: parentState, key } = list.insert(parent.state, { type, state, index: edit.index });
    const children = parent.block.childBlocks?.(parentState) ?? [];
    const index = children.findIndex((child) => child.key === key);
    const visible = children[index]?.visible !== false;
    if (!visible) {
        warnings.push(
            `The block was inserted hidden, because "${edit.parent}" shows at most ${list.maxVisibleBlocks} ${list.maxVisibleBlocks === 1 ? "block" : "blocks"}. To show it, hide a visible one first and then show this one.`,
        );
    }

    return {
        result: {
            operation: "insert",
            key,
            parent: edit.parent,
            ...(type !== undefined ? { type } : {}),
            index,
            visible,
            ...(warnings.length > 0 ? { warnings } : {}),
        },
        change: { root: root.name, state: replaceBlockState(nodes, parentState) },
    };
}

/**
 * Starting the round trip from the editor state — rather than from what was last saved — keeps the user's unsaved
 * changes to the fields the agent does not touch. It is confined to the block being updated, and it still drops the
 * states of a one-of block's inactive variants inside it, as those are not part of the saved shape.
 */
async function planUpdate({
    edit,
    path: { root, nodes },
    context: { blockContext },
}: {
    edit: Extract<BlockEditOperation, { operation: "update" }>;
    path: BlockTreePath;
    context: PlanContext;
}): Promise<PlannedOperation> {
    const target = nodes[nodes.length - 1];
    const patch = asBlockProps(edit.props);
    // The merged props hold the block's current fields as well, so only the agent's are checked against the ones the
    // block has — see `toBlockState`.
    const { state, warnings } = await toBlockState({
        block: target.block,
        type: target.type ?? target.key,
        schemaRootBlockName: root.schemaBlockName,
        props: mergeBlockProps(target.block.state2Output(target.state), patch),
        givenFields: Object.keys(patch),
        blockContext,
    });

    return {
        result: { operation: "update", key: edit.key, ...typeOf(target), ...(warnings.length > 0 ? { warnings } : {}) },
        change: { root: root.name, state: replaceBlockState(nodes, state) },
    };
}

const pastParticiples = { remove: "removed", move: "moved", show: "shown", hide: "hidden" } as const;

function planListChange({
    edit,
    path: { root, nodes },
}: {
    edit: Extract<BlockEditOperation, { operation: "remove" | "move" | "show" | "hide" }>;
    path: BlockTreePath;
}): PlannedOperation {
    const action = pastParticiples[edit.operation];
    if (nodes.length < 2) {
        throw new Error(`"${edit.key}" is a root block, which can't be ${action}.`);
    }

    const parent = nodes[nodes.length - 2];
    const target = nodes[nodes.length - 1];
    const list = parent.block.childBlockList;
    if (!list) {
        throw new Error(
            `The block "${edit.key}" isn't an item of a list of blocks — e.g., it is a column or a field of another block — so it can't be ${action}. Update the block that holds it instead.`,
        );
    }

    const indexIn = (state: unknown) => (parent.block.childBlocks?.(state) ?? []).findIndex((child) => child.key === target.key);
    const index = indexIn(parent.state);
    const change = (parentState: unknown) => ({ root: root.name, state: replaceBlockState(nodes.slice(0, -1), parentState) });

    switch (edit.operation) {
        case "remove":
            return {
                result: { operation: "remove", key: edit.key, ...typeOf(target), index },
                change: change(list.remove(parent.state, target.key)),
            };
        case "move": {
            // Covers NaN (a missing or non-numeric "index" the agent sent) as well as ±Infinity.
            if (!Number.isFinite(edit.index)) {
                const lastPosition = Math.max((parent.block.childBlocks?.(parent.state) ?? []).length - 1, 0);
                throw new Error(`"index" must be the position to move the block to, a number between 0 and ${lastPosition}.`);
            }
            const parentState = list.move(parent.state, target.key, edit.index);
            const movedTo = indexIn(parentState);

            return {
                result: { operation: "move", key: edit.key, ...typeOf(target), from: index, index: movedTo },
                // No change for a move to the current position, so a batch of only such moves does not mark the content as changed.
                change: movedTo === index ? null : change(parentState),
            };
        }
        case "show":
        case "hide": {
            const visible = edit.operation === "show";
            // Visible unless the state says otherwise: an older block state may not carry the flag.
            const wasVisible = target.visible !== false;

            return {
                result: { operation: edit.operation, key: edit.key, ...typeOf(target), index, wasVisible },
                change: wasVisible === visible ? null : change(list.setVisibility(parent.state, target.key, visible)),
            };
        }
    }
}
