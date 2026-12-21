import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";

import { AssetThumbnail } from "../../../components/assetThumbnail/AssetThumbnail";
import { Block } from "../../../components/blockList/Block";
import { BlockList } from "../../../components/blockList/BlockList";
import { Icon } from "../../../components/icon/Icon";
import { IconButton } from "../../../components/iconButton/IconButton";
import { formatKeyboardShortcut } from "../../../components/keyboardShortcut/formatKeyboardShortcut";
import { useKeyboardShortcutPlatform } from "../../../components/keyboardShortcut/keyboardShortcutPlatform";
import { ToastViewport } from "../../../components/toast/ToastViewport";
import { useToasts } from "../../../components/toast/useToasts";
import { type TreeNode, TreeView, type TreeViewMove } from "../../../components/treeView/TreeView";
import { useUndoToast } from "../../../components/undoToast/useUndoToast";
import { storyModKey } from "../../../storybook/keyboardPlatformDecorator";
import { MovePagesDialog } from "../../../storybook/patterns/MovePagesDialog";
import {
    PatternExample,
    PatternKeyboardShortcuts,
    PatternLegend,
    PatternPage,
    PatternRules,
    PatternSection,
    PatternSpec,
    PatternSpecs,
} from "../../../storybook/patterns/PatternPage";
import { themeDecorator } from "../../../storybook/themeDecorator";
import styles from "./DragAndDrop.stories.module.scss";

const initialPages: TreeNode[] = [
    { id: "home", label: "Home", status: "published", path: "/" },
    {
        id: "careers",
        label: "Careers",
        type: "folder",
        status: "published",
        path: "/careers",
        children: [
            { id: "jobs", label: "Open positions", status: "published", path: "/careers/jobs" },
            { id: "benefits", label: "Benefits", status: "unpublished", path: "/careers/benefits" },
        ],
    },
    { id: "imprint", label: "Imprint", status: "published", path: "/imprint" },
];

function removeNode(nodes: TreeNode[], id: string): { nodes: TreeNode[]; removed?: TreeNode } {
    let removed: TreeNode | undefined;
    const remaining = nodes
        .filter((node) => {
            if (node.id === id) {
                removed = node;
                return false;
            }
            return true;
        })
        .map((node) => {
            if (removed != null || node.children == null) {
                return node;
            }
            const child = removeNode(node.children, id);
            removed = child.removed;
            return { ...node, children: child.nodes };
        });
    return { nodes: remaining, removed };
}

function insertNode(nodes: TreeNode[], moved: TreeNode, { targetId, position }: TreeViewMove): TreeNode[] {
    return nodes.flatMap((node) => {
        if (node.id === targetId) {
            if (position === "inside") {
                return [{ ...node, children: [...(node.children ?? []), moved] }];
            }
            return position === "before" ? [moved, node] : [node, moved];
        }
        return node.children != null ? [{ ...node, children: insertNode(node.children, moved, { targetId, position, id: moved.id }) }] : [node];
    });
}

function applyMove(nodes: TreeNode[], move: TreeViewMove) {
    const { nodes: remaining, removed } = removeNode(nodes, move.id);
    return removed != null ? insertNode(remaining, removed, move) : nodes;
}

function findLabel(nodes: TreeNode[], id: string): string | undefined {
    for (const node of nodes) {
        if (node.id === id) {
            return node.label;
        }
        const label = node.children != null ? findLabel(node.children, id) : undefined;
        if (label != null) {
            return label;
        }
    }
    return undefined;
}

const initialBlocks = [
    { id: "hero", title: "Hero", icon: <Icon name="image" /> },
    { id: "text", title: "Text", icon: <Icon name="heading" /> },
    { id: "jobs", title: "Job list", icon: <Icon name="list" /> },
];

function moveItem<Item>(items: Item[], fromIndex: number, toIndex: number) {
    const next = [...items];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    return next;
}

function DragAndDropExample() {
    const [pages, setPages] = useState(initialPages);
    const [expandedIds, setExpandedIds] = useState(["careers"]);
    const [selectedId, setSelectedId] = useState<string>();
    const [blocks, setBlocks] = useState(initialBlocks);
    const [moveDialog, setMoveDialog] = useState<{ key: number; open: boolean; id?: string }>({ key: 0, open: false });
    const { toasts, add, dismiss } = useToasts();
    const { perform } = useUndoToast({ addToast: add });

    const movePage = (move: TreeViewMove) => {
        const previous = pages;
        const target = findLabel(pages, move.targetId);
        perform({
            run: () => setPages(applyMove(pages, move)),
            undo: () => setPages(previous),
            message: `“${findLabel(pages, move.id)}” moved ${move.position === "inside" ? "into" : move.position} “${target}”`,
            icon: <Icon name="move" />,
        });
    };

    return (
        <PatternExample>
            <div className={styles.example}>
                <div className={styles.column}>
                    <h3 className={styles.columnTitle}>Page tree</h3>
                    <TreeView
                        aria-label="Pages"
                        nodes={pages}
                        expandedIds={expandedIds}
                        onExpandedChange={setExpandedIds}
                        selectedId={selectedId}
                        onSelect={setSelectedId}
                        draggable
                        onMove={movePage}
                        renderActions={(node) => (
                            <IconButton
                                aria-label={`Move “${node.label}”…`}
                                variant="text"
                                color="secondary"
                                size="small"
                                onClick={() => setMoveDialog((dialog) => ({ key: dialog.key + 1, open: true, id: node.id }))}
                            >
                                <Icon name="page-move" />
                            </IconButton>
                        )}
                    />
                    <MovePagesDialog
                        key={moveDialog.key}
                        open={moveDialog.open}
                        onOpenChange={(open) => setMoveDialog((dialog) => ({ ...dialog, open }))}
                        nodes={pages}
                        movingIds={moveDialog.id != null ? [moveDialog.id] : []}
                        onMove={(targetId) => {
                            if (moveDialog.id != null) {
                                movePage({ id: moveDialog.id, targetId, position: "inside" });
                            }
                        }}
                    />
                </div>
                <div className={styles.column}>
                    <h3 className={styles.columnTitle}>Blocks</h3>
                    <BlockList
                        aria-label="Blocks"
                        onReorder={(fromIndex, toIndex) => {
                            const previous = blocks;
                            perform({
                                run: () => setBlocks(moveItem(blocks, fromIndex, toIndex)),
                                undo: () => setBlocks(previous),
                                message: `“${blocks[fromIndex].title}” moved`,
                                icon: <Icon name="move" />,
                            });
                        }}
                    >
                        {blocks.map((block) => (
                            <Block key={block.id} title={block.title} icon={block.icon} visible />
                        ))}
                    </BlockList>
                </div>
            </div>
            <ToastViewport toasts={toasts} onDismiss={dismiss} />
        </PatternExample>
    );
}

function DragAndDropPage() {
    const apple = useKeyboardShortcutPlatform() === "apple";
    return (
        <PatternPage>
            <PatternSection
                title="Example"
                description="Live: drag pages in the tree and blocks by their grip – or move them with the keyboard. Each move offers Undo."
            >
                <DragAndDropExample />
            </PatternSection>
            <PatternSection title="Where">
                <PatternLegend
                    items={[
                        {
                            title: "Page tree",
                            description:
                                "Move pages; a line shows where they land, a folder target stands out. Dragging a checked page moves all checked pages.",
                        },
                        {
                            title: "Finder",
                            description: `Files and folders onto folders, also in the sidebar and path bar. Several with ${formatKeyboardShortcut("mod+a", apple)[0]}/⇧.`,
                        },
                        { title: "Blocks", description: "Order by the grip." },
                        { title: "Upload", description: "Files from the computer onto the list." },
                    ]}
                />
            </PatternSection>
            <PatternSection title="States">
                <PatternSpecs>
                    <PatternSpec label="Dragged" caption="Original faded">
                        <AssetThumbnail type="folder" className={`${styles.thumbnail} ${styles.dragged}`} />
                    </PatternSpec>
                    <PatternSpec label="Target" caption="Accent frame">
                        <AssetThumbnail type="folder" className={`${styles.thumbnail} ${styles.target}`} />
                    </PatternSpec>
                    <PatternSpec label="Several" caption="Counter at the pointer">
                        <span className={styles.counter}>3 items</span>
                    </PatternSpec>
                </PatternSpecs>
            </PatternSection>
            <PatternSection
                title="Move… with a tree picker"
                description="The way without dragging for trees and folders: “Move…” in the item's menu or the bulk action bar opens a dialog that picks the new parent in a tree. The tree leaves out the moving items and the items below them, opens where they are now, and has a filter. A line below the tree says where they will land; “Move” stays disabled until a parent is picked."
            />
            <PatternKeyboardShortcuts
                title="Keyboard alternative"
                description="Everything that can be dragged also works through the “Move to …” menu and the keyboard."
                keyboardShortcuts={[
                    { keyboardShortcut: ["mod+x", "mod+v"], description: "Cut and paste (page tree)" },
                    { keys: ["Move…"], description: "Pick the new parent in a tree (page tree, finder)" },
                    { keyboardShortcut: ["ArrowUp", "ArrowDown"], description: "Move a block (on its grip)" },
                    { keys: ["Right-click"], description: "Move to … (finder)" },
                ]}
            />
            <PatternRules
                dos={[
                    "Invalid targets don't react.",
                    "After dropping, a toast with Undo.",
                    "Dragging a checked item moves all checked items.",
                    "“Move…” with a tree picker next to dragging.",
                ]}
                donts={["Dragging as the only way.", "Letting a folder be dropped into itself."]}
            />
        </PatternPage>
    );
}

const meta = {
    title: "Patterns/Drag & drop",
    decorators: [themeDecorator],
    parameters: {
        docs: {
            description: {
                component:
                    "Moving in the tree, in the finder, and between blocks. `TreeView` (`draggable`) and `BlockList` handle dragging and its keyboard alternative; `useUndoToast` reports each move with Undo.",
            },
        },
    },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * **Rules**
 *
 * - Do: let invalid targets not react; show a toast with Undo after dropping; move all checked items when a checked item is dragged;
 *   offer “Move…” with a tree picker next to dragging.
 * - Don't: make dragging the only way; let a folder be dropped into itself.
 */
export const Default: Story = {
    render: () => <DragAndDropPage />,
};

/**
 * The keyboard alternative in the page tree: cut a page, then paste it after the focused one; the toast offers Undo.
 */
export const MoveInTreeWithKeyboard: Story = {
    render: () => <DragAndDropPage />,
    play: async ({ canvas }) => {
        const tree = canvas.getByRole("tree", { name: "Pages" });
        await userEvent.click(within(tree).getByText("Imprint"));
        await userEvent.keyboard(`{${storyModKey()}>}x{/${storyModKey()}}`);
        await userEvent.keyboard("{Home}");
        await userEvent.keyboard(`{Shift>}{${storyModKey()}>}v{/${storyModKey()}}{/Shift}`);
        await waitFor(() => expect(canvas.getByText("“Imprint” moved after “Home”")).toBeVisible());
        const items = within(tree).getAllByRole("treeitem");
        await expect(items[1]).toHaveTextContent("Imprint");

        await userEvent.click(canvas.getByRole("button", { name: "Undo" }));
        await waitFor(() => expect(within(tree).getAllByRole("treeitem")[1]).toHaveTextContent("Careers"));
    },
};

/**
 * Blocks move with the arrow keys on their grip.
 */
export const MoveBlockWithKeyboard: Story = {
    render: () => <DragAndDropPage />,
    play: async ({ canvas }) => {
        const blocks = canvas.getByRole("list", { name: "Blocks" });
        const grips = within(blocks).getAllByRole("button", { name: /Move/ });
        grips[0].focus();
        await userEvent.keyboard("{ArrowDown}");
        await waitFor(() => expect(canvas.getByText("“Hero” moved")).toBeVisible());
        await expect(within(blocks).getAllByRole("listitem")[1]).toHaveTextContent("Hero");
    },
};

/**
 * “Move…” picks the new parent in a tree that leaves out the moving page; the page becomes its last child, and the toast offers Undo.
 */
export const MoveWithTreePicker: Story = {
    render: () => <DragAndDropPage />,
    play: async ({ canvas }) => {
        const tree = canvas.getByRole("tree", { name: "Pages" });
        await userEvent.click(within(tree).getByText("Imprint"));
        await userEvent.click(canvas.getByRole("button", { name: "Move “Imprint”…" }));
        const dialog = await screen.findByRole("dialog", { name: "Move “Imprint”" });
        const picker = within(dialog).getByRole("tree", { name: "New parent page" });
        await expect(within(picker).queryByText("Imprint")).toBeNull();
        await expect(within(dialog).getByRole("button", { name: "Move" })).toBeDisabled();
        await userEvent.click(within(picker).getByText("Careers"));
        await expect(within(dialog).getByText("“Imprint” becomes the last subpage of “Careers”.")).toBeVisible();
        await userEvent.click(within(dialog).getByRole("button", { name: "Move" }));
        await waitFor(() => expect(canvas.getByText("“Imprint” moved into “Careers”")).toBeVisible());
        const careers = within(tree).getByRole("treeitem", { name: "Careers" });
        await expect(within(careers).getByRole("treeitem", { name: "Imprint" })).toBeVisible();
    },
};
