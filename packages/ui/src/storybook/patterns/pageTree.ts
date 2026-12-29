import type { TreeNode, TreeViewMove } from "../../components/treeView/TreeView";

/**
 * Tree helpers for the stories of the page tree: the page type and the patterns that show how pages move.
 */

export function flattenNodes(nodes: TreeNode[]): TreeNode[] {
    return nodes.flatMap((node) => [node, ...flattenNodes(node.children ?? [])]);
}

export function findNode(nodes: TreeNode[], id: string): TreeNode | undefined {
    return flattenNodes(nodes).find((node) => node.id === id);
}

/** The ancestors of a node, from the top level down, or `undefined` if the node isn't in the tree. */
export function findTrail(nodes: TreeNode[], id: string): TreeNode[] | undefined {
    for (const node of nodes) {
        if (node.id === id) {
            return [];
        }
        const trail = findTrail(node.children ?? [], id);
        if (trail != null) {
            return [node, ...trail];
        }
    }
    return undefined;
}

export function countDescendants(node: TreeNode): number {
    return (node.children ?? []).reduce((count, child) => count + 1 + countDescendants(child), 0);
}

/** The ids together with the ids of all nodes below them. */
export function withDescendantIds(nodes: TreeNode[], ids: string[]): string[] {
    return flattenNodes(nodes)
        .filter((node) => ids.includes(node.id))
        .flatMap((node) => flattenNodes([node]).map((descendant) => descendant.id))
        .filter((id, index, all) => all.indexOf(id) === index);
}

export function updateNodes(nodes: TreeNode[], ids: string[], update: (node: TreeNode) => TreeNode): TreeNode[] {
    return nodes.map((node) => {
        const children = node.children && updateNodes(node.children, ids, update);
        const next = node.children != null ? { ...node, children } : node;
        return ids.includes(node.id) ? update(next) : next;
    });
}

/** Removes the nodes with their descendants. */
export function removeNodes(nodes: TreeNode[], ids: string[]): TreeNode[] {
    return nodes
        .filter((node) => !ids.includes(node.id))
        .map((node) => (node.children != null ? { ...node, children: removeNodes(node.children, ids) } : node));
}

function insertNodes(nodes: TreeNode[], inserted: TreeNode[], targetId: string, position: TreeViewMove["position"]): TreeNode[] {
    return nodes.flatMap((node) => {
        if (node.id === targetId) {
            if (position === "inside") {
                return [{ ...node, children: [...(node.children ?? []), ...inserted] }];
            }
            return position === "before" ? [...inserted, node] : [node, ...inserted];
        }
        return node.children != null ? [{ ...node, children: insertNodes(node.children, inserted, targetId, position) }] : [node];
    });
}

/** Moves the nodes, in their order in the tree, before, after, or inside the target. A node below another moving node goes along with it. */
export function moveNodes(nodes: TreeNode[], ids: string[], targetId: string, position: TreeViewMove["position"]): TreeNode[] {
    const moving = flattenNodes(nodes).filter(
        (node) => ids.includes(node.id) && !(findTrail(nodes, node.id) ?? []).some((ancestor) => ids.includes(ancestor.id)),
    );
    return insertNodes(
        removeNodes(
            nodes,
            moving.map((node) => node.id),
        ),
        moving,
        targetId,
        position,
    );
}

let copyCounter = 0;

function copyNode(node: TreeNode): TreeNode {
    copyCounter += 1;
    return { ...node, id: `${node.id}-copy-${copyCounter}`, status: "unpublished", children: node.children?.map(copyNode) };
}

/** Copies the nodes with their descendants as unpublished pages, the copies named "… (copy)", and inserts them at the target. */
export function copyNodes(nodes: TreeNode[], ids: string[], targetId: string, position: TreeViewMove["position"]) {
    const copies = flattenNodes(nodes)
        .filter((node) => ids.includes(node.id))
        .map((node) => ({ ...copyNode(node), label: `${node.label} (copy)` }));
    return { nodes: insertNodes(nodes, copies, targetId, position), copyIds: copies.map((copy) => copy.id) };
}
