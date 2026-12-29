import { type CSSProperties, useEffect, useRef, useState } from "react";

import { Banner } from "../../../components/banner/Banner";
import { ConfirmDialog } from "../../../components/confirmDialog/ConfirmDialog";
import type { DevicePreviewDevice } from "../../../components/devicePreview/DevicePreview";
import { Drawer } from "../../../components/drawer/Drawer";
import { EditLayout, type EditLayoutProps } from "../../../components/editLayout/EditLayout";
import { Field } from "../../../components/field/Field";
import { Icon } from "../../../components/icon/Icon";
import { IconButton } from "../../../components/iconButton/IconButton";
import { useKeyboardShortcut } from "../../../components/keyboardShortcut/useKeyboardShortcut";
import { MenuCheckboxItem } from "../../../components/menu/MenuCheckboxItem";
import { MenuGroup } from "../../../components/menu/MenuGroup";
import { MenuRadioGroup } from "../../../components/menu/MenuRadioGroup";
import { MenuRadioItem } from "../../../components/menu/MenuRadioItem";
import { MenuSeparator } from "../../../components/menu/MenuSeparator";
import { PageHeader } from "../../../components/pageHeader/PageHeader";
import { Panel } from "../../../components/panel/Panel";
import { SaveState, type SaveStateValue } from "../../../components/saveState/SaveState";
import { SegmentedControl } from "../../../components/segmentedControl/SegmentedControl";
import { Select } from "../../../components/select/Select";
import { StatusIndicator } from "../../../components/statusIndicator/StatusIndicator";
import { Tabs } from "../../../components/tabs/Tabs";
import { ToastViewport } from "../../../components/toast/ToastViewport";
import { useToasts } from "../../../components/toast/useToasts";
import { Tooltip } from "../../../components/tooltip/Tooltip";
import { useUndoToast } from "../../../components/undoToast/useUndoToast";
import { PageTypeShell } from "../../pageTypes/PageTypeShell";
import { usePrototypeNavigation } from "../../pageTypes/prototypeNavigation";
import { AssetBrowser } from "./AssetBrowser";
import { useAssetLibrary } from "./assetLibrary/AssetLibraryContext";
import type { LibraryAsset } from "./assetLibrary/assetLibraryData";
import { setCurrentLibraryAssets } from "./blockAssets";
import { BlockGallery } from "./BlockGallery";
import { BlockNavigator, BlockNavigatorTools, type FinderScope, useFinderShortcut } from "./BlockNavigator";
import { BlockQuickInsert } from "./BlockQuickInsert";
import type { SitePage } from "./cmsData";
import styles from "./cmsPrototype.module.scss";
import { useCmsSite } from "./CmsSiteContext";
import { EditorSidebar, useSidebarRoom } from "./EditorSidebar";
import { pickFields, prefixFields } from "./fieldPrefix";
import { LinkingPageContext } from "./LinkFields";
import { mediaFieldsFor, mediaSummary, missingMedia } from "./mediaBlock";
import { BlockEditorContext, BlockListEditor, type PageBlockActions, PageBlockFields } from "./PageBlockFields";
import { PageBlockPreview, type SpaceChangeSource } from "./PageBlockPreview";
import {
    type BlockListDefinition,
    blockTitle,
    blockTypes,
    changedBlockIds,
    completeBlocks,
    contentBlocks,
    copyBlocks,
    countHidden,
    countIncomplete,
    countInvalid,
    createBlock,
    defaultInsertTarget,
    findFirstInvalid,
    findLocation,
    findPath,
    firstImage,
    flattenBlocks,
    initialPageBlocks,
    insertableTypes,
    insertIntoList,
    type InsertTarget,
    isInvertedInside,
    type ListAddress,
    listBlocks,
    listDefinition,
    mapBlocks,
    mediaItemType,
    mediaPrefix,
    moveAfter,
    moveInList,
    needsContentGroup,
    outline,
    type OutlineEntry,
    type PageBlock,
    type PageBlockType,
    pageListAddress,
    pageListDefinition,
    pageStage,
    type PreviewDevice,
    removeFromList,
    restoreRemoved,
    shownListBlocks,
    spaceSummary,
    takesNewBlock,
    updateBlock,
    updateList,
    withoutBlocks,
    withUsedFields,
    wrapInContentGroup,
} from "./pageBlocks";
import { hasSeoErrors, initialSeoForm, PageSeoFields, type SeoForm } from "./PageSeoFields";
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
import { minPreviewWidth, SidebarResizeHandle, sidebarWidths } from "./SidebarResizeHandle";
import { undoTableChange } from "./tableBlock";
import { type EditorPreferences, useEditorPreferences } from "./useEditorPreferences";

type Pane = NonNullable<EditLayoutProps["pane"]>;

/** The place chosen with a +, and what shows the blocks to add there. */
interface PickerTarget extends InsertTarget {
    anchor: HTMLElement;
    picker: EditorPreferences["addBlockWith"];
}

function isEqual(first: unknown, second: unknown) {
    return JSON.stringify(first) === JSON.stringify(second);
}

function insertionPlace(pageBlocks: PageBlock[], { address, index }: InsertTarget, type?: PageBlockType) {
    if (type != null && needsContentGroup(address, type)) {
        return "In a new content group";
    }
    const blocks = listBlocks(pageBlocks, address);
    const parent = address.parentId != null ? findPath(pageBlocks, address.parentId)?.at(-1) : undefined;
    const listLabel = parent != null ? blockTitle(parent) : "Blocks";
    if (blocks.length === 0) {
        return `First in “${listLabel}”`;
    }
    if (index === 0) {
        return `At the top of “${listLabel}”`;
    }
    if (index >= blocks.length) {
        return `At the end of “${listLabel}”`;
    }
    return `After “${blockTitle(blocks[index - 1])}”`;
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
    const siblings = shownListBlocks(blocks, address);
    return { previousId: siblings[index - 1]?.id, nextId: siblings[index + 1]?.id };
}

function toPreviewDevice(device: DevicePreviewDevice): PreviewDevice {
    return device === "responsive" ? "desktop" : device;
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

function createWithAsset(type: PageBlockType, asset: LibraryAsset): PageBlock {
    const block = createBlock(type);
    return { ...block, fields: { ...block.fields, ...prefixFields(mediaFieldsFor(asset), mediaPrefix(block) ?? "") } };
}

/** The changed fields with their values before and after, so undoing keeps what was edited elsewhere in the block since. */
function changeOf(fields: Record<string, string>, nextFields: Record<string, string>) {
    const keys = Object.keys(nextFields).filter((key) => nextFields[key] !== fields[key]);
    const pick = (source: Record<string, string>) => Object.fromEntries(keys.map((key) => [key, source[key] ?? ""]));
    return keys.length > 0 ? { previous: pick(fields), next: pick(nextFields) } : null;
}

/**
 * The page editor: above the blocks, one row tells where the editor is, and a finder jumps to any block; the tools beside the checkbox
 * find blocks and show the hidden and invalid ones. New blocks come from a + or from the sidebar beside the preview.
 */
export function CmsPageEditor({ page, trail }: { page: SitePage; trail: SitePage[] }) {
    const prototype = usePrototypeNavigation();
    // Before the blocks are read, so they show the files as they are now
    setCurrentLibraryAssets(useAssetLibrary().assets);
    const [pane, setPane] = useState<Pane>("editor");
    const [tab, setTab] = useState("blocks");
    const [blocks, setBlocks] = useState(() => initialPageBlocks(page.label));
    const [savedBlocks, setSavedBlocks] = useState(blocks);
    const [preferences, updatePreferences] = useEditorPreferences();
    const [dragType, setDragType] = useState<PageBlockType | null>(null);
    const [dragAsset, setDragAsset] = useState<LibraryAsset | null>(null);
    const [isFinderOpen, setIsFinderOpen] = useState(false);
    const [finderScope, setFinderScope] = useState<FinderScope | null>(null);
    const [openId, setOpenId] = useState<string | null>(null);
    const [direction, setDirection] = useState<"forward" | "back" | null>(null);
    const [hoveredId, setHoveredId] = useState<string | null>(null);
    const [device, setDevice] = useState<DevicePreviewDevice>("responsive");
    const [isLiveView, setIsLiveView] = useState(false);
    const [isBlocksSubmitted, setIsBlocksSubmitted] = useState(false);
    const [pickerTarget, setPickerTarget] = useState<PickerTarget | null>(null);
    // The drawer keeps its content while it fades out: without the clicked button, it would take the focus from the new block's fields
    const [shownTarget, setShownTarget] = useState(pickerTarget);
    if (pickerTarget != null && pickerTarget !== shownTarget) {
        setShownTarget(pickerTarget);
    }
    const sidebarRoom = useSidebarRoom(prototype?.assistantOpen === true);
    const isSidebarOpen = preferences.isSidebarOpen && sidebarRoom.isEnough;
    const sidebarWidth = preferences.sidebarWidth ?? sidebarWidths.default;
    const sidebarRef = useRef<HTMLDivElement>(null);
    const gallerySearchRef = useRef<HTMLInputElement>(null);
    const sidebarButtonRef = useRef<HTMLButtonElement>(null);
    const fieldsRef = useRef<HTMLDivElement>(null);
    const shouldFocusFields = useRef(false);
    const [leave, setLeave] = useState<(() => void) | null>(null);
    const [seoForm, setSeoForm] = useState<SeoForm>(() => initialSeoForm(page));
    const [savedSeoForm, setSavedSeoForm] = useState(seoForm);
    const [isSaving, setIsSaving] = useState(false);
    const { toasts, add: addToast, dismiss } = useToasts();
    const undoToast = useUndoToast({ addToast });
    const rowElements = useRef(new Map<string, HTMLElement>());
    const previewElements = useRef(new Map<string, HTMLElement>());
    const leftBlockId = useRef<string | null>(null);
    const openPathIds = useRef<string[]>([]);
    /** The block that was open before the stage. */
    const leftOpenId = useRef<string | null>(null);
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
    const isDirty = hasSettingsChanges || !isEqual(withUsedFields(blocks), withUsedFields(savedBlocks)) || !isEqual(seoForm, savedSeoForm);
    const saveState: SaveStateValue = isSaving ? "saving" : isDirty ? "dirty" : "saved";
    const openPath = openId != null ? (findPath(blocks, openId) ?? []) : [];
    const openBlock = openPath.at(-1);
    const stageId = pageStage(blocks)?.id;
    const isStageOpen = stageId != null && openPath[0]?.id === stageId;
    /** The stage is a block like any other, so what is open decides between its tab and that of the blocks. */
    const shownTab = tab === "blocks" && isStageOpen ? "stage" : tab;
    const openLocation = openBlock != null ? findLocation(blocks, openBlock.id) : null;
    const openMediaList = (openBlock != null ? (blockTypes[openBlock.type].lists ?? []) : []).flatMap((list) => {
        const itemType = (list.isShown?.(openBlock?.fields ?? {}) ?? true) ? mediaItemType(list) : undefined;
        return itemType != null ? [{ list, itemType }] : [];
    })[0];
    const hiddenCount = countHidden(blocks);
    const unfinishedCount = countIncomplete(blocks);
    const leftOut = [hiddenCount > 0 && `${hiddenCount} hidden`, unfinishedCount > 0 && `${unfinishedCount} unfinished`].filter(Boolean).join(", ");
    const previewDevice = toPreviewDevice(device);
    const changedIds = preferences.showChanges ? changedBlockIds(blocks, savedBlocks) : new Set<string>();
    const outlineEntries: OutlineEntry[] = outline(blocks);

    useEffect(() => {
        if (openId == null) {
            return;
        }
        const path = findPath(blocks, openId);
        if (path != null) {
            openPathIds.current = path.map((block) => block.id);
        } else {
            // The open block was deleted, so the one around it opens
            setOpenId(openPathIds.current.findLast((id) => findPath(blocks, id) != null) ?? null);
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
            row?.querySelector<HTMLElement>("button[data-open-block]")?.focus({ preventScroll: true });
            leftBlockId.current = null;
        }
    }, [openId]);

    useEffect(() => {
        // After adding a block or finding one, typing goes on in the first field the website needs, e.g. the headline and not the eyebrow
        if (openId != null && shouldFocusFields.current) {
            shouldFocusFields.current = false;
            const frame = requestAnimationFrame(() => {
                const controls =
                    "input:not([type='hidden'], [type='checkbox'], [type='radio']), textarea, [contenteditable='true'], [role='combobox']";
                const field =
                    fieldsRef.current?.querySelector<HTMLElement>(`:is(${controls})[data-needed], [data-needed] :is(${controls})`) ??
                    fieldsRef.current?.querySelector<HTMLElement>("[data-needed] button") ??
                    fieldsRef.current?.querySelector<HTMLElement>(controls) ??
                    fieldsRef.current?.querySelector<HTMLElement>("button:not(:disabled)");
                field?.focus({ preventScroll: true });
            });
            return () => cancelAnimationFrame(frame);
        }
    }, [openId]);

    const setNavYields = prototype?.setNavYields;
    useEffect(() => {
        // The sidebar takes the room of the main menu, which returns to its former state with the sidebar's end. It takes it again when an
        // expanded main menu no longer fits, e.g. after opening the AI assistant.
        if (isSidebarOpen) {
            setNavYields?.(true);
            return () => setNavYields?.(false);
        }
    }, [isSidebarOpen, sidebarRoom.isEnoughWithNavigation, setNavYields]);

    const isNavCollapsed = prototype?.navCollapsed === true;
    const wasNavCollapsed = useRef(isNavCollapsed);
    useEffect(() => {
        // Where both don't fit, expanding the main menu closes the sidebar
        if (isSidebarOpen && wasNavCollapsed.current && !isNavCollapsed && !sidebarRoom.isEnoughWithNavigation) {
            updatePreferences({ isSidebarOpen: false });
        }
        wasNavCollapsed.current = isNavCollapsed;
    });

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
            if (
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
        if (!isStageOpen && id != null && findPath(blocks, id)?.[0].id === stageId) {
            leftOpenId.current = openId;
        }
        setDirection(id === openId ? null : isGoingUp ? "back" : "forward");
        setOpenId(id);
        setTab("blocks");
    }

    function openFromNavigator(id: string | null) {
        // The finder, which had the focus, is gone once a block is chosen
        shouldFocusFields.current = isFinderOpen && id !== openId;
        open(id);
    }

    useFinderShortcut(() => {
        setTab("blocks");
        setPane("editor");
        setIsFinderOpen(true);
    });

    /** The tab of the blocks shows again what was open there. */
    function changeTab(next: string) {
        if (next === "stage" && !isStageOpen) {
            open(stageId ?? null);
        } else if (next === "blocks" && isStageOpen) {
            open(leftOpenId.current);
        } else {
            setTab(next === "stage" ? "blocks" : next);
        }
    }

    /** Adds a block of the type, which shows the file of the asset library if there is one. */
    function insertBlock(type: PageBlockType, { address, index }: Pick<InsertTarget, "address" | "index">, asset?: LibraryAsset | null) {
        const block = asset != null ? createWithAsset(type, asset) : createBlock(type);
        const inserted = needsContentGroup(address, type) ? wrapInContentGroup(block) : block;
        setBlocks((current) => insertIntoList(current, address, index, [inserted]));
        if (preferences.shouldEditAfterAdding) {
            shouldFocusFields.current = true;
            const firstItem = blockTypes[type].opensFirstItem === true ? Object.values(block.lists).flat().at(0) : undefined;
            open((firstItem ?? block).id);
            setPane("editor");
        } else {
            pickerTarget?.anchor.focus();
        }
        closePicker();
    }

    function closePicker() {
        setPickerTarget(null);
    }

    function endDrag() {
        setDragType(null);
        setDragAsset(null);
    }

    function insertFromSidebar(type: PageBlockType) {
        insertBlock(type, defaultInsertTarget(blocks, openId, type));
    }

    function selectAsset(asset: LibraryAsset) {
        if (openBlock != null && mediaPrefix(openBlock) != null) {
            replaceMedia(openBlock.id, asset);
        } else if (openBlock != null && openMediaList != null) {
            // The list stays open, so the next click adds another item
            const address = { parentId: openBlock.id, listKey: openMediaList.list.key };
            const item = createWithAsset(openMediaList.itemType, asset);
            undoToast.perform({
                run: () => setBlocks((current) => updateList(current, address, (items) => [...items, item])),
                undo: () => setBlocks((current) => removeFromList(current, address, [item.id]).blocks),
                message: `“${asset.name}” added`,
                undoneMessage: `“${asset.name}” removed`,
                icon: <Icon name="plus" />,
            });
        } else {
            insertBlock("media", defaultInsertTarget(blocks, openId, "media"), asset);
        }
    }

    function mergeFields(id: string, changed: Record<string, string>) {
        setBlocks((current) => updateBlock(current, id, (block) => ({ ...block, fields: { ...block.fields, ...changed } })));
    }

    function changeFieldsUndoable(id: string, fields: Record<string, string>, message: string) {
        const block = findPath(blocks, id)?.at(-1);
        const change = block != null ? changeOf(block.fields, fields) : null;
        if (block != null && change != null) {
            undoToast.perform({
                run: () => mergeFields(id, change.next),
                undo: () =>
                    block.type === "table"
                        ? setBlocks((current) =>
                              updateBlock(current, id, (table) => ({ ...table, fields: undoTableChange(table.fields, block.fields, fields) })),
                          )
                        : mergeFields(id, change.previous),
                message,
                undoneMessage: "Change undone",
                icon: <Icon name="edit" />,
            });
        }
    }

    function replaceMedia(id: string, asset: LibraryAsset) {
        const block = findPath(blocks, id)?.at(-1);
        const prefix = block != null ? mediaPrefix(block) : undefined;
        endDrag();
        if (block == null || prefix == null) {
            return;
        }
        const previousMedia = pickFields(block.fields, prefix);
        const change = changeOf(block.fields, prefixFields(mediaFieldsFor(asset), prefix));
        if (change == null) {
            return;
        }
        const wasEmpty = missingMedia(previousMedia) != null;
        const kind = asset.kind === "video" ? "Video" : "Image";
        undoToast.perform({
            run: () => mergeFields(id, change.next),
            undo: () => mergeFields(id, change.previous),
            message: wasEmpty ? `“${asset.name}” chosen` : `Replaced with “${asset.name}”`,
            undoneMessage: wasEmpty ? `${kind} removed` : `“${mediaSummary(previousMedia)}” restored`,
            icon: <Icon name={asset.kind === "video" ? "video" : "image"} />,
        });
    }

    function insertDragged(address: ListAddress, index: number, list: BlockListDefinition) {
        if (dragType != null) {
            const itemType = dragAsset != null ? mediaItemType(list) : undefined;
            insertBlock(itemType ?? dragType, { address, index }, dragAsset);
        }
        endDrag();
    }

    function toggleSidebar() {
        updatePreferences({ isSidebarOpen: !isSidebarOpen });
        if (isSidebarOpen) {
            sidebarButtonRef.current?.focus();
        }
    }

    function changeFields(id: string, fields: Record<string, string>) {
        setBlocks((current) => updateBlock(current, id, (block) => ({ ...block, fields })));
    }

    function changeText(id: string, fieldKey: string, text: string, previousText: string) {
        undoToast.perform({
            run: () => mergeFields(id, { [fieldKey]: text }),
            undo: () => mergeFields(id, { [fieldKey]: previousText }),
            message: "Text changed",
            undoneMessage: "Text restored",
            icon: <Icon name="edit" />,
        });
    }

    const pickerTypes =
        shownTarget != null
            ? insertableTypes.filter((type) => takesNewBlock(shownTarget.address, shownTarget.list, listBlocks(blocks, shownTarget.address), type))
            : [];

    const actions: PageBlockActions = {
        open,
        add: (address, index, list, anchor) => {
            if (list.allowedTypes.length === 1) {
                insertBlock(list.allowedTypes[0], { address, index });
            } else if (anchor === pickerTarget?.anchor) {
                closePicker();
            } else {
                setPickerTarget({ address, index, list, anchor, picker: preferences.addBlockWith });
            }
        },
        insertDragged,
        replaceMedia,
        changeFieldsUndoable,
        reorder: (address, fromIndex, toIndex) => {
            const list = listBlocks(blocks, address);
            const moved = list[fromIndex];
            const previousId = fromIndex > 0 ? list[fromIndex - 1].id : undefined;
            undoToast.perform({
                run: () => setBlocks((current) => moveInList(current, address, fromIndex, toIndex)),
                // Blocks may have been added or deleted meanwhile, so the indexes may be other ones
                undo: () => setBlocks((current) => moveAfter(current, address, moved.id, previousId)),
                message: `“${blockTitle(moved)}” moved ${toIndex < fromIndex ? "up" : "down"}`,
                undoneMessage: `“${blockTitle(moved)}” moved back`,
                icon: <Icon name={toIndex < fromIndex ? "arrow-up" : "arrow-down"} />,
            });
        },
        duplicate: (address, ids) => {
            const originals = listBlocks(blocks, address).filter((block) => ids.includes(block.id));
            const copies = new Map(copyBlocks(originals, blocks).map((copy, index) => [originals[index].id, copy]));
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
            setBlockClipboard({ blocks: cut, sourcePageLabel: page.label, wereCut: true });
            const ids = cut.map((block) => block.id);
            const { removed } = removeFromList(blocks, address, ids);
            undoToast.perform({
                run: () => setBlocks((current) => removeFromList(current, address, ids).blocks),
                // Pasted already, the blocks move back
                undo: () => setBlocks((current) => restoreRemoved(withoutBlocks(current, ids), removed)),
                message: `${blocksNoun(cut.length, cut[0] != null ? blockTitle(cut[0]) : "")} cut · paste here or on another page`,
                undoneMessage: "Cut undone",
                icon: <Icon name="cut" />,
            });
        },
        paste: (address, index, list) => {
            const pasted = copyBlocks(
                clipboard.filter((block) => list.allowedTypes.includes(block.type)),
                blocks,
                { wereCut: blockClipboard?.wereCut },
            );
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
        const change = changeOf(previous, fields);
        if (change == null) {
            return;
        }
        undoToast.perform({
            run: () => mergeFields(id, change.next),
            undo: () => mergeFields(id, change.previous),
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
        const completedBlocks = completeBlocks(blocks);
        const invalidCount = countInvalid(completedBlocks);
        if (invalidCount > 0) {
            setIsBlocksSubmitted(true);
            open(findFirstInvalid(completedBlocks)?.id ?? null);
            setPane("editor");
            undoToast.block(invalidCount === 1 ? "A block contains errors · nothing saved" : `${invalidCount} blocks contain errors · nothing saved`);
            return false;
        }
        if (hasInvalidSettings) {
            setTab("settings");
            setPane("editor");
            return false;
        }
        if (hasSeoErrors(seoForm)) {
            setTab("seo");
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
        setBlocks(completedBlocks);
        setSavedBlocks(completedBlocks);
        setIsBlocksSubmitted(false);
        setIsSettingsSubmitted(false);
        setSavedSeoForm(seoForm);
        setIsSaving(true);
        window.setTimeout(() => setIsSaving(false), 800);
        const incompleteNote =
            unfinishedCount > 0
                ? ` · ${unfinishedCount} unfinished ${unfinishedCount === 1 ? "block isn’t" : "blocks aren’t"} shown on the website`
                : "";
        addToast({
            message: `${isPublished ? "Saved · the changes are live" : "Saved · the page stays unpublished"}${incompleteNote}`,
            icon: <Icon name="check" />,
        });
        return true;
    }

    const pickerPastable = shownTarget != null ? clipboard.filter((block) => shownTarget.list.allowedTypes.includes(block.type)) : [];
    const pickerPlace = shownTarget != null ? insertionPlace(blocks, shownTarget) : "";
    const isGalleryOpen = pickerTarget?.picker === "drawer";

    function pasteAtPicker() {
        if (pickerTarget != null) {
            actions.paste(pickerTarget.address, pickerTarget.index, pickerTarget.list);
            // The paste button is gone with the place
            pickerTarget.anchor.focus();
        }
        closePicker();
    }

    // Each option applies right away, and the menu stays open to change several
    const settingsMenu = (
        <>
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
            <MenuSeparator />
            <MenuGroup label="Add blocks with">
                <MenuRadioGroup
                    value={preferences.addBlockWith}
                    onChange={(value) => updatePreferences({ addBlockWith: value === "quickMenu" ? "quickMenu" : "drawer" })}
                >
                    <MenuRadioItem value="drawer" label="Drawer" closeOnClick={false} />
                    <MenuRadioItem value="quickMenu" label="Quick menu" closeOnClick={false} />
                </MenuRadioGroup>
            </MenuGroup>
        </>
    );

    const pasteOption = pickerPastable.length > 0 && (
        <button type="button" className={styles.pasteOption} onClick={pasteAtPicker}>
            <span className={styles.pasteOptionIcon}>
                <Icon name="paste-add" />
            </span>
            <span className={styles.pasteOptionText}>
                <strong>Paste {blocksNoun(pickerPastable.length, blockTitle(pickerPastable[0]))}</strong>
                <span>Copied{pastedFrom !== "" ? pastedFrom : " on this page"}</span>
            </span>
        </button>
    );

    const sidebarPlace = (type: PageBlockType) => insertionPlace(blocks, defaultInsertTarget(blocks, openId, type), type);

    const assetHint =
        openBlock != null && mediaPrefix(openBlock) != null
            ? "Show in the open block"
            : openBlock != null && openMediaList != null
              ? `Add to “${blockTitle(openBlock)}”`
              : `Add as a media block · ${sidebarPlace("media")}`;

    const sidebar = isSidebarOpen && (
        <div ref={sidebarRef} className={styles.sidebarColumn}>
            <EditorSidebar
                tab={preferences.sidebarTab}
                onTabChange={(sidebarTab) => updatePreferences({ sidebarTab })}
                onClose={toggleSidebar}
                blocks={
                    <BlockGallery
                        placement="sidebar"
                        types={insertableTypes}
                        getPlace={sidebarPlace}
                        preferences={preferences}
                        onPreferencesChange={updatePreferences}
                        onSelect={insertFromSidebar}
                        onDragTypeChange={setDragType}
                    />
                }
                assets={
                    <AssetBrowser
                        actionHint={assetHint}
                        onSelect={selectAsset}
                        onDragAssetChange={(asset) => {
                            setDragAsset(asset);
                            setDragType(asset != null ? "media" : null);
                        }}
                    />
                }
            />
        </div>
    );

    const sidebarButton = sidebarRoom.isEnough && (
        <Tooltip content={isSidebarOpen ? "Close blocks and assets" : "Open blocks and assets, to drag them onto the page"}>
            <IconButton
                ref={sidebarButtonRef}
                variant="text"
                color="secondary"
                size="small"
                aria-label="Blocks and assets"
                aria-pressed={isSidebarOpen}
                onClick={toggleSidebar}
            >
                <Icon name={isSidebarOpen ? "sidebar-close" : "sidebar-open"} />
            </IconButton>
        </Tooltip>
    );

    const previewActions = (
        <>
            <Tooltip
                content={
                    isLiveView
                        ? "Show hidden and unfinished blocks too"
                        : `Show the page as on the website${leftOut !== "" ? ` · without ${leftOut}` : ""}`
                }
            >
                <IconButton
                    variant="text"
                    color="secondary"
                    size="small"
                    aria-label="Show the page as on the website"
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

    // The stage and the blocks have the same editor, each in its own tab
    const blocksPanel = (
        <LinkingPageContext.Provider value={{ page, blocks }}>
            <BlockEditorContext.Provider
                value={{
                    actions,
                    clipboard,
                    dragType,
                    dragAsset,
                    hoveredIds: hoveredId != null ? (findPath(blocks, hoveredId) ?? []).map((block) => block.id) : [],
                    device: previewDevice,
                    showErrors: isBlocksSubmitted,
                    changedIds,
                    rowRef: trackElement(rowElements.current),
                }}
            >
                <div className={styles.blockLevel}>
                    <BlockNavigator
                        entries={outlineEntries}
                        changedIds={changedIds}
                        showErrors={isBlocksSubmitted}
                        openPath={isStageOpen ? openPath.slice(1) : openPath}
                        root={isStageOpen ? { label: "Stage", id: stageId } : { label: "Page", id: null }}
                        onOpen={openFromNavigator}
                        onHover={setHoveredId}
                        isOpen={isFinderOpen}
                        onOpenChange={setIsFinderOpen}
                        scope={finderScope}
                        onScopeChange={setFinderScope}
                    />
                    <div ref={fieldsRef} key={openId ?? "page"} className={styles.blockLevelContent} data-direction={direction ?? undefined}>
                        {openBlock == null || openLocation == null ? (
                            <BlockListEditor
                                address={pageListAddress}
                                list={pageListDefinition}
                                blocks={contentBlocks(blocks)}
                                headerActions={
                                    <BlockNavigatorTools
                                        entries={outlineEntries}
                                        changedIds={changedIds}
                                        showErrors={isBlocksSubmitted}
                                        onOpenFinder={(scope) => {
                                            setFinderScope(scope);
                                            setIsFinderOpen(true);
                                        }}
                                    />
                                }
                            />
                        ) : (
                            <PageBlockFields
                                block={openBlock}
                                isInverted={openPath.slice(0, -1).some(isInvertedInside)}
                                isHiddenByParent={openPath.slice(0, -1).some((ancestor) => !ancestor.visible)}
                                place={{
                                    address: openLocation.address,
                                    list: listDefinition(openLocation.address, blocks),
                                    index: openLocation.index,
                                    count: shownListBlocks(blocks, openLocation.address).length,
                                    ...siblingIds(blocks, openLocation.address, openLocation.index),
                                }}
                            />
                        )}
                    </div>
                </div>
            </BlockEditorContext.Provider>
        </LinkingPageContext.Provider>
    );

    return (
        <PageTypeShell currentId="page-tree">
            <EditLayout
                variant="page"
                className={isSidebarOpen ? styles.withSidebar : undefined}
                panelWidth={preferences.editorWidth}
                onPanelWidthChange={(editorWidth) => updatePreferences({ editorWidth })}
                style={
                    {
                        "--_sidebar-width": `${sidebarWidth}px`,
                        "--_sidebar-min-width": `${sidebarWidths.min}px`,
                        "--_phone-width": `${minPreviewWidth}px`,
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
                            { label: "Editor settings", icon: <Icon name="settings" />, separatorBefore: true, submenu: settingsMenu },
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
                    <div className={styles.previewWithSidebar}>
                        {sidebar}
                        {isSidebarOpen && (
                            <SidebarResizeHandle
                                sidebarRef={sidebarRef}
                                width={sidebarWidth}
                                onWidthChange={(width) => updatePreferences({ sidebarWidth: width })}
                            />
                        )}
                        <SampleSite
                            url={`example.com${page.path ?? ""}`}
                            hideStage
                            device={device}
                            onDeviceChange={setDevice}
                            startActions={sidebarButton}
                            actions={previewActions}
                        >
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
                                onFollow={open}
                                onHover={setHoveredId}
                                onSpaceChange={changeSpace}
                                blockRef={trackElement(previewElements.current)}
                                isFocusMode={preferences.isFocusMode}
                                dragType={dragType}
                                onInsert={actions.add}
                                insertTarget={pickerTarget}
                                dragAsset={dragAsset}
                                onReplaceMedia={replaceMedia}
                                onDropType={insertDragged}
                                getPlace={(target, type) => insertionPlace(blocks, target, type)}
                                onTextInput={(id, fieldKey, text) => mergeFields(id, { [fieldKey]: text })}
                                onTextChange={changeText}
                            />
                        </SampleSite>
                    </div>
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
                <Panel>
                    <Tabs
                        aria-label="Editor"
                        value={shownTab}
                        onChange={changeTab}
                        items={[
                            { value: "stage", label: "Stage", panel: shownTab === "stage" ? blocksPanel : null },
                            {
                                value: "blocks",
                                label: "Blocks",
                                panel: shownTab === "blocks" ? blocksPanel : null,
                            },
                            {
                                value: "seo",
                                label: "SEO",
                                panel: <PageSeoFields page={page} pageImage={firstImage(blocks)} form={seoForm} onChange={setSeoForm} />,
                            },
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
            </EditLayout>
            <BlockQuickInsert
                anchor={pickerTarget?.picker === "quickMenu" ? pickerTarget.anchor : null}
                place={pickerPlace}
                types={pickerTypes}
                preferences={preferences}
                pasteLabel={pickerPastable.length > 0 ? blocksNoun(pickerPastable.length, blockTitle(pickerPastable[0])) : undefined}
                onPaste={pasteAtPicker}
                onSelect={(type) => {
                    if (pickerTarget != null) {
                        insertBlock(type, pickerTarget);
                    }
                }}
                onPreferencesChange={updatePreferences}
                onClose={closePicker}
            />
            <Drawer
                closeOnOutsideClick
                open={isGalleryOpen}
                onOpenChange={(open) => {
                    if (!open) {
                        closePicker();
                    }
                }}
                title={`Add ${shownTarget?.list.itemNoun ?? "block"}`}
                description={pickerPlace}
                initialFocus={gallerySearchRef}
            >
                {shownTarget != null && (
                    <BlockGallery
                        types={pickerTypes}
                        preferences={preferences}
                        onPreferencesChange={updatePreferences}
                        onSelect={(type) => pickerTarget != null && insertBlock(type, pickerTarget)}
                        placement="drawer"
                        searchRef={gallerySearchRef}
                    >
                        {pasteOption}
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
