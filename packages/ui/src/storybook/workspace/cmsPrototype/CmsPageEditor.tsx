import { type CSSProperties, type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from "react";

import { Banner } from "../../../components/banner/Banner";
import { Breadcrumbs } from "../../../components/breadcrumbs/Breadcrumbs";
import { ConfirmDialog } from "../../../components/confirmDialog/ConfirmDialog";
import type { DevicePreviewDevice } from "../../../components/devicePreview/DevicePreview";
import { Drawer } from "../../../components/drawer/Drawer";
import { EditLayout, type EditLayoutProps } from "../../../components/editLayout/EditLayout";
import { Field } from "../../../components/field/Field";
import { Icon } from "../../../components/icon/Icon";
import { IconButton } from "../../../components/iconButton/IconButton";
import { Input } from "../../../components/input/Input";
import { matchesKeyboardShortcut, useKeyboardShortcut } from "../../../components/keyboardShortcut/useKeyboardShortcut";
import { Menu } from "../../../components/menu/Menu";
import { MenuCheckboxItem } from "../../../components/menu/MenuCheckboxItem";
import { MenuItem } from "../../../components/menu/MenuItem";
import { MenuSeparator } from "../../../components/menu/MenuSeparator";
import { PageHeader } from "../../../components/pageHeader/PageHeader";
import { Panel } from "../../../components/panel/Panel";
import { SaveState, type SaveStateValue } from "../../../components/saveState/SaveState";
import { SegmentedControl } from "../../../components/segmentedControl/SegmentedControl";
import { Select } from "../../../components/select/Select";
import { StatusIndicator } from "../../../components/statusIndicator/StatusIndicator";
import { Tabs } from "../../../components/tabs/Tabs";
import { Textarea } from "../../../components/textarea/Textarea";
import { ToastViewport } from "../../../components/toast/ToastViewport";
import { useToasts } from "../../../components/toast/useToasts";
import { Tooltip } from "../../../components/tooltip/Tooltip";
import { useUndoToast } from "../../../components/undoToast/useUndoToast";
import { PageTypeShell } from "../../pageTypes/PageTypeShell";
import { usePrototypeNavigation } from "../../pageTypes/prototypeNavigation";
import { BlockFinder, type BlockFinderFilter, isFinding } from "./BlockFinder";
import { BlockGallery } from "./BlockGallery";
import { BlockNavigator, BlockNavigatorTools } from "./BlockNavigator";
import type { SitePage } from "./cmsData";
import styles from "./cmsPrototype.module.scss";
import { useCmsSite } from "./CmsSiteContext";
import { BlockEditorContext, BlockListEditor, type PageBlockActions, PageBlockFields } from "./PageBlockFields";
import { PageBlockPreview, type SpaceChangeSource } from "./PageBlockPreview";
import {
    blockLabel,
    type BlockListDefinition,
    blockTitle,
    changedBlockIds,
    copyBlocks,
    countHidden,
    countInvalid,
    createBlock,
    duplicateBlock,
    findFirstInvalid,
    findLocation,
    findPath,
    flattenBlocks,
    initialPageBlocks,
    insertIntoList,
    type ListAddress,
    listDefinition,
    mapBlocks,
    moveInList,
    outline,
    type OutlineEntry,
    type PageBlock,
    type PageBlockType,
    pageListAddress,
    pageListDefinition,
    type PreviewDevice,
    removeFromList,
    restoreRemoved,
    spaceSummary,
    updateBlock,
    updateList,
} from "./pageBlocks";
import {
    getInitialPageSettingsForm,
    getPageSettingsErrors,
    hasPageSettingsErrors,
    PageSettingsConsequences,
    type PageSettingsErrors,
    PageSettingsFields,
    type PageSettingsForm,
} from "./PageSettingsFields";
import {
    changePageSettings,
    findInTree,
    findRedirectedPaths,
    findTrail,
    localParentPath,
    type PathChange,
    redirectsAfterPathChanges,
    templateFor,
} from "./pageTreeState";
import { SampleSite } from "./SampleSite";
import { useBlockHistory } from "./useBlockHistory";
import { type BlockSnippet, useEditorPreferences } from "./useEditorPreferences";

type Pane = NonNullable<EditLayoutProps["pane"]>;

export type EditorVersion = "v1" | "v2";

interface SeoForm {
    metaTitle: string;
    metaDescription: string;
}

interface PickerTarget {
    address: ListAddress;
    index: number;
    list: BlockListDefinition;
}

/** The editor panel's width in px; the preview keeps at least `previewMin` beside it. */
const panelWidth = { min: 320, initial: 404, max: 760, step: 24, previewMin: 360 };

function isEqual(first: unknown, second: unknown) {
    return JSON.stringify(first) === JSON.stringify(second);
}

function listBlocks(blocks: PageBlock[], { parentId, listKey }: ListAddress) {
    if (parentId == null) {
        return blocks;
    }
    return findPath(blocks, parentId)?.at(-1)?.lists[listKey] ?? [];
}

function insertionHint(blocks: PageBlock[], index: number, listLabel: string) {
    if (blocks.length === 0) {
        return `Will be the first in “${listLabel}”.`;
    }
    if (index === 0) {
        return `Will be inserted at the top of “${listLabel}”.`;
    }
    if (index >= blocks.length) {
        return `Will be inserted at the end of “${listLabel}”.`;
    }
    return `Will be inserted after “${blockTitle(blocks[index - 1])}”.`;
}

function trackElement(elements: Map<string, HTMLElement>) {
    return (id: string) => (element: HTMLElement | null) => {
        if (element != null) {
            elements.set(id, element);
        } else {
            elements.delete(id);
        }
    };
}

function blocksNoun(count: number, title: string) {
    return count === 1 ? `“${title}”` : `${count} blocks`;
}

function isEditableTarget(target: EventTarget | null) {
    return target instanceof HTMLElement && (target.isContentEditable || target.closest("input, textarea, select, [role='textbox']") != null);
}

function siblingIds(blocks: PageBlock[], address: ListAddress, index: number) {
    const siblings = listBlocks(blocks, address);
    return { previousId: siblings[index - 1]?.id, nextId: siblings[index + 1]?.id };
}

function toPreviewDevice(device: DevicePreviewDevice): PreviewDevice {
    return device === "responsive" ? "desktop" : device;
}

/**
 * The handle between the preview and the editor: drag it, or focus it and use the arrow keys, to give the editor more or less room.
 * A double click restores the default width.
 */
function PanelResizeHandle({ width, maxWidth, onWidthChange }: { width: number; maxWidth: () => number; onWidthChange: (width: number) => void }) {
    const drag = useRef<{ startX: number; startWidth: number; max: number } | null>(null);
    const clamp = (next: number, max = maxWidth()) => Math.round(Math.min(max, Math.max(panelWidth.min, next)));

    function onPointerDown(event: PointerEvent<HTMLDivElement>) {
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { startX: event.clientX, startWidth: width, max: maxWidth() };
    }

    function onPointerMove(event: PointerEvent<HTMLDivElement>) {
        if (drag.current != null) {
            const { startX, startWidth, max } = drag.current;
            onWidthChange(clamp(startWidth - (event.clientX - startX), max));
        }
    }

    function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
        const changes: Record<string, number> = {
            ArrowLeft: width + panelWidth.step,
            ArrowRight: width - panelWidth.step,
            Home: panelWidth.max,
            End: panelWidth.min,
        };
        if (event.key in changes) {
            event.preventDefault();
            onWidthChange(clamp(changes[event.key]));
        }
    }

    return (
        <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Width of the editor"
            aria-valuemin={panelWidth.min}
            aria-valuemax={panelWidth.max}
            aria-valuenow={width}
            tabIndex={0}
            title="Drag to resize, double-click to reset"
            className={styles.resizeHandle}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={() => (drag.current = null)}
            onDoubleClick={() => onWidthChange(panelWidth.initial)}
            onKeyDown={onKeyDown}
        />
    );
}

function SeoFields({ page, form, onChange }: { page: SitePage; form: SeoForm; onChange: (form: SeoForm) => void }) {
    return (
        <div className={styles.tabFields}>
            <Field label="Meta title" description="Shown as the title in search results.">
                <Input name="metaTitle" value={form.metaTitle} onChange={(event) => onChange({ ...form, metaTitle: event.target.value })} />
            </Field>
            <Field label="Meta description">
                <Textarea
                    name="metaDescription"
                    rows={3}
                    value={form.metaDescription}
                    onChange={(event) => onChange({ ...form, metaDescription: event.target.value })}
                    showCount
                    maxLength={160}
                />
            </Field>
            <div className={styles.searchResult} aria-label="Search result preview">
                <span className={styles.searchResultUrl}>example.com{page.path}</span>
                <span className={styles.searchResultTitle}>{form.metaTitle}</span>
                <span>{form.metaDescription}</span>
            </div>
        </div>
    );
}

const templates = ["Home", "Overview", "Content page", "News list", "Form"];

function SettingsFields({
    page,
    parentPath,
    form,
    onChange,
    errors,
    pathChanges,
    pages,
    isInPageTree,
}: {
    page: SitePage;
    parentPath: string;
    form: PageSettingsForm;
    onChange: (form: PageSettingsForm) => void;
    errors: PageSettingsErrors;
    pathChanges: PathChange[];
    /** The pages after saving. */
    pages: SitePage[];
    isInPageTree: boolean;
}) {
    if (!isInPageTree) {
        return (
            <div className={styles.tabFields}>
                <Banner color="info">This scenario’s page tree doesn’t have this page, so its settings can’t be changed here.</Banner>
            </div>
        );
    }
    return (
        <div className={styles.tabFields}>
            <PageSettingsFields form={form} onChange={onChange} parentPath={parentPath} errors={errors} isHomePage={page.path === "/"} />
            {form.documentType === "page" && (
                <Field label="Template">
                    <Select
                        name="template"
                        value={templateFor("page", form.template)}
                        onChange={(template) => onChange({ ...form, template: template ?? undefined })}
                        options={templates.map((value) => ({ value, label: value }))}
                    />
                </Field>
            )}
            <PageSettingsConsequences page={page} form={form} pathChanges={pathChanges} pages={pages} />
        </div>
    );
}

/**
 * The page editor. `v2` replaces the search, filters, and history above the blocks with one bar: where the editor is, a finder for any block, and a menu.
 */
export function CmsPageEditor({ page, trail, version = "v1" }: { page: SitePage; trail: SitePage[]; version?: EditorVersion }) {
    const isV2 = version === "v2";
    const prototype = usePrototypeNavigation();
    const [pane, setPane] = useState<Pane>("editor");
    const [tab, setTab] = useState("blocks");
    const history = useBlockHistory(() => initialPageBlocks(page.label));
    const { blocks, setBlocks } = history;
    const [savedBlocks, setSavedBlocks] = useState(blocks);
    const [preferences, updatePreferences] = useEditorPreferences();
    const [findQuery, setFindQuery] = useState("");
    const [findFilter, setFindFilter] = useState<BlockFinderFilter | null>(null);
    const [dragType, setDragType] = useState<PageBlockType | null>(null);
    const [isSettingsMenuOpen, setIsSettingsMenuOpen] = useState(false);
    const [isOptionsMenuOpen, setIsOptionsMenuOpen] = useState(false);
    const [isFinderOpen, setIsFinderOpen] = useState(false);
    const [openId, setOpenId] = useState<string | null>(null);
    const [direction, setDirection] = useState<"forward" | "back" | null>(null);
    const [hoveredId, setHoveredId] = useState<string | null>(null);
    const [device, setDevice] = useState<DevicePreviewDevice>("responsive");
    const [isLiveView, setIsLiveView] = useState(false);
    const [isBlocksSubmitted, setIsBlocksSubmitted] = useState(false);
    const [pickerTarget, setPickerTarget] = useState<PickerTarget | null>(null);
    const [editorWidth, setEditorWidth] = useState(panelWidth.initial);
    const [leave, setLeave] = useState<(() => void) | null>(null);
    const [seoForm, setSeoForm] = useState<SeoForm>(() => ({
        metaTitle: `${page.label} · Example Inc.`,
        metaDescription: "Software that lasts: content management, commerce, and analytics from Vienna.",
    }));
    const [savedSeoForm, setSavedSeoForm] = useState(seoForm);
    const [isSaving, setIsSaving] = useState(false);
    const { toasts, add: addToast, dismiss } = useToasts();
    const undoToast = useUndoToast({ addToast });
    const layoutRef = useRef<HTMLDivElement>(null);
    const rowElements = useRef(new Map<string, HTMLElement>());
    const previewElements = useRef(new Map<string, HTMLElement>());
    const leftBlockId = useRef<string | null>(null);
    const { pages, setPages, redirects, setRedirects, blockClipboard, setBlockClipboard } = useCmsSite();
    const clipboard = blockClipboard?.blocks ?? [];
    const pastedFrom = blockClipboard != null && blockClipboard.sourcePageLabel !== page.label ? ` from “${blockClipboard.sourcePageLabel}”` : "";
    const [settingsForm, setSettingsForm] = useState(() => getInitialPageSettingsForm(page));
    const [savedSettingsForm, setSavedSettingsForm] = useState(settingsForm);
    const [isSettingsSubmitted, setIsSettingsSubmitted] = useState(false);
    const isHomePage = page.path === "/";
    const isPublished = (page.status ?? "published") === "published";
    const settings = { ...settingsForm, name: settingsForm.name.trim(), linkTarget: settingsForm.linkTarget.trim() };
    // A page of the sample data that the scenario leaves out opens, but isn't in the page tree to save its settings into
    const isInPageTree = findInTree(pages, page.id) != null;
    const settingsChange = changePageSettings(pages, page.id, settings);
    const isPathTaken = settingsChange.takenPaths.length > 0;
    const redirectedPaths = findRedirectedPaths(redirects, settingsChange.newPaths);
    const settingsErrors = getPageSettingsErrors(settingsForm, { isSubmitted: isSettingsSubmitted, isPathTaken, redirectedPaths, isHomePage });
    const hasSettingsChanges = !isEqual(settingsForm, savedSettingsForm);
    const isDirty = hasSettingsChanges || !isEqual(blocks, savedBlocks) || !isEqual(seoForm, savedSeoForm);
    const saveState: SaveStateValue = isSaving ? "saving" : isDirty ? "dirty" : "saved";
    const openPath = openId != null ? (findPath(blocks, openId) ?? []) : [];
    const openBlock = openPath.at(-1);
    const openLocation = openBlock != null ? findLocation(blocks, openBlock.id) : null;
    const hiddenCount = countHidden(blocks);
    const previewDevice = toPreviewDevice(device);
    const changedIds = preferences.showChanges ? changedBlockIds(blocks, savedBlocks) : new Set<string>();
    const outlineEntries: OutlineEntry[] = outline(blocks);
    const isFindingBlocks = isFinding({ query: findQuery, filter: findFilter });

    useEffect(() => {
        if (openId != null && findPath(blocks, openId) == null) {
            setOpenId(null);
        }
    }, [blocks, openId]);

    useEffect(() => {
        if (openId != null) {
            // "nearest" scrolls only when the block isn't in view yet
            previewElements.current.get(openId)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }
        // After going up, the list shows the block the user came from
        if (leftBlockId.current != null) {
            const row = rowElements.current.get(leftBlockId.current);
            row?.scrollIntoView({ block: "nearest" });
            row?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
            leftBlockId.current = null;
        }
    }, [openId]);

    useEffect(() => {
        prototype?.setLeaveGuard?.(isDirty ? (leavePage) => setLeave(() => leavePage) : null);
    }, [isDirty, prototype]);

    useKeyboardShortcut("mod+s", () => {
        if (isDirty) {
            save();
        }
    });

    useEffect(() => {
        function onKeyDown(event: globalThis.KeyboardEvent) {
            if (isEditableTarget(event.target)) {
                return;
            }
            const isRedo = matchesKeyboardShortcut(event, "mod+shift+z") || matchesKeyboardShortcut(event, "mod+y");
            if (isRedo || matchesKeyboardShortcut(event, "mod+z")) {
                event.preventDefault();
                if (isRedo) {
                    history.redo();
                } else {
                    history.undo();
                }
            } else if (
                openBlock != null &&
                openLocation != null &&
                event.altKey &&
                !event.shiftKey &&
                (event.key === "ArrowUp" || event.key === "ArrowDown")
            ) {
                const { previousId, nextId } = siblingIds(blocks, openLocation.address, openLocation.index);
                const targetId = event.key === "ArrowUp" ? previousId : nextId;
                if (targetId != null) {
                    event.preventDefault();
                    open(targetId);
                }
            }
        }
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    });

    function open(id: string | null) {
        const targetIndex = id == null ? -1 : openPath.findIndex((block) => block.id === id);
        const isGoingUp = id == null ? openPath.length > 0 : targetIndex >= 0 && targetIndex < openPath.length - 1;
        leftBlockId.current = isGoingUp ? openPath[targetIndex + 1].id : null;
        setDirection(id === openId ? null : isGoingUp ? "back" : "forward");
        setOpenId(id);
        setTab("blocks");
    }

    function goUp() {
        open(openPath.at(-2)?.id ?? null);
    }

    function maxEditorWidth() {
        const layoutWidth = layoutRef.current?.offsetWidth ?? Infinity;
        return Math.max(panelWidth.min, Math.min(panelWidth.max, layoutWidth - panelWidth.previewMin - 24));
    }

    function insertBlock(type: PageBlockType, { address, index }: PickerTarget) {
        const block = createBlock(type);
        setBlocks((current) => insertIntoList(current, address, index, [block]));
        updatePreferences((current) => ({ recentTypes: [type, ...current.recentTypes.filter((recent) => recent !== type)].slice(0, 6) }));
        if (preferences.shouldEditAfterAdding) {
            open(block.id);
            setPane("editor");
        }
        setPickerTarget(null);
    }

    function insertSnippet(snippet: BlockSnippet, { address, index, list }: PickerTarget) {
        const inserted = copyBlocks(snippet.blocks.filter((block) => list.allowedTypes.includes(block.type)));
        const insertedIds = inserted.map((block) => block.id);
        setPickerTarget(null);
        undoToast.perform({
            run: () => setBlocks((current) => insertIntoList(current, address, index, inserted)),
            undo: () => setBlocks((current) => removeFromList(current, address, insertedIds).blocks),
            message: `Snippet “${snippet.name}” inserted`,
            undoneMessage: "Snippet removed again",
            icon: <Icon name="save" />,
        });
    }

    function changeFields(id: string, fields: Record<string, string>) {
        setBlocks((current) => updateBlock(current, id, (block) => ({ ...block, fields })), `fields:${id}`);
    }

    function changeText(id: string, fieldKey: string, text: string) {
        const previous = findPath(blocks, id)?.at(-1)?.fields;
        if (previous == null) {
            return;
        }
        undoToast.perform({
            run: () => setBlocks((current) => updateBlock(current, id, (block) => ({ ...block, fields: { ...block.fields, [fieldKey]: text } }))),
            undo: () => setBlocks((current) => updateBlock(current, id, (block) => ({ ...block, fields: previous }))),
            message: "Text changed",
            undoneMessage: "Text restored",
            icon: <Icon name="edit" />,
        });
    }

    const actions: PageBlockActions = {
        open,
        add: (address, index, list) => {
            const target = { address, index, list };
            if (list.allowedTypes.length === 1) {
                insertBlock(list.allowedTypes[0], target);
            } else {
                setPickerTarget(target);
            }
        },
        reorder: (address, fromIndex, toIndex) => {
            const moved = listBlocks(blocks, address)[fromIndex];
            undoToast.perform({
                run: () => setBlocks((current) => moveInList(current, address, fromIndex, toIndex)),
                undo: () => setBlocks((current) => moveInList(current, address, toIndex, fromIndex)),
                message: `“${blockTitle(moved)}” moved ${toIndex < fromIndex ? "up" : "down"}`,
                undoneMessage: `“${blockTitle(moved)}” moved back`,
                icon: <Icon name={toIndex < fromIndex ? "arrow-up" : "arrow-down"} />,
            });
        },
        duplicate: (address, ids) => {
            const copies = new Map(
                listBlocks(blocks, address).flatMap((block) => (ids.includes(block.id) ? [[block.id, duplicateBlock(block)]] : [])),
            );
            const copyIds = [...copies.values()].map((copy) => copy.id);
            undoToast.perform({
                run: () =>
                    setBlocks((current) =>
                        updateList(current, address, (list) =>
                            list.flatMap((block) => {
                                const copy = copies.get(block.id);
                                return copy != null ? [block, copy] : [block];
                            }),
                        ),
                    ),
                undo: () => setBlocks((current) => removeFromList(current, address, copyIds).blocks),
                message: ids.length === 1 ? "Block duplicated" : `${ids.length} blocks duplicated`,
                undoneMessage: ids.length === 1 ? "Duplicate removed" : `${ids.length} duplicates removed`,
                icon: <Icon name="duplicate" />,
            });
        },
        copy: (copied) => {
            setBlockClipboard({ blocks: copied, sourcePageLabel: page.label });
            addToast({
                message: `${blocksNoun(copied.length, copied[0] != null ? blockTitle(copied[0]) : "")} copied · paste here or on another page`,
                icon: <Icon name="copy" />,
            });
        },
        cut: (address, cut) => {
            setBlockClipboard({ blocks: cut, sourcePageLabel: page.label });
            const ids = cut.map((block) => block.id);
            const { removed } = removeFromList(blocks, address, ids);
            undoToast.perform({
                run: () => setBlocks((current) => removeFromList(current, address, ids).blocks),
                undo: () => setBlocks((current) => restoreRemoved(current, removed)),
                message: `${blocksNoun(cut.length, cut[0] != null ? blockTitle(cut[0]) : "")} cut · paste here or on another page`,
                undoneMessage: "Cut undone",
                icon: <Icon name="cut" />,
            });
        },
        saveSnippet: (saved) => {
            const name = saved.length === 1 ? blockTitle(saved[0]) : `${blockTitle(saved[0])} + ${saved.length - 1}`;
            updatePreferences((current) => ({ snippets: [{ id: crypto.randomUUID(), name, blocks: copyBlocks(saved) }, ...current.snippets] }));
            addToast({ message: `Saved as snippet “${name}” · find it under Add block`, icon: <Icon name="save" /> });
        },
        paste: (address, index, list) => {
            const pasted = copyBlocks(clipboard.filter((block) => list.allowedTypes.includes(block.type)));
            const skippedCount = clipboard.length - pasted.length;
            if (pasted.length === 0) {
                undoToast.block(`The copied blocks don’t fit into “${list.label}”`);
                return;
            }
            const pastedIds = pasted.map((block) => block.id);
            undoToast.perform({
                run: () => setBlocks((current) => insertIntoList(current, address, index, pasted)),
                undo: () => setBlocks((current) => removeFromList(current, address, pastedIds).blocks),
                message: `${blocksNoun(pasted.length, blockTitle(pasted[0]))} pasted${pastedFrom}${skippedCount > 0 ? ` · ${skippedCount} didn’t fit here` : ""}`,
                undoneMessage: "Paste undone",
                icon: <Icon name="paste-add" />,
            });
        },
        remove: (address, ids) => {
            const { removed } = removeFromList(blocks, address, ids);
            const [onlyRemoved] = removed;
            undoToast.perform({
                run: () => setBlocks((current) => removeFromList(current, address, ids).blocks),
                undo: () => setBlocks((current) => restoreRemoved(current, removed)),
                message: removed.length === 1 ? `“${blockTitle(onlyRemoved.block)}” deleted` : `${removed.length} blocks deleted`,
                undoneMessage: removed.length === 1 ? `“${blockTitle(onlyRemoved.block)}” restored` : `${removed.length} blocks restored`,
                icon: <Icon name="trash" />,
            });
        },
        setVisible: (ids, visible) => {
            const previous = new Map(flattenBlocks(blocks).flatMap((block) => (ids.includes(block.id) ? [[block.id, block.visible]] : [])));
            const [onlyId] = ids;
            const onlyBlock = ids.length === 1 ? findPath(blocks, onlyId)?.at(-1) : undefined;
            const subject = onlyBlock != null ? `“${blockTitle(onlyBlock)}”` : `${ids.length} blocks`;
            undoToast.perform({
                run: () => setBlocks((current) => mapBlocks(current, (block) => (previous.has(block.id) ? { ...block, visible } : block))),
                undo: () => setBlocks((current) => mapBlocks(current, (block) => ({ ...block, visible: previous.get(block.id) ?? block.visible }))),
                message: visible ? `${subject} shown` : `${subject} hidden · kept, but not live`,
                undoneMessage: visible ? `${subject} hidden again` : `${subject} shown again`,
                icon: <Icon name={visible ? "eye" : "eye-off"} />,
            });
        },
        changeFields,
        hover: setHoveredId,
    };

    function changeSpace(id: string, fields: Record<string, string>, source: SpaceChangeSource) {
        const previous = findPath(blocks, id)?.at(-1)?.fields;
        if (previous == null) {
            return;
        }
        if (source === "keyboard") {
            changeFields(id, fields);
            return;
        }
        if (openId !== id) {
            open(id);
        }
        if (isEqual(previous, fields)) {
            return;
        }
        undoToast.perform({
            run: () => changeFields(id, fields),
            undo: () => changeFields(id, previous),
            message: `Space: ${spaceSummary(fields)}`,
            undoneMessage: `Space: ${spaceSummary(previous)}`,
            icon: <Icon name="maximize" />,
        });
    }

    /** Saves when nothing blocks it and returns whether it did. The settings go into the page tree like the blocks, so the page has one save state. */
    function save() {
        const hasInvalidSettings =
            hasSettingsChanges &&
            hasPageSettingsErrors(getPageSettingsErrors(settingsForm, { isSubmitted: true, isPathTaken, redirectedPaths, isHomePage }));
        if (hasInvalidSettings) {
            setIsSettingsSubmitted(true);
        }
        const invalidCount = countInvalid(blocks);
        if (invalidCount > 0) {
            setIsBlocksSubmitted(true);
            open(findFirstInvalid(blocks)?.id ?? null);
            setPane("editor");
            undoToast.block(invalidCount === 1 ? "A block contains errors · nothing saved" : `${invalidCount} blocks contain errors · nothing saved`);
            return false;
        }
        if (hasInvalidSettings) {
            setTab("settings");
            setPane("editor");
            return false;
        }
        if (hasSettingsChanges) {
            setPages(settingsChange.pages);
            setRedirects(
                redirectsAfterPathChanges(redirects, settingsChange.pathChanges, "Created automatically when changing the page settings", {
                    pages: settingsChange.pages,
                    linkTargetChanges: settingsChange.linkTargetChanges,
                }),
            );
            setSavedSettingsForm(settingsForm);
        }
        setSavedBlocks(blocks);
        setSavedSeoForm(seoForm);
        setIsSaving(true);
        window.setTimeout(() => setIsSaving(false), 800);
        addToast({ message: isPublished ? "Saved · the changes are live" : "Saved · the page stays unpublished", icon: <Icon name="check" /> });
        return true;
    }

    const pickerBlocks = pickerTarget != null ? listBlocks(blocks, pickerTarget.address) : [];
    const pickerPastable = pickerTarget != null ? clipboard.filter((block) => pickerTarget.list.allowedTypes.includes(block.type)) : [];
    const pickerSnippets =
        pickerTarget != null
            ? preferences.snippets.filter((snippet) => snippet.blocks.some((block) => pickerTarget.list.allowedTypes.includes(block.type)))
            : [];

    const optionsMenu = (
        <Menu
            open={isOptionsMenuOpen}
            onOpenChange={setIsOptionsMenuOpen}
            placement="bottom-end"
            trigger={
                <IconButton variant="text" color="secondary" size="small" aria-label="Editor options">
                    <Icon name="more-horizontal" />
                </IconButton>
            }
        >
            <MenuItem label="Undo" icon={<Icon name="undo" />} keyboardShortcut="mod+z" disabled={history.undoCount === 0} onClick={history.undo} />
            <MenuItem
                label="Redo"
                icon={<Icon name="redo" />}
                keyboardShortcut="mod+shift+z"
                disabled={history.redoCount === 0}
                onClick={history.redo}
            />
            <MenuSeparator />
            <MenuCheckboxItem
                label="Edit after adding"
                checked={preferences.shouldEditAfterAdding}
                onChange={(checked) => updatePreferences({ shouldEditAfterAdding: checked })}
            />
            <MenuCheckboxItem
                label="Mark changes since saving"
                checked={preferences.showChanges}
                onChange={(checked) => updatePreferences({ showChanges: checked })}
            />
            <MenuCheckboxItem
                label="Focus mode in the preview"
                checked={preferences.isFocusMode}
                onChange={(checked) => updatePreferences({ isFocusMode: checked })}
            />
        </Menu>
    );

    const previewActions = (
        <>
            {!isV2 && (
                <Tooltip content={preferences.isFocusMode ? "Show all blocks evenly" : "Dim all but the selected block"}>
                    <IconButton
                        variant="text"
                        color="secondary"
                        size="small"
                        aria-label="Focus mode"
                        aria-pressed={preferences.isFocusMode}
                        onClick={() => updatePreferences({ isFocusMode: !preferences.isFocusMode })}
                    >
                        <Icon name="contrast" />
                    </IconButton>
                </Tooltip>
            )}
            <Tooltip
                content={
                    isLiveView
                        ? "Show hidden blocks too"
                        : hiddenCount > 0
                          ? `Show only visible blocks · ${hiddenCount} hidden`
                          : "Show only visible blocks"
                }
            >
                <IconButton
                    variant="text"
                    color="secondary"
                    size="small"
                    aria-label="Show only visible blocks"
                    aria-pressed={isLiveView}
                    onClick={() => setIsLiveView(!isLiveView)}
                >
                    <Icon name={isLiveView ? "eye" : "eye-off"} />
                </IconButton>
            </Tooltip>
            <Tooltip content={preferences.showLayoutHighlights ? "Hide spaces and anchors" : "Highlight spaces and anchors"}>
                <IconButton
                    variant="text"
                    color="secondary"
                    size="small"
                    aria-label="Highlight spaces and anchors"
                    aria-pressed={preferences.showLayoutHighlights}
                    onClick={() => updatePreferences({ showLayoutHighlights: !preferences.showLayoutHighlights })}
                >
                    <Icon name={preferences.showLayoutHighlights ? "invisible-item-show" : "invisible-item-hide"} />
                </IconButton>
            </Tooltip>
            <Tooltip content="Open in a new tab">
                <IconButton
                    variant="text"
                    color="secondary"
                    size="small"
                    aria-label="Open in a new tab"
                    onClick={() => addToast({ message: `Would open example.com${page.path ?? ""} with the unsaved changes in a new tab` })}
                >
                    <Icon name="external-link" />
                </IconButton>
            </Tooltip>
        </>
    );

    return (
        <PageTypeShell currentId="page-tree">
            <EditLayout
                ref={layoutRef}
                variant="page"
                style={
                    {
                        "--dextinity-edit-layout-panel-width": `clamp(${panelWidth.min}px, 100% - ${panelWidth.previewMin + 24}px, ${editorWidth}px)`,
                    } as CSSProperties
                }
                header={
                    <PageHeader
                        variant="compact"
                        back={{ label: "Back to the page tree", href: "#page-tree" }}
                        eyebrow={["Page", ...trail.map((ancestor) => ancestor.label)].join(" · ")}
                        title={page.label}
                        status={<StatusIndicator status={page.status ?? "published"} />}
                        subtitle={
                            <span className={styles.metaLine}>
                                <span>{page.path}</span>
                                <span>Last saved by {page.editor ?? "Anna Klein"}</span>
                            </span>
                        }
                        actionStatus={<SaveState state={saveState} />}
                        secondaryActions={[
                            { label: "Preview on the website", icon: <Icon name="external-link" /> },
                            { label: "Duplicate", icon: <Icon name="copy" /> },
                            { label: "Move …", icon: <Icon name="folder" /> },
                            { label: "Delete …", icon: <Icon name="trash" />, color: "error", separatorBefore: true },
                        ]}
                        primaryAction={{
                            label: "Save",
                            icon: <Icon name="check" />,
                            onClick: save,
                            disabled: !isDirty,
                            keyboardShortcut: "mod+s",
                            tooltip: isPublished ? "Save and put the changes live" : "Save, the page stays unpublished",
                        }}
                    />
                }
                preview={
                    <SampleSite url={`example.com${page.path ?? ""}`} hideStage device={device} onDeviceChange={setDevice} actions={previewActions}>
                        <PageBlockPreview
                            blocks={blocks}
                            selectedPathIds={openPath.map((block) => block.id)}
                            selectedId={openId}
                            hoveredId={hoveredId}
                            device={previewDevice}
                            isLiveView={isLiveView}
                            showLayoutHighlights={preferences.showLayoutHighlights}
                            onSelect={(id) => {
                                open(id);
                                setPane("editor");
                            }}
                            onHover={setHoveredId}
                            onSpaceChange={changeSpace}
                            blockRef={trackElement(previewElements.current)}
                            isFocusMode={preferences.isFocusMode}
                            dragType={dragType}
                            onInsert={(address, index, list) => actions.add(address, index, list)}
                            onDropType={(address, index, list, type) => {
                                setDragType(null);
                                insertBlock(type, { address, index, list });
                            }}
                            onTextChange={changeText}
                        />
                    </SampleSite>
                }
                pane={pane}
                paneSwitch={
                    <SegmentedControl
                        aria-label="View"
                        value={pane}
                        onChange={setPane}
                        options={[
                            { value: "preview", label: "Preview", icon: <Icon name="eye" /> },
                            { value: "editor", label: "Edit", icon: <Icon name="edit" /> },
                        ]}
                    />
                }
            >
                <div className={styles.editorColumn}>
                    <PanelResizeHandle width={editorWidth} maxWidth={maxEditorWidth} onWidthChange={setEditorWidth} />
                    <Panel>
                        <Tabs
                            aria-label="Editor"
                            value={tab}
                            onChange={setTab}
                            items={[
                                {
                                    value: "blocks",
                                    label: "Blocks",
                                    count: blocks.length,
                                    panel: (
                                        <BlockEditorContext.Provider
                                            value={{
                                                actions,
                                                clipboard,
                                                hoveredIds: hoveredId != null ? (findPath(blocks, hoveredId) ?? []).map((block) => block.id) : [],
                                                device: previewDevice,
                                                showErrors: isBlocksSubmitted,
                                                changedIds,
                                                showHiddenInside: isV2,
                                                rowRef: trackElement(rowElements.current),
                                            }}
                                        >
                                            <div className={styles.blockLevel}>
                                                {isV2 ? (
                                                    <BlockNavigator
                                                        entries={outlineEntries}
                                                        changedIds={changedIds}
                                                        showErrors={isBlocksSubmitted}
                                                        openPath={openPath}
                                                        onOpen={open}
                                                        onHover={setHoveredId}
                                                        isOpen={isFinderOpen}
                                                        onOpenChange={setIsFinderOpen}
                                                    />
                                                ) : (
                                                    <>
                                                        <BlockFinder
                                                            entries={outlineEntries}
                                                            changedIds={changedIds}
                                                            query={findQuery}
                                                            onQueryChange={setFindQuery}
                                                            filter={findFilter}
                                                            onFilterChange={setFindFilter}
                                                            hoveredId={hoveredId}
                                                            onHover={setHoveredId}
                                                            onOpen={(id) => {
                                                                setFindQuery("");
                                                                setFindFilter(null);
                                                                open(id);
                                                            }}
                                                        />
                                                        <div className={styles.blockNavigation} hidden={isFindingBlocks}>
                                                            <Tooltip content="Up one level">
                                                                <IconButton
                                                                    variant="text"
                                                                    color="secondary"
                                                                    size="small"
                                                                    aria-label="Up one level"
                                                                    disabled={openBlock == null}
                                                                    onClick={goUp}
                                                                >
                                                                    <Icon name="arrow-up" />
                                                                </IconButton>
                                                            </Tooltip>
                                                            <Breadcrumbs
                                                                separator="›"
                                                                maxItems={4}
                                                                labels={{ breadcrumbs: "Open block" }}
                                                                items={[
                                                                    { label: "Page", onClick: () => open(null) },
                                                                    ...openPath.map((block) => ({
                                                                        label: blockLabel(block),
                                                                        onClick: () => open(block.id),
                                                                    })),
                                                                ]}
                                                            />
                                                            <span className={styles.historyActions}>
                                                                <Tooltip content="Undo · ⌘Z">
                                                                    <IconButton
                                                                        variant="text"
                                                                        color="secondary"
                                                                        size="small"
                                                                        aria-label="Undo the last change"
                                                                        disabled={history.undoCount === 0}
                                                                        onClick={history.undo}
                                                                    >
                                                                        <Icon name="undo" />
                                                                    </IconButton>
                                                                </Tooltip>
                                                                <Tooltip content="Redo · ⇧⌘Z">
                                                                    <IconButton
                                                                        variant="text"
                                                                        color="secondary"
                                                                        size="small"
                                                                        aria-label="Redo the change"
                                                                        disabled={history.redoCount === 0}
                                                                        onClick={history.redo}
                                                                    >
                                                                        <Icon name="redo" />
                                                                    </IconButton>
                                                                </Tooltip>
                                                                <Menu
                                                                    open={isSettingsMenuOpen}
                                                                    onOpenChange={setIsSettingsMenuOpen}
                                                                    placement="bottom-end"
                                                                    trigger={
                                                                        <IconButton
                                                                            variant="text"
                                                                            color="secondary"
                                                                            size="small"
                                                                            aria-label="Editor settings"
                                                                        >
                                                                            <Icon name="settings" />
                                                                        </IconButton>
                                                                    }
                                                                >
                                                                    <MenuCheckboxItem
                                                                        label="Edit after adding"
                                                                        checked={preferences.shouldEditAfterAdding}
                                                                        onChange={(checked) => updatePreferences({ shouldEditAfterAdding: checked })}
                                                                    />
                                                                    <MenuCheckboxItem
                                                                        label="Mark changes since saving"
                                                                        checked={preferences.showChanges}
                                                                        onChange={(checked) => updatePreferences({ showChanges: checked })}
                                                                    />
                                                                    <MenuCheckboxItem
                                                                        label="Focus mode in the preview"
                                                                        checked={preferences.isFocusMode}
                                                                        onChange={(checked) => updatePreferences({ isFocusMode: checked })}
                                                                    />
                                                                </Menu>
                                                            </span>
                                                        </div>
                                                    </>
                                                )}
                                                <div
                                                    key={openId ?? "page"}
                                                    className={styles.blockLevelContent}
                                                    data-direction={direction ?? undefined}
                                                    hidden={!isV2 && isFindingBlocks}
                                                >
                                                    {openBlock == null || openLocation == null ? (
                                                        <>
                                                            <BlockListEditor
                                                                address={pageListAddress}
                                                                list={pageListDefinition}
                                                                blocks={blocks}
                                                                headerActions={
                                                                    isV2 ? (
                                                                        <BlockNavigatorTools
                                                                            entries={outlineEntries}
                                                                            changedIds={changedIds}
                                                                            showErrors={isBlocksSubmitted}
                                                                            onOpenFinder={() => setIsFinderOpen(true)}
                                                                            menu={optionsMenu}
                                                                        />
                                                                    ) : undefined
                                                                }
                                                            />
                                                            {!isV2 && (
                                                                <p className={styles.insertionHint}>
                                                                    Hidden blocks stay saved but aren’t live, even on a published page – so content
                                                                    can be prepared ahead.
                                                                </p>
                                                            )}
                                                        </>
                                                    ) : (
                                                        <PageBlockFields
                                                            block={openBlock}
                                                            isHiddenByParent={openPath.slice(0, -1).some((ancestor) => !ancestor.visible)}
                                                            place={{
                                                                address: openLocation.address,
                                                                list: listDefinition(openLocation.address, blocks),
                                                                index: openLocation.index,
                                                                count: listBlocks(blocks, openLocation.address).length,
                                                                ...siblingIds(blocks, openLocation.address, openLocation.index),
                                                            }}
                                                        />
                                                    )}
                                                </div>
                                            </div>
                                        </BlockEditorContext.Provider>
                                    ),
                                },
                                { value: "seo", label: "SEO", panel: <SeoFields page={page} form={seoForm} onChange={setSeoForm} /> },
                                {
                                    value: "settings",
                                    label: "Settings",
                                    panel: (
                                        <SettingsFields
                                            page={page}
                                            parentPath={localParentPath(findTrail(pages, page.id) ?? trail)}
                                            form={settingsForm}
                                            onChange={setSettingsForm}
                                            errors={settingsErrors}
                                            pathChanges={settingsChange.pathChanges}
                                            pages={settingsChange.pages}
                                            isInPageTree={isInPageTree}
                                        />
                                    ),
                                },
                            ]}
                        />
                    </Panel>
                </div>
            </EditLayout>
            <Drawer
                open={pickerTarget != null}
                onOpenChange={(open) => {
                    if (!open) {
                        setPickerTarget(null);
                        setDragType(null);
                    }
                }}
                title={`Add ${pickerTarget?.list.itemNoun ?? "block"}`}
            >
                {pickerTarget != null && (
                    <BlockGallery
                        types={pickerTarget.list.allowedTypes}
                        preferences={preferences}
                        onPreferencesChange={updatePreferences}
                        onSelect={(type) => insertBlock(type, pickerTarget)}
                        snippets={pickerSnippets}
                        onInsertSnippet={(snippet) => insertSnippet(snippet, pickerTarget)}
                        onDeleteSnippet={(deleted) =>
                            updatePreferences((current) => ({ snippets: current.snippets.filter((snippet) => snippet.id !== deleted.id) }))
                        }
                        onDragTypeChange={setDragType}
                    >
                        {pickerPastable.length > 0 && (
                            <button
                                type="button"
                                className={styles.pasteOption}
                                onClick={() => {
                                    actions.paste(pickerTarget.address, pickerTarget.index, pickerTarget.list);
                                    setPickerTarget(null);
                                }}
                            >
                                <span className={styles.pasteOptionIcon}>
                                    <Icon name="paste-add" />
                                </span>
                                <span className={styles.pasteOptionText}>
                                    <strong>Paste {blocksNoun(pickerPastable.length, blockTitle(pickerPastable[0]))}</strong>
                                    <span>Copied{pastedFrom !== "" ? pastedFrom : " on this page"}</span>
                                </span>
                            </button>
                        )}
                        <p className={styles.insertionHint}>{insertionHint(pickerBlocks, pickerTarget.index, pickerTarget.list.label)}</p>
                    </BlockGallery>
                )}
            </Drawer>
            <ConfirmDialog
                open={leave != null}
                onOpenChange={(isOpen) => {
                    if (!isOpen) {
                        setLeave(null);
                    }
                }}
                title="Unsaved changes"
                description={isPublished ? "When saved, they go live right away." : "The content stays unpublished when saved."}
                confirmLabel="Save and continue"
                onConfirm={() => {
                    if (save()) {
                        leave?.();
                    }
                    setLeave(null);
                }}
                secondaryLabel="Discard"
                onSecondary={() => {
                    leave?.();
                    setLeave(null);
                }}
            />
            <ToastViewport toasts={toasts} onDismiss={dismiss} />
        </PageTypeShell>
    );
}
