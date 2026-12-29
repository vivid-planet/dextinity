import { useState } from "react";

import { Button } from "../../components/button/Button";
import { Dialog } from "../../components/dialog/Dialog";
import { EmptyState } from "../../components/emptyState/EmptyState";
import { Icon } from "../../components/icon/Icon";
import { Input } from "../../components/input/Input";
import { type TreeNode, TreeView } from "../../components/treeView/TreeView";
import { Typography } from "../../components/typography/Typography";
import styles from "./MovePagesDialog.module.scss";
import { findTrail, flattenNodes, removeNodes } from "./pageTree";

export interface MovePagesDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    nodes: TreeNode[];
    movingIds: string[];
    /** Called with the new parent; the pages become its last children. */
    onMove: (targetId: string) => void;
}

/**
 * "Move…" without dragging: pick the new parent in a tree that leaves out the moving pages and opens where they are now. Render it
 * with a new `key` for each opening, so it starts without a choice.
 */
export function MovePagesDialog({ open, onOpenChange, nodes, movingIds, onMove }: MovePagesDialogProps) {
    const moving = flattenNodes(nodes).filter((node) => movingIds.includes(node.id));
    // A page can't go below itself, so the moving pages and the pages below them aren't targets
    const targets = removeNodes(nodes, movingIds);
    const [targetId, setTargetId] = useState<string>();
    const [search, setSearch] = useState("");
    const [expandedIds, setExpandedIds] = useState(() => [
        ...new Set([...nodes.map((node) => node.id), ...movingIds.flatMap((id) => (findTrail(nodes, id) ?? []).map((ancestor) => ancestor.id))]),
    ]);

    const query = search.trim().toLowerCase();
    const filter = query !== "" ? (node: TreeNode) => node.label.toLowerCase().includes(query) : undefined;
    const hasMatch = filter == null || flattenNodes(targets).some(filter);
    const target = flattenNodes(targets).find((node) => node.id === targetId);
    const subject = moving.length === 1 ? `“${moving[0].label}”` : `${moving.length} pages`;
    const result =
        target == null
            ? "Choose the new parent page."
            : `${subject} ${moving.length === 1 ? "becomes the last subpage" : "become the last subpages"} of “${target.label}”.`;

    return (
        <Dialog
            open={open}
            onOpenChange={onOpenChange}
            title={`Move ${subject}`}
            description="The pages below come along."
            footer={
                <>
                    <Button variant="outlined" color="secondary" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button
                        disabled={target == null}
                        onClick={() => {
                            if (target != null) {
                                onMove(target.id);
                                onOpenChange(false);
                            }
                        }}
                    >
                        Move
                    </Button>
                </>
            }
        >
            <div className={styles.content}>
                <Input
                    type="search"
                    aria-label="Filter pages"
                    placeholder="Filter pages"
                    startAdornment={<Icon name="search" />}
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                />
                <div className={styles.tree}>
                    {hasMatch ? (
                        <TreeView
                            aria-label="New parent page"
                            nodes={targets}
                            expandedIds={expandedIds}
                            onExpandedChange={setExpandedIds}
                            selectedId={target?.id}
                            onSelect={setTargetId}
                            filter={filter}
                            showStatus={false}
                        />
                    ) : (
                        <EmptyState icon={<Icon name="page-search" />} title={`No page is called “${search.trim()}”`} />
                    )}
                </div>
                <Typography variant="small" aria-live="polite">
                    {result}
                </Typography>
            </div>
        </Dialog>
    );
}
