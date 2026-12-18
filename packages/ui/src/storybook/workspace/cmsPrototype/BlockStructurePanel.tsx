import { type CSSProperties, type DragEvent, type KeyboardEvent, type MouseEvent, type ReactNode, useEffect, useRef, useState } from "react";

import { Breadcrumbs } from "../../../components/breadcrumbs/Breadcrumbs";
import { BulkActionBar, type BulkActionBarAction } from "../../../components/bulkActionBar/BulkActionBar";
import { Button } from "../../../components/button/Button";
import { Icon } from "../../../components/icon/Icon";
import { IconButton } from "../../../components/iconButton/IconButton";
import { Input } from "../../../components/input/Input";
import { matchesKeyboardShortcut } from "../../../components/keyboardShortcut/useKeyboardShortcut";
import { Tooltip } from "../../../components/tooltip/Tooltip";
import styles from "./cmsPrototype.module.scss";
import { BlockFieldControl, BlockIcon, BlockMenu, type BlockPlace, pastableBlocks, SpaceFields, useBlockEditor } from "./PageBlockFields";
import {
    blockLabel,
    type BlockListDefinition,
    blockSearchText,
    blockTitle,
    blockTypes,
    getOwnErrors,
    type ListAddress,
    type PageBlock,
    pageListAddress,
    pageListDefinition,
    shownBlocks,
} from "./pageBlocks";

/** A block in the structure, with the list it is in. */
interface StructureNode {
    block: PageBlock;
    address: ListAddress;
    list: BlockListDefinition;
    index: number;
    count: number;
    depth: number;
    parent: StructureNode | null;
    /** Whether the block or one of the blocks it is in is hidden. */
    isHidden: boolean;
    children: StructureNode[];
}

type StructureFilter = "hidden" | "errors" | "changed";

interface Selection {
    listKey: string;
    ids: string[];
}

function addressKey({ parentId, listKey }: ListAddress) {
    return `${parentId ?? "page"}:${listKey}`;
}

function buildNodes(
    blocks: PageBlock[],
    address: ListAddress,
    list: BlockListDefinition,
    depth: number,
    parent: StructureNode | null,
): StructureNode[] {
    return blocks.map((block, index) => {
        const node: StructureNode = {
            block,
            address,
            list,
            index,
            count: blocks.length,
            depth,
            parent,
            isHidden: !block.visible || (parent?.isHidden ?? false),
            children: [],
        };
        node.children = (blockTypes[block.type].lists ?? []).flatMap((childList) =>
            buildNodes(shownBlocks(block, childList), { parentId: block.id, listKey: childList.key }, childList, depth + 1, node),
        );
        return node;
    });
}

function flattenNodes(nodes: StructureNode[]): StructureNode[] {
    return nodes.flatMap((node) => [node, ...flattenNodes(node.children)]);
}

function ownError(node: StructureNode) {
    if (node.isHidden) {
        return undefined;
    }
    const errors = getOwnErrors(node.block);
    return Object.values(errors.fields).find((error) => error != null) ?? Object.values(errors.lists).find((error) => error != null);
}

/** The rows the tree shows: the expanded blocks' children, or, while finding, the matches and the blocks they are in. */
function visibleRows(nodes: StructureNode[], expandedIds: Set<string>, matchIds: Set<string> | null): StructureNode[] {
    return nodes.flatMap((node) => {
        const subtree = flattenNodes([node]);
        if (matchIds != null && !subtree.some(({ block }) => matchIds.has(block.id))) {
            return [];
        }
        const isOpen = matchIds != null || expandedIds.has(node.block.id);
        return [node, ...(isOpen ? visibleRows(node.children, expandedIds, matchIds) : [])];
    });
}

function isEditableTarget(target: EventTarget | null) {
    return target instanceof HTMLElement && (target.isContentEditable || target.closest("input, textarea, select, [role='textbox']") != null);
}

interface StructureTreeProps {
    nodes: StructureNode[];
    expandedIds: Set<string>;
    onExpandedChange: (id: string, isExpanded: boolean) => void;
    matchIds: Set<string> | null;
    selection: Selection | null;
    onSelectionChange: (selection: Selection | null) => void;
    onOpen: (id: string) => void;
    "aria-label": string;
}

/**
 * The blocks as a tree: a click opens a block, the arrow keys move through the tree and open and close its levels, ⌘ or ⇧ with a click
 * selects several blocks of one list. A block is dragged within its list to move it. The actions show on hover and focus only.
 */
function StructureTree({
    nodes,
    expandedIds,
    onExpandedChange,
    matchIds,
    selection,
    onSelectionChange,
    onOpen,
    "aria-label": ariaLabel,
}: StructureTreeProps) {
    const { actions, clipboard, hoveredIds, showErrors, changedIds, rowRef } = useBlockEditor();
    const rows = visibleRows(nodes, expandedIds, matchIds);
    const rowElements = useRef(new Map<string, HTMLElement>());
    const [focusedId, setFocusedId] = useState<string | null>(null);
    const [dragged, setDragged] = useState<StructureNode | null>(null);
    const [drop, setDrop] = useState<{ id: string; position: "before" | "after" } | null>(null);
    const hoveredId = hoveredIds.at(-1);
    const tabbableId = rows.some(({ block }) => block.id === focusedId) ? focusedId : rows[0]?.block.id;

    function focusRow(node: StructureNode | undefined) {
        if (node != null) {
            setFocusedId(node.block.id);
            rowElements.current.get(node.block.id)?.focus();
        }
    }

    function selectedOf(node: StructureNode) {
        return selection != null && selection.listKey === addressKey(node.address) ? selection.ids : [];
    }

    function toggleSelected(node: StructureNode) {
        const current = selectedOf(node);
        const ids = current.includes(node.block.id) ? current.filter((id) => id !== node.block.id) : [...current, node.block.id];
        onSelectionChange(ids.length > 0 ? { listKey: addressKey(node.address), ids } : null);
    }

    function selectRange(node: StructureNode) {
        const siblings = rows.filter((row) => addressKey(row.address) === addressKey(node.address));
        const anchorId = selectedOf(node).at(-1) ?? node.block.id;
        const from = siblings.findIndex(({ block }) => block.id === anchorId);
        const to = siblings.findIndex(({ block }) => block.id === node.block.id);
        const range = siblings.slice(Math.min(from, to), Math.max(from, to) + 1).map(({ block }) => block.id);
        onSelectionChange({ listKey: addressKey(node.address), ids: range });
    }

    function targets(node: StructureNode) {
        const selected = selectedOf(node);
        return selected.includes(node.block.id) ? selected : [node.block.id];
    }

    function onRowClick(event: MouseEvent<HTMLElement>, node: StructureNode) {
        // Clicks in the row's menu reach the row through the portal, but not through the page
        if (!event.currentTarget.contains(event.target as Node)) {
            return;
        }
        setFocusedId(node.block.id);
        if (event.metaKey || event.ctrlKey) {
            toggleSelected(node);
        } else if (event.shiftKey) {
            selectRange(node);
        } else {
            onSelectionChange(null);
            onOpen(node.block.id);
        }
    }

    function onRowKeyDown(event: KeyboardEvent<HTMLElement>, node: StructureNode) {
        if (event.target !== event.currentTarget) {
            return;
        }
        const position = rows.indexOf(node);
        const isExpanded = expandedIds.has(node.block.id) || matchIds != null;
        const { address, list, block } = node;
        const ids = targets(node);
        const blocksOf = (blockIds: string[]) => rows.filter((row) => blockIds.includes(row.block.id)).map((row) => row.block);
        const handled = () => event.preventDefault();
        if (event.key === "ArrowDown") {
            handled();
            focusRow(rows[position + 1]);
        } else if (event.key === "ArrowUp") {
            handled();
            focusRow(rows[position - 1]);
        } else if (event.key === "Home") {
            handled();
            focusRow(rows[0]);
        } else if (event.key === "End") {
            handled();
            focusRow(rows.at(-1));
        } else if (event.key === "ArrowRight" && node.children.length > 0) {
            handled();
            if (isExpanded) {
                focusRow(node.children[0]);
            } else {
                onExpandedChange(block.id, true);
            }
        } else if (event.key === "ArrowLeft") {
            handled();
            if (isExpanded && node.children.length > 0 && matchIds == null) {
                onExpandedChange(block.id, false);
            } else {
                focusRow(node.parent ?? undefined);
            }
        } else if (event.key === "Enter") {
            handled();
            onOpen(block.id);
        } else if (event.key === " ") {
            handled();
            toggleSelected(node);
        } else if ((event.key === "Delete" || event.key === "Backspace") && !list.isFixed) {
            handled();
            focusRow(rows[position + 1] ?? rows[position - 1]);
            actions.remove(address, ids);
            onSelectionChange(null);
        } else if (matchesKeyboardShortcut(event, "mod+d") && !list.isFixed) {
            handled();
            actions.duplicate(address, ids);
        } else if (matchesKeyboardShortcut(event, "mod+c")) {
            handled();
            actions.copy(blocksOf(ids));
        } else if (matchesKeyboardShortcut(event, "mod+x") && !list.isFixed) {
            handled();
            actions.cut(address, blocksOf(ids));
            onSelectionChange(null);
        } else if (matchesKeyboardShortcut(event, "mod+v") && pastableBlocks(clipboard, list).length > 0) {
            handled();
            actions.paste(address, node.index + 1, list);
        } else if (matchesKeyboardShortcut(event, "alt+shift+ArrowUp") && !list.isFixed && node.index > 0) {
            handled();
            actions.reorder(address, node.index, node.index - 1);
        } else if (matchesKeyboardShortcut(event, "alt+shift+ArrowDown") && !list.isFixed && node.index < node.count - 1) {
            handled();
            actions.reorder(address, node.index, node.index + 1);
        }
    }

    function onDragOver(event: DragEvent<HTMLElement>, node: StructureNode) {
        if (dragged == null || dragged.block.id === node.block.id || addressKey(dragged.address) !== addressKey(node.address)) {
            return;
        }
        event.preventDefault();
        const rect = event.currentTarget.getBoundingClientRect();
        const position = event.clientY < rect.top + rect.height / 2 ? "before" : "after";
        if (drop?.id !== node.block.id || drop.position !== position) {
            setDrop({ id: node.block.id, position });
        }
    }

    function onDrop(event: DragEvent<HTMLElement>, node: StructureNode) {
        event.preventDefault();
        if (dragged != null && drop != null) {
            const insertAt = drop.position === "before" ? node.index : node.index + 1;
            const toIndex = dragged.index < insertAt ? insertAt - 1 : insertAt;
            if (toIndex !== dragged.index) {
                actions.reorder(node.address, dragged.index, toIndex);
            }
        }
        setDragged(null);
        setDrop(null);
    }

    if (rows.length === 0) {
        return matchIds != null ? <p className={styles.structureEmpty}>No block matches.</p> : null;
    }

    return (
        <div role="tree" aria-label={ariaLabel} aria-multiselectable className={styles.structureTree} onMouseLeave={() => actions.hover(null)}>
            {rows.map((node) => {
                const { block, address, list, index } = node;
                const hasChildren = node.children.length > 0;
                const isExpanded = hasChildren && (expandedIds.has(block.id) || matchIds != null);
                const isSelected = selectedOf(node).includes(block.id);
                const title = blockTitle(block);
                const label = blockLabel(block);
                const detail = title !== label ? label : (blockTypes[block.type].summary(block) ?? "");
                const error = showErrors ? ownError(node) : undefined;
                const isContext = matchIds != null && !matchIds.has(block.id);
                return (
                    <div
                        key={block.id}
                        ref={(element) => {
                            rowRef(block.id)(element);
                            if (element != null) {
                                rowElements.current.set(block.id, element);
                            } else {
                                rowElements.current.delete(block.id);
                            }
                        }}
                        role="treeitem"
                        aria-level={node.depth + 1}
                        aria-setsize={node.count}
                        aria-posinset={index + 1}
                        aria-expanded={hasChildren ? isExpanded : undefined}
                        aria-selected={isSelected}
                        aria-label={`${title}${title !== label ? `, ${label}` : ""}${block.visible ? "" : ", hidden"}${error != null ? `, ${error}` : ""}`}
                        tabIndex={block.id === tabbableId ? 0 : -1}
                        className={styles.treeRow}
                        style={{ "--depth": node.depth } as CSSProperties}
                        data-block-id={block.id}
                        data-hidden={node.isHidden ? "" : undefined}
                        data-hovered={hoveredId === block.id ? "" : undefined}
                        data-selected={isSelected ? "" : undefined}
                        data-context={isContext ? "" : undefined}
                        data-drop={drop?.id === block.id ? drop.position : undefined}
                        draggable={!list.isFixed}
                        onDragStart={(event) => {
                            event.dataTransfer.effectAllowed = "move";
                            event.dataTransfer.setData("text/plain", title);
                            setDragged(node);
                        }}
                        onDragEnd={() => {
                            setDragged(null);
                            setDrop(null);
                        }}
                        onDragOver={(event) => onDragOver(event, node)}
                        onDrop={(event) => onDrop(event, node)}
                        onClick={(event) => onRowClick(event, node)}
                        onFocus={() => setFocusedId(block.id)}
                        onKeyDown={(event) => onRowKeyDown(event, node)}
                        onMouseEnter={() => actions.hover(block.id)}
                    >
                        <span className={styles.treeTwisty}>
                            {hasChildren && (
                                <button
                                    type="button"
                                    tabIndex={-1}
                                    aria-hidden
                                    data-expanded={isExpanded ? "" : undefined}
                                    disabled={matchIds != null}
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        onExpandedChange(block.id, !isExpanded);
                                    }}
                                >
                                    <Icon name="chevron-right" />
                                </button>
                            )}
                        </span>
                        <span className={styles.treeIcon}>
                            <BlockIcon block={block} />
                        </span>
                        <span className={styles.treeText}>
                            <span className={styles.treeTitle}>{title}</span>
                            {detail !== "" && <span className={styles.treeType}>{detail}</span>}
                        </span>
                        <span className={styles.treeStatus} aria-hidden>
                            {!block.visible && <Icon name="eye-off" />}
                            {error != null && <span className={styles.treeErrorDot} title={error} />}
                            {changedIds.has(block.id) && <span className={styles.changedDot} title="Changed since saving" />}
                        </span>
                        <span className={styles.treeActions}>
                            <Tooltip content={block.visible ? "Hide · not live, stays saved" : "Show"}>
                                <IconButton
                                    variant="text"
                                    color="secondary"
                                    size="small"
                                    tabIndex={-1}
                                    aria-label={block.visible ? `Hide “${title}”` : `Show “${title}”`}
                                    onClick={() => actions.setVisible(targets(node), !block.visible)}
                                >
                                    <Icon name={block.visible ? "eye" : "eye-off"} />
                                </IconButton>
                            </Tooltip>
                            {!list.isFixed && (
                                <Tooltip content={`Insert ${list.itemNoun} below`}>
                                    <IconButton
                                        variant="text"
                                        color="secondary"
                                        size="small"
                                        tabIndex={-1}
                                        aria-label={`Insert ${list.itemNoun} below “${title}”`}
                                        onClick={() => actions.add(address, index + 1, list)}
                                    >
                                        <Icon name="plus" />
                                    </IconButton>
                                </Tooltip>
                            )}
                            <BlockMenu block={block} place={{ address, list, index, count: node.count }} hasEdit />
                        </span>
                    </div>
                );
            })}
        </div>
    );
}

function SelectionBar({
    selection,
    nodes,
    onSelectionChange,
}: {
    selection: Selection | null;
    nodes: StructureNode[];
    onSelectionChange: (selection: Selection | null) => void;
}) {
    const { actions, clipboard } = useBlockEditor();
    const selected =
        selection != null
            ? flattenNodes(nodes).filter((node) => addressKey(node.address) === selection.listKey && selection.ids.includes(node.block.id))
            : [];
    const first = selected[0];
    const ids = selected.map(({ block }) => block.id);
    const blocks = selected.map(({ block }) => block);
    const canChange = first != null && !first.list.isFixed;
    const pasteIndex = Math.max(-1, ...selected.map(({ index }) => index)) + 1;
    const pastable = first != null ? pastableBlocks(clipboard, first.list) : [];
    const clear = () => onSelectionChange(null);
    const bulkActions: BulkActionBarAction[] =
        first == null
            ? []
            : [
                  { label: "Show", icon: <Icon name="eye" />, onClick: () => actions.setVisible(ids, true) },
                  { label: "Hide", icon: <Icon name="eye-off" />, onClick: () => actions.setVisible(ids, false) },
                  { label: "Copy", icon: <Icon name="copy" />, onClick: () => actions.copy(blocks) },
                  { label: "Save as snippet", icon: <Icon name="save" />, onClick: () => actions.saveSnippet(blocks) },
                  ...(canChange
                      ? [
                            {
                                label: "Paste below",
                                icon: <Icon name="paste-add" />,
                                disabled: pastable.length === 0,
                                disabledReason: "Copy a block that fits here first",
                                onClick: () => actions.paste(first.address, pasteIndex, first.list),
                            },
                            { label: "Duplicate", icon: <Icon name="duplicate" />, onClick: () => actions.duplicate(first.address, ids) },
                            {
                                label: "Cut",
                                icon: <Icon name="cut" />,
                                onClick: () => {
                                    actions.cut(first.address, blocks);
                                    clear();
                                },
                            },
                            {
                                label: "Delete",
                                icon: <Icon name="trash" />,
                                color: "error" as const,
                                onClick: () => {
                                    actions.remove(first.address, ids);
                                    clear();
                                },
                            },
                        ]
                      : []),
              ];
    return (
        <BulkActionBar
            count={selected.length}
            onClear={clear}
            actions={bulkActions}
            labels={{ count: (count) => `${count} ${count === 1 ? "block" : "blocks"} selected` }}
        />
    );
}

/**
 * The open block: its fields, then its nested blocks as a tree. The panel's bar names the block and holds its actions.
 */
function BlockInspector({
    node,
    isHiddenByParent,
    tree,
}: {
    node: StructureNode;
    isHiddenByParent: boolean;
    tree: Omit<StructureTreeProps, "nodes" | "aria-label">;
}) {
    const { actions } = useBlockEditor();
    const { block } = node;
    const definition = blockTypes[block.type];
    const errors = getOwnErrors(block);
    const shownFields = definition.fields.filter((field) => field.isShown?.(block.fields) ?? true);
    const { showErrors } = useBlockEditor();
    return (
        <div className={styles.inspector}>
            {isHiddenByParent && <p className={styles.inspectorNote}>Not live: a block it is in is hidden.</p>}
            {block.type === "space" && <SpaceFields block={block} />}
            {shownFields.map((field) => (
                <BlockFieldControl
                    key={field.key}
                    block={block}
                    field={field}
                    error={errors.fields[field.key]}
                    onChange={(value) => actions.changeFields(block.id, { ...block.fields, [field.key]: value })}
                />
            ))}
            {(definition.lists ?? []).map((list) => {
                const address = { parentId: block.id, listKey: list.key };
                const children = node.children.filter((child) => addressKey(child.address) === addressKey(address));
                const error = errors.lists[list.key];
                return (
                    <section key={list.key} className={styles.inspectorList} aria-label={list.label}>
                        <div className={styles.inspectorListHead}>
                            <span>
                                {list.label} <span className={styles.inspectorListCount}>{children.length}</span>
                            </span>
                            {!list.isFixed && (
                                <Button
                                    variant="text"
                                    size="small"
                                    startIcon={<Icon name="plus" />}
                                    onClick={() => actions.add(address, children.length, list)}
                                >
                                    Add {list.itemNoun}
                                </Button>
                            )}
                        </div>
                        <StructureTree {...tree} nodes={children} aria-label={list.label} />
                        {children.length === 0 && <p className={styles.structureEmpty}>No {list.itemNoun}s yet.</p>}
                        {showErrors && error != null && <p className={styles.inspectorError}>{error}</p>}
                    </section>
                );
            })}
        </div>
    );
}

interface BlockStructurePanelProps {
    blocks: PageBlock[];
    /** The open block and the blocks it is in, outermost first; empty on the page's level. */
    openPath: PageBlock[];
    onOpen: (id: string | null) => void;
    /** The editor's own options, e.g. undo and the personal settings. */
    menu: ReactNode;
}

/**
 * The page's blocks as one tree, all levels at once, with a search that keeps the matches in their place. A block opens its fields in
 * place of the tree; Escape goes back up. Hidden, invalid, and changed blocks are counted only when there are any.
 */
export function BlockStructurePanel({ blocks, openPath, onOpen, menu }: BlockStructurePanelProps) {
    const { actions, showErrors, changedIds } = useBlockEditor();
    const [query, setQuery] = useState("");
    const [isSearching, setIsSearching] = useState(false);
    const [filter, setFilter] = useState<StructureFilter | null>(null);
    const [selection, setSelection] = useState<Selection | null>(null);
    const [expandedIds, setExpandedIds] = useState(() => new Set(blocks.map((block) => block.id)));
    const searchRef = useRef<HTMLInputElement>(null);
    const nodes = buildNodes(blocks, pageListAddress, pageListDefinition, 0, null);
    const allNodes = flattenNodes(nodes);
    const openBlock = openPath.at(-1);
    const openNode = openBlock != null ? allNodes.find(({ block }) => block.id === openBlock.id) : undefined;
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const filters: Record<StructureFilter, (node: StructureNode) => boolean> = {
        hidden: ({ block }) => !block.visible,
        errors: (node) => ownError(node) != null,
        changed: ({ block }) => changedIds.has(block.id),
    };
    const counts = {
        hidden: allNodes.filter(filters.hidden).length,
        errors: showErrors ? allNodes.filter(filters.errors).length : 0,
        changed: allNodes.filter(filters.changed).length,
    };
    const isFinding = words.length > 0 || filter != null;
    const matchIds = isFinding
        ? new Set(
              allNodes
                  .filter((node) => (filter == null || filters[filter](node)) && words.every((word) => blockSearchText(node.block).includes(word)))
                  .map(({ block }) => block.id),
          )
        : null;
    const openPathKey = openPath.map((block) => block.id).join(",");

    useEffect(() => {
        if (openPathKey !== "") {
            setExpandedIds((current) => new Set([...current, ...openPathKey.split(",")]));
        }
        setSelection(null);
    }, [openPathKey]);

    useEffect(() => {
        function onKeyDown(event: globalThis.KeyboardEvent) {
            if (isEditableTarget(event.target) || document.querySelector("[role='dialog'], [role='menu']") != null) {
                return;
            }
            if (event.key === "/") {
                event.preventDefault();
                setIsSearching(true);
                window.requestAnimationFrame(() => searchRef.current?.focus());
            } else if (event.key === "Escape" && selection != null) {
                event.preventDefault();
                setSelection(null);
            } else if (event.key === "Escape" && openBlock != null) {
                event.preventDefault();
                onOpen(openPath.at(-2)?.id ?? null);
            }
        }
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    });

    function closeSearch() {
        setQuery("");
        setFilter(null);
        setIsSearching(false);
    }

    const tree: Omit<StructureTreeProps, "nodes" | "aria-label"> = {
        expandedIds,
        onExpandedChange: (id, isExpanded) =>
            setExpandedIds((current) => {
                const next = new Set(current);
                if (isExpanded) {
                    next.add(id);
                } else {
                    next.delete(id);
                }
                return next;
            }),
        matchIds,
        selection,
        onSelectionChange: setSelection,
        onOpen: (id) => {
            if (isFinding) {
                closeSearch();
            }
            onOpen(id);
        },
    };

    const statusPills = (
        [
            { key: "hidden", label: "hidden", icon: <Icon name="eye-off" /> },
            { key: "errors", label: counts.errors === 1 ? "error" : "errors", icon: <span className={styles.treeErrorDot} /> },
            { key: "changed", label: "changed", icon: <span className={styles.changedDot} /> },
        ] as const
    ).filter(({ key }) => counts[key] > 0 || filter === key);

    const showTree = openNode == null || isFinding;

    return (
        <div className={styles.structurePanel}>
            <div className={styles.structureBar}>
                {isSearching || isFinding ? (
                    <>
                        <Input
                            ref={searchRef}
                            type="search"
                            aria-label="Find blocks"
                            placeholder="Find blocks on all levels"
                            className={styles.structureSearch}
                            value={query}
                            startAdornment={<Icon name="search" />}
                            onChange={(event) => setQuery(event.target.value)}
                            onKeyDown={(event) => {
                                if (event.key === "Escape") {
                                    event.preventDefault();
                                    closeSearch();
                                }
                            }}
                            autoFocus
                        />
                        <Button variant="text" color="secondary" size="small" onClick={closeSearch}>
                            Done
                        </Button>
                    </>
                ) : openNode != null ? (
                    <>
                        <Tooltip content="Back · Esc">
                            <IconButton
                                variant="text"
                                color="secondary"
                                size="small"
                                aria-label="Back"
                                onClick={() => onOpen(openPath.at(-2)?.id ?? null)}
                            >
                                <Icon name="arrow-left" />
                            </IconButton>
                        </Tooltip>
                        <span className={styles.structureCrumbs}>
                            <Breadcrumbs
                                separator="›"
                                maxItems={3}
                                labels={{ breadcrumbs: "Open block" }}
                                items={[
                                    { label: "Page", onClick: () => onOpen(null) },
                                    ...openPath.map((block) => ({ label: blockLabel(block), onClick: () => onOpen(block.id) })),
                                ]}
                            />
                        </span>
                        <Tooltip content={openNode.block.visible ? "Hide · not live, stays saved" : "Show"}>
                            <IconButton
                                variant="text"
                                color="secondary"
                                size="small"
                                aria-label={openNode.block.visible ? "Hide block" : "Show block"}
                                aria-pressed={!openNode.block.visible}
                                onClick={() => actions.setVisible([openNode.block.id], !openNode.block.visible)}
                            >
                                <Icon name={openNode.block.visible ? "eye" : "eye-off"} />
                            </IconButton>
                        </Tooltip>
                        <BlockMenu block={openNode.block} place={placeOf(openNode)} />
                    </>
                ) : (
                    <>
                        <span className={styles.structureTitle}>Page</span>
                        <Tooltip content="Find blocks · /">
                            <IconButton
                                variant="text"
                                color="secondary"
                                size="small"
                                aria-label="Find blocks"
                                onClick={() => {
                                    setIsSearching(true);
                                }}
                            >
                                <Icon name="search" />
                            </IconButton>
                        </Tooltip>
                        {menu}
                    </>
                )}
            </div>
            {showTree && statusPills.length > 0 && (
                <div className={styles.structurePills} role="group" aria-label="Show only">
                    {statusPills.map(({ key, label, icon }) => (
                        <button
                            key={key}
                            type="button"
                            className={styles.structurePill}
                            data-tone={key}
                            aria-pressed={filter === key}
                            onClick={() => setFilter(filter === key ? null : key)}
                        >
                            {icon}
                            {counts[key]} {label}
                        </button>
                    ))}
                </div>
            )}
            {showTree ? (
                <>
                    <StructureTree {...tree} nodes={nodes} aria-label="Page structure" />
                    {!isFinding && (
                        <Button
                            variant="text"
                            size="small"
                            className={styles.structureAdd}
                            startIcon={<Icon name="plus" />}
                            onClick={() => actions.add(pageListAddress, blocks.length, pageListDefinition)}
                        >
                            Add block
                        </Button>
                    )}
                </>
            ) : (
                openNode != null && (
                    <BlockInspector key={openNode.block.id} node={openNode} isHiddenByParent={openNode.parent?.isHidden ?? false} tree={tree} />
                )
            )}
            <SelectionBar selection={selection} nodes={nodes} onSelectionChange={setSelection} />
        </div>
    );
}

function placeOf(node: StructureNode): BlockPlace {
    return { address: node.address, list: node.list, index: node.index, count: node.count };
}
