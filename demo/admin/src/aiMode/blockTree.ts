import type { BlockInterface } from "@dextinity/cms-admin";

import { collectBlockKeys } from "./blockStateSummary";

/** A block the agent edits as a whole, e.g. the content, the stage, or the SEO of a page, addressed by its name. */
export type BlockEditRoot = {
    name: string;
    block: BlockInterface;
    /**
     * The block's name in block-meta, where the agent starts the schema lookup. Stated rather than read off the Admin
     * block, whose own `name` is not reliably the block-meta one (StandaloneMediaBlock, for instance, is called "Media"
     * in the Admin but "StandaloneMedia" in block-meta).
     */
    schemaBlockName: string;
};

export type BlockTreeNode = {
    /** The root's name for the root, the key the parent block gives the block for any other. */
    key: string;
    block: BlockInterface;
    state: unknown;
    type?: string;
    visible?: boolean;
};

/** The blocks from the root down to the addressed one, which is the last. */
export type BlockTreePath = { root: BlockEditRoot; nodes: BlockTreeNode[] };

const addressSeparator = "/";

const childrenOf = (node: BlockTreeNode): BlockTreeNode[] => node.block.childBlocks?.(node.state) ?? [];

function findDescendants(node: BlockTreeNode, key: string, ancestors: BlockTreeNode[]): BlockTreeNode[][] {
    return childrenOf(node).flatMap((child) => {
        const path = [...ancestors, node, child];
        return [...(child.key === key ? [path] : []), ...findDescendants(child, key, [...ancestors, node])];
    });
}

/**
 * An address is the key of a block, as the state summary reports it, or the name of a root, optionally followed by
 * the keys of blocks inside it, separated by "/": e.g. "<key>/content" for the blocks of a content group, which the
 * summary lists as the group's but which aren't an item of a list themselves. The first key is looked up at any depth,
 * because the keys the summary reports are unique.
 */
export function findBlock({
    roots,
    states,
    address,
}: {
    roots: readonly BlockEditRoot[];
    states: Record<string, unknown>;
    address: string;
}): BlockTreePath {
    const [firstKey, ...childKeys] = address.split(addressSeparator);
    const rootNodes = roots.map((root) => ({ root, node: { key: root.name, block: root.block, state: states[root.name] } }));

    const rootMatch = rootNodes.find(({ root }) => root.name === firstKey);
    const matches = rootMatch
        ? [{ root: rootMatch.root, nodes: [rootMatch.node] }]
        : rootNodes.flatMap(({ root, node }) => findDescendants(node, firstKey, []).map((nodes) => ({ root, nodes })));

    if (matches.length === 0) {
        if (rootNodes.some(({ node }) => collectBlockKeys(node.state).includes(firstKey))) {
            throw new Error(
                `The block "${firstKey}" is inside a block that doesn't expose the blocks it holds, so it can't be addressed on its own. Update the block that contains it instead.`,
            );
        }
        throw new Error(
            `No block with the key "${firstKey}" exists. Pass a key the state reports, or the name of one of the root blocks: ${roots.map(({ name }) => name).join(", ")}.`,
        );
    }
    if (matches.length > 1) {
        throw new Error(`More than one block has the key "${firstKey}". Address the block through a key that is unique, e.g. "<key>/${firstKey}".`);
    }

    const [{ root, nodes }] = matches;
    for (const childKey of childKeys) {
        const parent = nodes[nodes.length - 1];
        const children = childrenOf(parent);
        const child = children.find(({ key }) => key === childKey);
        if (!child) {
            throw new Error(
                `The block "${parent.key}" holds no block "${childKey}". ${children.length > 0 ? `It holds: ${children.map(({ key }) => `"${key}"`).join(", ")}.` : "It holds no blocks."}`,
            );
        }
        nodes.push(child);
    }

    return { root, nodes };
}

/** The root's state with the state of the last block of the path replaced by `state`. */
export function replaceBlockState(nodes: BlockTreeNode[], state: unknown): unknown {
    let replaced = state;
    for (let index = nodes.length - 2; index >= 0; index--) {
        const parent = nodes[index];
        if (!parent.block.updateChildBlock) {
            throw new Error(`The block "${parent.key}" can't change the blocks it holds.`);
        }
        replaced = parent.block.updateChildBlock(parent.state, nodes[index + 1].key, replaced);
    }
    return replaced;
}
