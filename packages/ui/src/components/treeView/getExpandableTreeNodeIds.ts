import type { TreeNode } from "./TreeView";

/** Returns the ids of the nodes with children, e.g. to expand all of them. */
export function getExpandableTreeNodeIds(nodes: TreeNode[]): string[] {
    return nodes.flatMap((node) => (node.children != null && node.children.length > 0 ? [node.id, ...getExpandableTreeNodeIds(node.children)] : []));
}
