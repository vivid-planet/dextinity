import { clsx } from "clsx";
import {
    type DragEvent,
    forwardRef,
    type HTMLAttributes,
    type KeyboardEvent,
    type MouseEvent,
    type PointerEvent,
    type ReactNode,
    useEffect,
    useId,
    useRef,
    useState,
} from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { useMergedRef } from "../../utils/useMergedRef";
import { Checkbox } from "../checkbox/Checkbox";
import { Icon } from "../icon/Icon";
import { useKeyboardShortcutPlatform } from "../keyboardShortcut/keyboardShortcutPlatform";
import { matchesKeyboardShortcut } from "../keyboardShortcut/useKeyboardShortcut";
import { StatusIndicator, type StatusIndicatorStatus } from "../statusIndicator/StatusIndicator";
import { readTooltipDelay, Tooltip } from "../tooltip/Tooltip";
import styles from "./TreeView.module.scss";

/** A node of a `TreeView`. */
export interface TreeNode {
    /** A stable id. */
    id: string;
    /** The name. */
    label: string;
    /**
     * Sets the icon before the name.
     *
     * @defaultValue `"folder"` for a node with children, `"page"` otherwise
     */
    type?: "page" | "link" | "folder";
    /** Replaces the icon of `type`, e.g. `<Icon name="home" />` for the home page. */
    icon?: ReactNode;
    /** Shown as a dot at the end of the row, with the text in a tooltip; see `showStatus` and `renderStatus`. */
    status?: StatusIndicatorStatus;
    /** Shown on hover, e.g. the page's URL path. */
    path?: string;
    /**
     * Shows the "hidden in menu" symbol after the name.
     *
     * @defaultValue `false`
     */
    hiddenInMenu?: boolean;
    /** Shown after the name in small print, e.g. the number of pages below a page; announced with `labels.count`. */
    count?: number;
    /** The child nodes. */
    children?: TreeNode[];
}

/** Where a dragged node is dropped, relative to the target node. */
export interface TreeViewMove {
    /** The dragged node. */
    id: string;
    /** The node it was dropped on. */
    targetId: string;
    /** `before` and `after` make it a sibling of the target, `inside` its last child. */
    position: "before" | "after" | "inside";
}

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type TreeViewOwnerState = {
    checkable: boolean;
    draggable: boolean;
    filtered: boolean;
    guideLines: boolean;
};

export interface TreeViewLabels {
    /** The accessible name of the "hidden in menu" symbol. */
    hiddenInMenu: string;
    /** Describes a node's `count` to screen readers, e.g. "3 items inside". */
    count: (count: number) => string;
}

export const defaultTreeViewLabels: TreeViewLabels = {
    hiddenInMenu: "Hidden in menu",
    count: (count) => (count === 1 ? "1 item inside" : `${count} items inside`),
};

export interface TreeViewSlotProps {
    /** Props for each `row` slot, the visible line of a node. */
    row?: SlotPropsValue<TreeViewOwnerState, "div">;
}

export interface TreeViewProps extends Omit<HTMLAttributes<HTMLUListElement>, "className" | "children" | "onSelect"> {
    /** The root nodes. */
    nodes: TreeNode[];
    /** The accessible name of the tree. */
    "aria-label": string;
    /** The ids of the expanded nodes. */
    expandedIds: string[];
    /** Called with the new expanded ids when a node is expanded or collapsed. */
    onExpandedChange: (ids: string[]) => void;
    /** The active node, usually the one shown in the detail panel. */
    selectedId?: string;
    /** Called when a node is clicked, or Enter is pressed on it. */
    onSelect?: (id: string) => void;
    /**
     * Called on Enter or a double-click on a node, after `onSelect`; usually opens the edit view. A single click only selects. A double-click
     * on the expand toggle, the checkbox or the actions doesn't open.
     */
    onOpen?: (id: string) => void;
    /**
     * Shows checkboxes to mark several nodes, e.g. for bulk actions. Space toggles the focused node, Shift+Arrow extends the marking.
     *
     * @defaultValue `false`
     */
    checkable?: boolean;
    /**
     * The ids of the marked nodes.
     *
     * @defaultValue `[]`
     */
    checkedIds?: string[];
    /** Called with the new marked ids. */
    onCheckedChange?: (ids: string[]) => void;
    /**
     * Shows only the nodes it returns `true` for, plus their ancestors, which are dimmed as context and stay expanded.
     */
    filter?: (node: TreeNode) => boolean;
    /**
     * Lets nodes be moved by dragging, with a drag handle on hover, and by keyboard: `mod+x` (⌘X on Apple platforms, Ctrl+X
     * elsewhere) cuts the focused node, `mod+v` moves it inside the focused node as its last child, `shift+mod+v` right after it, Escape
     * cancels.
     *
     * While a node is cut, the tree handles `mod+v` and `shift+mod+v` before `onKeyDown`, which gets them with `defaultPrevented` set,
     * so a paste of your own, e.g. of copied nodes, doesn't run as well. `mod+c` ends the cut: the later of cut and copy is pasted.
     *
     * @defaultValue `false`
     */
    draggable?: boolean;
    /** Called when a dragged node is dropped, or a cut node is pasted. */
    onMove?: (move: TreeViewMove) => void;
    /** Whether a dragged or cut node may be moved there; by default anywhere except on itself and its descendants. */
    canDrop?: (move: TreeViewMove) => boolean;
    /**
     * Draws a vertical line along the children of each expanded node, connecting them to their parent.
     *
     * @defaultValue `true`
     */
    guideLines?: boolean;
    /**
     * Actions at the end of a row, shown on hover, focus, and on the active node. Their room is kept while they are hidden, so the
     * row doesn't shift. In a narrow tree, only the active and the focused row show them, so the names keep their room.
     */
    renderActions?: (node: TreeNode) => ReactNode;
    /**
     * Shows each node's `status` as a dot at the end of the row. Turn it off where the status doesn't matter, e.g. in a dialog that
     * picks a target.
     *
     * @defaultValue `true`
     */
    showStatus?: boolean;
    /**
     * Replaces the status dot with content that stays visible, before the actions, e.g. a `StatusMenu` to change the status in place.
     * The contents of all rows line up in a column. In a narrow tree, a `StatusMenu` shows only its dot.
     */
    renderStatus?: (node: TreeNode) => ReactNode;
    /** Texts for translation; missing keys fall back to `defaultTreeViewLabels`. */
    labels?: Partial<TreeViewLabels>;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: TreeViewSlotProps;
}

interface VisibleNode {
    node: TreeNode;
    parentId: string | undefined;
    level: number;
    hasChildren: boolean;
    expanded: boolean;
    /** Its children are still shown while they collapse. */
    closing: boolean;
}

interface Expansion {
    expandedIds: string[];
    /** Collapsed nodes whose children are shown until the collapse animation ends. */
    closingIds: string[];
    /** Expanded nodes whose children are animated in. */
    openingIds: string[];
}

/** Long enough for the collapse animation to end; clears it where `animationend` never comes, e.g. without rendering. */
const expansionAnimationTimeout = 1000;

const typeIcons = { page: "file", link: "link", folder: "folder" } as const;

function collectParents(nodes: TreeNode[], parentId: string | undefined, parents: Map<string, string | undefined>) {
    for (const node of nodes) {
        parents.set(node.id, parentId);
        if (node.children != null) {
            collectParents(node.children, node.id, parents);
        }
    }
    return parents;
}

function isDescendantOrSelf(parents: Map<string, string | undefined>, id: string, ancestorId: string) {
    let current: string | undefined = id;
    while (current != null) {
        if (current === ancestorId) {
            return true;
        }
        current = parents.get(current);
    }
    return false;
}

/** Returns the ids of the nodes with children, e.g. to expand all of them. */
export function getExpandableTreeNodeIds(nodes: TreeNode[]): string[] {
    return nodes.flatMap((node) => (node.children != null && node.children.length > 0 ? [node.id, ...getExpandableTreeNodeIds(node.children)] : []));
}

/**
 * Returns the ids of the nodes a `TreeView` with the same `expandedIds` and `filter` shows, in their order, e.g. to select all visible
 * nodes. While filtering, it leaves out the ancestors shown only as context.
 */
export function getVisibleTreeNodeIds(nodes: TreeNode[], expandedIds: string[], filter?: (node: TreeNode) => boolean): string[] {
    const expanded = new Set(expandedIds);
    const included = new Set<string>();
    const matching = new Set<string>();
    if (filter != null) {
        collectIncluded(nodes, filter, included, matching);
    }
    const collect = (levelNodes: TreeNode[]): string[] =>
        levelNodes.flatMap((node) => {
            if (filter != null && !included.has(node.id)) {
                return [];
            }
            const isMatch = filter == null || matching.has(node.id);
            // A context ancestor always shows its matching descendants
            const isExpanded = expanded.has(node.id) || !isMatch;
            return [...(isMatch ? [node.id] : []), ...(isExpanded ? collect(node.children ?? []) : [])];
        });
    return collect(nodes);
}

/** Returns the ids of the nodes matching `filter` and of their ancestors. */
function collectIncluded(nodes: TreeNode[], filter: (node: TreeNode) => boolean, included: Set<string>, matching: Set<string>) {
    let anyIncluded = false;
    for (const node of nodes) {
        const childIncluded = node.children != null && collectIncluded(node.children, filter, included, matching);
        const matches = filter(node);
        if (matches) {
            matching.add(node.id);
        }
        if (matches || childIncluded) {
            included.add(node.id);
            anyIncluded = true;
        }
    }
    return anyIncluded;
}

function haveSameIds(a: string[], b: string[]) {
    const setOfA = new Set(a);
    return a.length === b.length && b.every((id) => setOfA.has(id));
}

function getDropPosition(event: DragEvent<HTMLElement>, allowInside: boolean): TreeViewMove["position"] {
    const rect = event.currentTarget.getBoundingClientRect();
    const offset = (event.clientY - rect.top) / rect.height;
    if (!allowInside) {
        return offset < 0.5 ? "before" : "after";
    }
    return offset < 0.25 ? "before" : offset > 0.75 ? "after" : "inside";
}

function stopPropagation(event: MouseEvent | KeyboardEvent) {
    event.stopPropagation();
}

const focusableSelector = "a[href], button, input, select, textarea, [tabindex]";
const savedTabIndexAttribute = "data-dextinity-tree-view-tabindex";

/** Keeps the actions of rows other than the tab stop out of the Tab order, so the tree stays a single tab stop with its actions. */
function updateActionsTabOrder(actions: HTMLElement, isTabStop: boolean) {
    for (const element of actions.querySelectorAll<HTMLElement>(focusableSelector)) {
        const savedTabIndex = element.getAttribute(savedTabIndexAttribute);
        if (isTabStop) {
            if (savedTabIndex != null) {
                if (savedTabIndex === "") {
                    element.removeAttribute("tabindex");
                } else {
                    element.setAttribute("tabindex", savedTabIndex);
                }
                element.removeAttribute(savedTabIndexAttribute);
            }
        } else if (savedTabIndex == null) {
            element.setAttribute(savedTabIndexAttribute, element.getAttribute("tabindex") ?? "");
            element.setAttribute("tabindex", "-1");
        }
    }
}

/**
 * A hierarchy such as the page tree: expand, select, mark several nodes, and move them by dragging. Follows the WAI-ARIA tree
 * pattern for keyboard use.
 */
export const TreeView = forwardRef<HTMLUListElement, TreeViewProps>(function TreeView(
    {
        nodes,
        "aria-label": ariaLabel,
        expandedIds,
        onExpandedChange,
        selectedId,
        onSelect,
        onOpen,
        checkable = false,
        checkedIds = [],
        onCheckedChange,
        filter,
        draggable = false,
        onMove,
        canDrop,
        guideLines = true,
        renderActions,
        showStatus = true,
        renderStatus,
        labels: labelsProp,
        className,
        slotProps,
        onKeyDown,
        ...restProps
    },
    ref,
) {
    const labels = { ...defaultTreeViewLabels, ...labelsProp };
    const ownerState: TreeViewOwnerState = { checkable, draggable, filtered: filter != null, guideLines };
    const baseId = useId();
    const rootRef = useRef<HTMLUListElement>(null);
    const setRootRef = useMergedRef(rootRef, ref);
    const itemRefs = useRef(new Map<string, HTMLLIElement>());
    const [focusedId, setFocusedId] = useState<string>();
    const [draggedId, setDraggedId] = useState<string>();
    const [dropTarget, setDropTarget] = useState<Omit<TreeViewMove, "id">>();
    const [cutId, setCutId] = useState<string>();
    const apple = useKeyboardShortcutPlatform() === "apple";
    const labelRefs = useRef(new Map<string, HTMLSpanElement>());
    const [fullLabelId, setFullLabelId] = useState<string>();
    const fullLabelTimeout = useRef<ReturnType<typeof setTimeout>>(undefined);
    const [expansion, setExpansion] = useState<Expansion>({ expandedIds, closingIds: [], openingIds: [] });
    if (expansion.expandedIds !== expandedIds && !haveSameIds(expansion.expandedIds, expandedIds)) {
        const previous = new Set(expansion.expandedIds);
        const current = new Set(expandedIds);
        setExpansion({
            expandedIds,
            closingIds: [...expansion.closingIds.filter((id) => !current.has(id)), ...expansion.expandedIds.filter((id) => !current.has(id))],
            openingIds: [...expansion.openingIds.filter((id) => current.has(id)), ...expandedIds.filter((id) => !previous.has(id))],
        });
    }
    const closing = new Set(expansion.closingIds);
    const opening = new Set(expansion.openingIds);

    const expanded = new Set(expandedIds);
    const checked = new Set(checkedIds);
    const included = new Set<string>();
    const matching = new Set<string>();
    if (filter != null) {
        collectIncluded(nodes, filter, included, matching);
    }
    const parents = collectParents(nodes, undefined, new Map());

    const visibleNodes: VisibleNode[] = [];
    // Also holds the children of collapsing nodes, which are rendered but can't be reached
    const renderedById = new Map<string, VisibleNode>();
    const collectVisible = (levelNodes: TreeNode[], parentId: string | undefined, level: number, collapsing: boolean) => {
        for (const node of levelNodes) {
            if (filter != null && !included.has(node.id)) {
                continue;
            }
            const children = node.children?.filter((child) => filter == null || included.has(child.id)) ?? [];
            const isExpanded = children.length > 0 && (expanded.has(node.id) || (filter != null && !matching.has(node.id)));
            const isClosing = !collapsing && !isExpanded && children.length > 0 && closing.has(node.id);
            const visibleNode = { node, parentId, level, hasChildren: children.length > 0, expanded: isExpanded, closing: isClosing };
            renderedById.set(node.id, visibleNode);
            if (!collapsing) {
                visibleNodes.push(visibleNode);
            }
            if (isExpanded || isClosing) {
                collectVisible(children, node.id, level + 1, collapsing || isClosing);
            }
        }
    };
    collectVisible(nodes, undefined, 1, false);

    const visibleIds = visibleNodes.map((visibleNode) => visibleNode.node.id);
    const tabStopId =
        focusedId != null && visibleIds.includes(focusedId)
            ? focusedId
            : selectedId != null && visibleIds.includes(selectedId)
              ? selectedId
              : visibleIds[0];

    useEffect(() => {
        for (const actions of rootRef.current?.querySelectorAll<HTMLElement>("[data-actions-for]") ?? []) {
            updateActionsTabOrder(actions, actions.dataset.actionsFor === tabStopId);
        }
    });

    useEffect(() => () => clearTimeout(fullLabelTimeout.current), []);

    const hasExpansionAnimation = expansion.closingIds.length > 0 || expansion.openingIds.length > 0;
    useEffect(() => {
        if (!hasExpansionAnimation) {
            return;
        }
        const timeout = setTimeout(() => setExpansion((previous) => ({ ...previous, closingIds: [], openingIds: [] })), expansionAnimationTimeout);
        return () => clearTimeout(timeout);
    }, [hasExpansionAnimation, expansion]);

    const endExpansionAnimation = (id: string) => {
        setExpansion((previous) => ({
            ...previous,
            // Nodes collapsed inside it ended with it
            closingIds: previous.closingIds.filter((closingId) => !isDescendantOrSelf(parents, closingId, id)),
            openingIds: previous.openingIds.filter((openingId) => openingId !== id),
        }));
    };

    const isLabelTruncated = (id: string) => {
        const label = labelRefs.current.get(id);
        return label != null && label.scrollWidth > label.clientWidth;
    };
    const showFullLabel = (id: string, delay = 0) => {
        clearTimeout(fullLabelTimeout.current);
        if (!isLabelTruncated(id)) {
            setFullLabelId(undefined);
            return;
        }
        if (delay === 0) {
            setFullLabelId(id);
        } else {
            fullLabelTimeout.current = setTimeout(() => setFullLabelId(id), delay);
        }
    };
    const hideFullLabel = (id?: string) => {
        clearTimeout(fullLabelTimeout.current);
        setFullLabelId((previous) => (id == null || previous === id ? undefined : previous));
    };

    const focusNode = (id: string) => {
        setFocusedId(id);
        itemRefs.current.get(id)?.focus();
    };
    const setExpanded = (id: string, isExpanded: boolean) => {
        onExpandedChange(isExpanded ? [...expandedIds, id] : expandedIds.filter((expandedId) => expandedId !== id));
    };
    const setChecked = (ids: string[], isChecked: boolean) => {
        const changed = new Set(ids);
        const others = checkedIds.filter((checkedId) => !changed.has(checkedId));
        onCheckedChange?.(isChecked ? [...others, ...ids] : others);
    };

    const isDropAllowed = (move: TreeViewMove) => !isDescendantOrSelf(parents, move.targetId, move.id) && (canDrop == null || canDrop(move));

    /** Pastes the cut node; runs before `onKeyDown`, so a paste of the consumer's own doesn't also run. */
    const handleCutKeys = (event: KeyboardEvent<HTMLUListElement>, id: string) => {
        if (cutId == null) {
            return;
        }
        const pastesAfter = matchesKeyboardShortcut(event, "shift+mod+v", apple);
        if (pastesAfter || matchesKeyboardShortcut(event, "mod+v", apple)) {
            event.preventDefault();
            const move: TreeViewMove = { id: cutId, targetId: id, position: pastesAfter ? "after" : "inside" };
            if (isDropAllowed(move)) {
                onMove?.(move);
                setCutId(undefined);
            }
        } else if (matchesKeyboardShortcut(event, "mod+c", apple)) {
            setCutId(undefined);
        }
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
        const target = event.target as HTMLElement;
        const isItem = target.getAttribute("role") === "treeitem";
        if (draggable && isItem && target.dataset.id != null) {
            handleCutKeys(event, target.dataset.id);
        }
        onKeyDown?.(event);
        if (event.defaultPrevented || !isItem) {
            return;
        }
        const id = target.dataset.id;
        const index = visibleNodes.findIndex((visibleNode) => visibleNode.node.id === id);
        if (id == null || index === -1) {
            return;
        }
        const current = visibleNodes[index];
        const moveTo = (nextIndex: number) => {
            const next = visibleNodes[Math.max(0, Math.min(visibleNodes.length - 1, nextIndex))];
            if (event.shiftKey && checkable) {
                setChecked([id, next.node.id], true);
            }
            focusNode(next.node.id);
        };

        if (draggable) {
            if (matchesKeyboardShortcut(event, "mod+x", apple)) {
                event.preventDefault();
                setCutId(id);
                return;
            }
        }

        let handled = true;
        switch (event.key) {
            case "ArrowDown":
                moveTo(index + 1);
                break;
            case "ArrowUp":
                moveTo(index - 1);
                break;
            case "Home":
                moveTo(0);
                break;
            case "End":
                moveTo(visibleNodes.length - 1);
                break;
            case "ArrowRight":
                if (current.hasChildren && !current.expanded) {
                    setExpanded(id, true);
                } else if (current.expanded) {
                    moveTo(index + 1);
                }
                break;
            case "ArrowLeft":
                if (current.expanded && (filter == null || matching.has(id))) {
                    setExpanded(id, false);
                } else if (current.parentId != null) {
                    focusNode(current.parentId);
                }
                break;
            case "Enter":
                onSelect?.(id);
                onOpen?.(id);
                break;
            case " ":
                if (checkable) {
                    setChecked([id], !checked.has(id));
                } else {
                    onSelect?.(id);
                }
                break;
            case "Escape":
                hideFullLabel();
                if (cutId != null) {
                    setCutId(undefined);
                } else if (fullLabelId == null) {
                    handled = false;
                }
                if (handled) {
                    // Escape only ends the cut or hides the full name; it must not also close a dialog the tree sits in
                    event.stopPropagation();
                }
                break;
            case "*": {
                const siblingIds = visibleNodes
                    .filter((visibleNode) => visibleNode.parentId === current.parentId && visibleNode.hasChildren && !visibleNode.expanded)
                    .map((visibleNode) => visibleNode.node.id);
                onExpandedChange([...expandedIds, ...siblingIds]);
                break;
            }
            default:
                handled = false;
                if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
                    const character = event.key.toLowerCase();
                    const ordered = [...visibleNodes.slice(index + 1), ...visibleNodes.slice(0, index)];
                    const match = ordered.find((visibleNode) => visibleNode.node.label.toLowerCase().startsWith(character));
                    if (match != null) {
                        focusNode(match.node.id);
                        handled = true;
                    }
                }
        }
        if (handled) {
            event.preventDefault();
        }
    };

    const renderNodes = (levelNodes: TreeNode[], level: number): ReactNode =>
        levelNodes.map((node) => {
            const visibleNode = renderedById.get(node.id);
            if (visibleNode == null) {
                return null;
            }
            const { hasChildren, expanded: isExpanded, closing: isClosing } = visibleNode;
            const isSelected = node.id === selectedId;
            const isChecked = checked.has(node.id);
            const isContext = filter != null && !matching.has(node.id);
            const drop = dropTarget?.targetId === node.id ? dropTarget.position : undefined;
            const childNodes = isExpanded || isClosing ? node.children : undefined;
            const isOpening = isExpanded && opening.has(node.id);
            const partId = (part: string) => `${baseId}-${encodeURIComponent(node.id)}-${part}`;
            const showsStatusDot = showStatus && renderStatus == null && node.status != null;
            const describedBy = [showsStatusDot ? partId("status") : undefined, node.count != null ? partId("count") : undefined]
                .filter((id) => id != null)
                .join(" ");

            const rowProps = resolveSlotProps<TreeViewOwnerState, "div", "div">({
                ownProps: {
                    className: styles.row,
                    style: { "--dextinity-tree-view-node-level": level - 1 },
                    draggable: draggable || undefined,
                    onClick: () => {
                        focusNode(node.id);
                        onSelect?.(node.id);
                    },
                    onDoubleClick: onOpen ? () => onOpen(node.id) : undefined,
                    onPointerEnter: (event: PointerEvent<HTMLDivElement>) => {
                        if (event.pointerType === "mouse") {
                            showFullLabel(node.id, readTooltipDelay(event.currentTarget));
                        }
                    },
                    onPointerLeave: () => hideFullLabel(node.id),
                    onDragStart: draggable
                        ? (event: DragEvent<HTMLDivElement>) => {
                              event.dataTransfer.effectAllowed = "move";
                              event.dataTransfer.setData("text/plain", node.id);
                              setDraggedId(node.id);
                          }
                        : undefined,
                    onDragOver: draggable
                        ? (event: DragEvent<HTMLDivElement>) => {
                              if (draggedId == null) {
                                  return;
                              }
                              const position = getDropPosition(event, true);
                              const move = { id: draggedId, targetId: node.id, position };
                              if (!isDropAllowed(move)) {
                                  setDropTarget(undefined);
                                  return;
                              }
                              event.preventDefault();
                              event.dataTransfer.dropEffect = "move";
                              if (dropTarget?.targetId !== node.id || dropTarget.position !== position) {
                                  setDropTarget({ targetId: node.id, position });
                              }
                          }
                        : undefined,
                    onDragLeave: draggable
                        ? (event: DragEvent<HTMLDivElement>) => {
                              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                                  setDropTarget((previous) => (previous?.targetId === node.id ? undefined : previous));
                              }
                          }
                        : undefined,
                    onDrop: draggable
                        ? (event: DragEvent<HTMLDivElement>) => {
                              event.preventDefault();
                              if (draggedId != null && dropTarget != null) {
                                  onMove?.({ id: draggedId, ...dropTarget });
                              }
                              setDraggedId(undefined);
                              setDropTarget(undefined);
                          }
                        : undefined,
                    onDragEnd: draggable
                        ? () => {
                              setDraggedId(undefined);
                              setDropTarget(undefined);
                          }
                        : undefined,
                },
                slotProps: slotProps?.row,
                ownerState,
            });

            const label = (
                <span
                    ref={(element) => {
                        if (element != null) {
                            labelRefs.current.set(node.id, element);
                        } else {
                            labelRefs.current.delete(node.id);
                        }
                    }}
                    id={partId("label")}
                    className={styles.label}
                >
                    {node.label}
                </span>
            );

            return (
                <li
                    key={node.id}
                    ref={(element) => {
                        if (element != null) {
                            itemRefs.current.set(node.id, element);
                        } else {
                            itemRefs.current.delete(node.id);
                        }
                    }}
                    role="treeitem"
                    className={styles.item}
                    style={{ "--dextinity-tree-view-node-level": level - 1 }}
                    data-id={node.id}
                    data-drop={drop === "before" || drop === "after" ? drop : undefined}
                    aria-labelledby={node.hiddenInMenu ? `${partId("label")} ${partId("hidden")}` : partId("label")}
                    aria-describedby={describedBy !== "" ? describedBy : undefined}
                    aria-level={level}
                    aria-expanded={hasChildren ? isExpanded : undefined}
                    aria-selected={isSelected}
                    aria-checked={checkable ? isChecked : undefined}
                    tabIndex={node.id === tabStopId ? 0 : -1}
                    onFocus={(event) => {
                        if (event.target === event.currentTarget) {
                            setFocusedId(node.id);
                            if (event.currentTarget.matches(":focus-visible")) {
                                showFullLabel(node.id);
                            }
                        }
                    }}
                    onBlur={(event) => {
                        if (event.target === event.currentTarget) {
                            hideFullLabel(node.id);
                        }
                    }}
                >
                    <div
                        {...rowProps}
                        data-selected={isSelected ? "" : undefined}
                        data-checked={isChecked ? "" : undefined}
                        data-context={isContext ? "" : undefined}
                        data-dragging={draggedId === node.id ? "" : undefined}
                        data-cut={cutId === node.id ? "" : undefined}
                        data-drop={drop}
                    >
                        {draggable && (
                            <span className={styles.dragHandle} aria-hidden>
                                <Icon name="grip" />
                            </span>
                        )}
                        <span
                            className={styles.toggle}
                            data-hidden={hasChildren ? undefined : ""}
                            aria-hidden
                            onDoubleClick={stopPropagation}
                            onClick={(event) => {
                                event.stopPropagation();
                                focusNode(node.id);
                                if (hasChildren) {
                                    setExpanded(node.id, !isExpanded);
                                }
                            }}
                        >
                            <Icon name="chevron-right" />
                        </span>
                        {checkable && (
                            <span
                                className={styles.checkbox}
                                aria-hidden
                                onClick={stopPropagation}
                                onDoubleClick={stopPropagation}
                                onMouseDown={(event) => event.preventDefault()}
                            >
                                <Checkbox
                                    checked={isChecked}
                                    onChange={(nextChecked) => {
                                        setChecked([node.id], nextChecked);
                                        focusNode(node.id);
                                    }}
                                    slotProps={{ control: { tabIndex: -1 } }}
                                />
                            </span>
                        )}
                        <span className={styles.icon} aria-hidden>
                            {node.icon ?? (
                                <Icon name={typeIcons[node.type ?? (node.children != null && node.children.length > 0 ? "folder" : "page")]} />
                            )}
                        </span>
                        {fullLabelId === node.id ? (
                            <Tooltip
                                content={node.label}
                                placement="right"
                                open
                                onOpenChange={(open) => !open && hideFullLabel(node.id)}
                                slotProps={{ positioner: { anchor: () => labelRefs.current.get(node.id)?.parentElement ?? null } }}
                            >
                                {label}
                            </Tooltip>
                        ) : (
                            label
                        )}
                        {node.hiddenInMenu && (
                            <span id={partId("hidden")} className={styles.hiddenInMenu} role="img" aria-label={labels.hiddenInMenu}>
                                <Icon name="eye-off" />
                            </span>
                        )}
                        {node.count != null && (
                            <span className={styles.count}>
                                <span aria-hidden>{node.count}</span>
                                <span id={partId("count")} hidden>
                                    {labels.count(node.count)}
                                </span>
                            </span>
                        )}
                        <span className={styles.path} aria-hidden>
                            {node.path}
                        </span>
                        {renderStatus != null && (
                            <span
                                className={styles.statusContent}
                                data-actions-for={node.id}
                                onClick={stopPropagation}
                                onDoubleClick={stopPropagation}
                                onKeyDown={stopPropagation}
                            >
                                {renderStatus(node)}
                            </span>
                        )}
                        {renderActions != null && (
                            <span
                                className={styles.actions}
                                data-actions-for={node.id}
                                onClick={stopPropagation}
                                onDoubleClick={stopPropagation}
                                onKeyDown={stopPropagation}
                            >
                                {renderActions(node)}
                            </span>
                        )}
                        {showsStatusDot && node.status != null && (
                            <StatusIndicator id={partId("status")} className={styles.status} status={node.status} dotOnly />
                        )}
                    </div>
                    {childNodes != null && (
                        <div
                            className={styles.groupFrame}
                            data-opening={isOpening ? "" : undefined}
                            data-closing={isClosing ? "" : undefined}
                            aria-hidden={isClosing || undefined}
                            inert={isClosing}
                            onAnimationEnd={(event) => {
                                if (event.target === event.currentTarget) {
                                    endExpansionAnimation(node.id);
                                }
                            }}
                        >
                            <ul role="group" className={styles.group}>
                                {renderNodes(childNodes, level + 1)}
                            </ul>
                        </div>
                    )}
                </li>
            );
        });

    return (
        <ul
            {...restProps}
            ref={setRootRef}
            role="tree"
            aria-label={ariaLabel}
            data-checkable={ownerState.checkable ? "" : undefined}
            data-draggable={ownerState.draggable ? "" : undefined}
            data-filtered={ownerState.filtered ? "" : undefined}
            data-guide-lines={ownerState.guideLines ? "" : undefined}
            className={clsx(styles.root, className)}
            onKeyDown={handleKeyDown}
        >
            {renderNodes(nodes, 1)}
        </ul>
    );
});
