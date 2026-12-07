import { useState } from "react";

import { Button } from "../../../components/button/Button";
import { Dialog } from "../../../components/dialog/Dialog";
import { EmptyState } from "../../../components/emptyState/EmptyState";
import { Icon } from "../../../components/icon/Icon";
import { Input } from "../../../components/input/Input";
import { type TreeNode, TreeView } from "../../../components/treeView/TreeView";
import { Typography } from "../../../components/typography/Typography";
import { flattenPages, type SitePage } from "./cmsData";
import styles from "./cmsPrototype.module.scss";
import { findTrail, removePages } from "./pageTreeState";

function withoutStatus(pages: SitePage[]): TreeNode[] {
    return pages.map((page) => ({ ...page, status: undefined, children: page.children && withoutStatus(page.children) }));
}

/**
 * Moves pages without dragging: choose the new parent in the tree, the pages become its last subpages. Remounted for each opening, so it
 * starts without a choice.
 */
export function MovePageDialog({
    open,
    onOpenChange,
    pages,
    movingIds,
    onMove,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    pages: SitePage[];
    movingIds: string[];
    onMove: (targetId: string) => void;
}) {
    const allPages = flattenPages(pages);
    const moving = allPages.filter((page) => movingIds.includes(page.id));
    // A page can't go below itself, so the moving pages and the pages below them aren't offered as a target
    const targetPages = removePages(pages, movingIds);
    const [targetId, setTargetId] = useState<string | null>(null);
    const [search, setSearch] = useState("");
    // Opens where the moving pages are now, so their neighbors are at hand
    const [expandedIds, setExpandedIds] = useState(() => [
        ...new Set([...pages.map((page) => page.id), ...movingIds.flatMap((id) => (findTrail(pages, id) ?? []).map((ancestor) => ancestor.id))]),
    ]);

    const query = search.trim().toLowerCase();
    const matchesSearch = query !== "" ? (node: TreeNode) => node.label.toLowerCase().includes(query) : undefined;
    const hasMatch = matchesSearch == null || flattenPages(targetPages).some(matchesSearch);
    const target = flattenPages(targetPages).find((page) => page.id === targetId);
    // Below a link page, the path continues from the nearest page above it with a local path, as moving builds it
    const pathParent = target == null ? undefined : [...(findTrail(pages, target.id) ?? []), target].findLast((page) => page.type !== "link");
    const targetPath = pathParent?.path == null || pathParent.path === "/" ? "" : pathParent.path;
    const single = moving.length === 1 ? moving[0] : undefined;
    const title = single != null ? `Move “${single.label}”` : `Move ${moving.length} pages`;

    let result = "Choose the new parent page.";
    if (target != null && single != null && single.type !== "link") {
        result = `New path: example.com${targetPath}/${single.path?.split("/").pop() ?? ""}`;
    } else if (target != null) {
        result = `${single != null ? `“${single.label}” becomes the last subpage` : `${moving.length} pages become the last subpages`} of “${target.label}”`;
    }

    return (
        <Dialog
            open={open}
            onOpenChange={onOpenChange}
            title={title}
            description="The pages below come along. Every old address gets a redirect to the new one."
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
            <div className={styles.moveTarget}>
                <Input
                    type="search"
                    aria-label="Filter pages"
                    placeholder="Filter pages"
                    startAdornment={<Icon name="search" />}
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                />
                <div className={styles.moveTargetTree}>
                    {hasMatch ? (
                        <TreeView
                            aria-label="New parent page"
                            nodes={withoutStatus(targetPages)}
                            expandedIds={expandedIds}
                            onExpandedChange={setExpandedIds}
                            selectedId={target?.id}
                            onSelect={setTargetId}
                            filter={matchesSearch}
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
