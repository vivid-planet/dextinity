import { useState } from "react";

import { Button } from "../../../components/button/Button";
import { Dialog } from "../../../components/dialog/Dialog";
import { EmptyState } from "../../../components/emptyState/EmptyState";
import { Icon } from "../../../components/icon/Icon";
import { Input } from "../../../components/input/Input";
import { Picker } from "../../../components/picker/Picker";
import { type TreeNode, TreeView } from "../../../components/treeView/TreeView";
import { Typography } from "../../../components/typography/Typography";
import { flattenPages, type SitePage } from "./cmsData";
import styles from "./cmsPrototype.module.scss";
import { findTrail } from "./pageTreeState";

function PageDialog({
    pages,
    value,
    onChange,
    onClose,
}: {
    pages: SitePage[];
    value: SitePage | undefined;
    onChange: (id: string) => void;
    onClose: () => void;
}) {
    const [selectedId, setSelectedId] = useState(value?.id);
    const [search, setSearch] = useState("");
    // Opens where the chosen page is
    const [expandedIds, setExpandedIds] = useState(() => [
        ...new Set([...pages.map((page) => page.id), ...(value != null ? (findTrail(pages, value.id) ?? []).map((ancestor) => ancestor.id) : [])]),
    ]);
    const allPages = flattenPages(pages);
    const selected = allPages.find((page) => page.id === selectedId);
    const query = search.trim().toLowerCase();
    const matchesSearch = query !== "" ? (node: TreeNode) => `${node.label} ${node.path ?? ""}`.toLowerCase().includes(query) : undefined;
    const hasMatch = matchesSearch == null || allPages.some(matchesSearch);

    function choose(id: string) {
        onChange(id);
        onClose();
    }

    return (
        <Dialog
            open
            onOpenChange={(open) => !open && onClose()}
            title="Choose a page"
            footer={
                <>
                    <Button variant="outlined" color="secondary" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button disabled={selected == null} onClick={() => selected != null && choose(selected.id)}>
                        Choose
                    </Button>
                </>
            }
        >
            <div className={styles.moveTarget}>
                <Input
                    type="search"
                    aria-label="Search pages"
                    placeholder="Search by name or path"
                    startAdornment={<Icon name="search" />}
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                />
                <div className={styles.moveTargetTree}>
                    {hasMatch ? (
                        <TreeView
                            aria-label="Pages"
                            nodes={pages}
                            expandedIds={expandedIds}
                            onExpandedChange={setExpandedIds}
                            selectedId={selected?.id}
                            onSelect={setSelectedId}
                            onOpen={choose}
                            filter={matchesSearch}
                        />
                    ) : (
                        <EmptyState icon={<Icon name="page-search" />} title={`No page matches “${search.trim()}”`} />
                    )}
                </div>
                <Typography variant="small" aria-live="polite">
                    {selected != null ? [selected.label, selected.path].filter(Boolean).join(" · ") : "Nothing selected"}
                </Typography>
            </div>
        </Dialog>
    );
}

/** Shows the chosen page and opens the page tree in a dialog to choose another one. */
export function PagePicker({
    pages,
    value,
    linkingPageId,
    onChange,
}: {
    pages: SitePage[];
    value: SitePage | undefined;
    /** The page with the link. */
    linkingPageId?: string;
    onChange: (id: string) => void;
}) {
    const [isOpen, setIsOpen] = useState(false);
    return (
        <>
            <Picker<SitePage>
                value={value ?? null}
                placeholder="Choose a page"
                icon={<Icon name="sitemap" />}
                renderValue={(page) => (
                    <span className={styles.linkOption}>
                        <span>{page.id === linkingPageId ? `${page.label} (this page)` : page.label}</span>
                        <span>{page.path}</span>
                    </span>
                )}
                onOpen={() => setIsOpen(true)}
                onClear={() => onChange("")}
            />
            {isOpen && <PageDialog pages={pages} value={value} onChange={onChange} onClose={() => setIsOpen(false)} />}
        </>
    );
}
