import { type CSSProperties, type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from "react";

import { Banner } from "../../../components/banner/Banner";
import { BlockPicker } from "../../../components/blockPicker/BlockPicker";
import { Breadcrumbs } from "../../../components/breadcrumbs/Breadcrumbs";
import { Checkbox } from "../../../components/checkbox/Checkbox";
import { Drawer } from "../../../components/drawer/Drawer";
import { EditLayout, type EditLayoutProps } from "../../../components/editLayout/EditLayout";
import { Field } from "../../../components/field/Field";
import { Icon } from "../../../components/icon/Icon";
import { IconButton } from "../../../components/iconButton/IconButton";
import { Input } from "../../../components/input/Input";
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
import type { SitePage } from "./cmsData";
import styles from "./cmsPrototype.module.scss";
import { useCmsSite } from "./CmsSiteContext";
import { BlockListEditor, type PageBlockActions, PageBlockFields } from "./PageBlockFields";
import { PageBlockPreview } from "./PageBlockPreview";
import {
    blockCategories,
    blockLabel,
    type BlockListDefinition,
    blockTitle,
    blockTypes,
    countInvalid,
    createBlock,
    duplicateBlock,
    findFirstInvalid,
    findPath,
    initialPageBlocks,
    isPageBlockType,
    type ListAddress,
    mapBlocks,
    type PageBlock,
    type PageBlockType,
    pageListAddress,
    pageListDefinition,
    removeFromList,
    restoreRemoved,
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

type Pane = NonNullable<EditLayoutProps["pane"]>;

interface SeoForm {
    metaTitle: string;
    metaDescription: string;
}

interface PickerTarget {
    address: ListAddress;
    index: number;
    list: BlockListDefinition;
}

const panelWidth = { min: 330, initial: 404, max: 720, step: 24 };

function isEqual(first: unknown, second: unknown) {
    return JSON.stringify(first) === JSON.stringify(second);
}

function clampPanelWidth(width: number) {
    return Math.min(panelWidth.max, Math.max(panelWidth.min, width));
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

/**
 * The handle between the preview and the editor: drag it, or focus it and use the arrow keys, to give the editor more or less room.
 * A double click restores the default width.
 */
function PanelResizeHandle({ width, onWidthChange }: { width: number; onWidthChange: (width: number) => void }) {
    const drag = useRef<{ startX: number; startWidth: number } | null>(null);

    function onPointerDown(event: PointerEvent<HTMLDivElement>) {
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { startX: event.clientX, startWidth: width };
    }

    function onPointerMove(event: PointerEvent<HTMLDivElement>) {
        if (drag.current != null) {
            onWidthChange(clampPanelWidth(drag.current.startWidth - (event.clientX - drag.current.startX)));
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
            onWidthChange(clampPanelWidth(changes[event.key]));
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

export function CmsPageEditor({ page, trail }: { page: SitePage; trail: SitePage[] }) {
    const [pane, setPane] = useState<Pane>("editor");
    const [tab, setTab] = useState("blocks");
    const [blocks, setBlocks] = useState(() => initialPageBlocks(page.label));
    const [savedBlocks, setSavedBlocks] = useState(blocks);
    const [openId, setOpenId] = useState<string | null>(null);
    const [isBlocksSubmitted, setIsBlocksSubmitted] = useState(false);
    const [pickerTarget, setPickerTarget] = useState<PickerTarget | null>(null);
    const [pickerQuery, setPickerQuery] = useState("");
    const [recentTypes, setRecentTypes] = useState<string[]>(["heading", "richText"]);
    const [shouldEditAfterAdding, setShouldEditAfterAdding] = useState(true);
    const [editorWidth, setEditorWidth] = useState(panelWidth.initial);
    const [seoForm, setSeoForm] = useState<SeoForm>(() => ({
        metaTitle: `${page.label} · Example Inc.`,
        metaDescription: "Software that lasts: content management, commerce, and analytics from Vienna.",
    }));
    const [savedSeoForm, setSavedSeoForm] = useState(seoForm);
    const [isSaving, setIsSaving] = useState(false);
    const { toasts, add: addToast, dismiss } = useToasts();
    const undoToast = useUndoToast({ addToast });
    const rowElements = useRef(new Map<string, HTMLElement>());
    const previewElements = useRef(new Map<string, HTMLElement>());
    const leftBlockId = useRef<string | null>(null);
    const { pages, setPages, redirects, setRedirects } = useCmsSite();
    const [settingsForm, setSettingsForm] = useState(() => getInitialPageSettingsForm(page));
    const [savedSettingsForm, setSavedSettingsForm] = useState(settingsForm);
    const [isSettingsSubmitted, setIsSettingsSubmitted] = useState(false);
    const isHomePage = page.path === "/";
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

    useEffect(() => {
        if (openId != null && findPath(blocks, openId) == null) {
            setOpenId(null);
        }
    }, [blocks, openId]);

    useEffect(() => {
        if (openId != null) {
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

    function open(id: string | null) {
        const targetIndex = id == null ? -1 : openPath.findIndex((block) => block.id === id);
        const isGoingUp = id == null ? openPath.length > 0 : targetIndex >= 0 && targetIndex < openPath.length - 1;
        leftBlockId.current = isGoingUp ? openPath[targetIndex + 1].id : null;
        setOpenId(id);
        setTab("blocks");
    }

    function goUp() {
        open(openPath.at(-2)?.id ?? null);
    }

    function insertBlock(type: PageBlockType, { address, index }: PickerTarget) {
        const block = createBlock(type);
        setBlocks((current) => updateList(current, address, (list) => [...list.slice(0, index), block, ...list.slice(index)]));
        setRecentTypes((current) => [type, ...current.filter((recent) => recent !== type)].slice(0, 3));
        if (shouldEditAfterAdding) {
            setOpenId(block.id);
        }
        setPickerTarget(null);
        setPickerQuery("");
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
        reorder: (address, fromIndex, toIndex) =>
            setBlocks((current) =>
                updateList(current, address, (list) => {
                    const next = [...list];
                    const [moved] = next.splice(fromIndex, 1);
                    next.splice(toIndex, 0, moved);
                    return next;
                }),
            ),
        duplicate: (address, ids) => {
            setBlocks((current) =>
                updateList(current, address, (list) => list.flatMap((block) => (ids.includes(block.id) ? [block, duplicateBlock(block)] : [block]))),
            );
            addToast({ message: ids.length === 1 ? "Block duplicated" : `${ids.length} blocks duplicated`, icon: <Icon name="duplicate" /> });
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
        setVisible: (ids, visible) => setBlocks((current) => mapBlocks(current, (block) => (ids.includes(block.id) ? { ...block, visible } : block))),
        changeFields: (id, fields) => setBlocks((current) => updateBlock(current, id, (block) => ({ ...block, fields }))),
    };

    // The settings go into the page tree with the editor's Save, like the blocks, so the page has one save state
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
            undoToast.block(invalidCount === 1 ? "A block contains errors · nothing saved" : `${invalidCount} blocks contain errors · nothing saved`);
            return;
        }
        if (hasInvalidSettings) {
            setTab("settings");
            return;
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
    }

    const pickerBlocks = pickerTarget != null ? listBlocks(blocks, pickerTarget.address) : [];
    const pickerItems = (pickerTarget?.list.allowedTypes ?? []).map((type) => {
        const { label, description, icon, category, keywords } = blockTypes[type];
        return { value: type, label, description, icon, category, keywords };
    });

    return (
        <PageTypeShell currentId="page-tree">
            <EditLayout
                variant="page"
                style={{ "--dextinity-edit-layout-panel-width": `${editorWidth}px` } as CSSProperties}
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
                        primaryAction={{ label: "Save", icon: <Icon name="check" />, onClick: save }}
                    />
                }
                preview={
                    <SampleSite url={`example.com${page.path ?? ""}`} hideStage>
                        <PageBlockPreview
                            blocks={blocks}
                            selectedId={openId}
                            onSelect={(id) => open(id)}
                            blockRef={trackElement(previewElements.current)}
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
                    <PanelResizeHandle width={editorWidth} onWidthChange={setEditorWidth} />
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
                                        <div className={styles.blockLevel}>
                                            <div className={styles.blockNavigation}>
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
                                                        ...openPath.map((block) => ({ label: blockLabel(block), onClick: () => open(block.id) })),
                                                    ]}
                                                />
                                            </div>
                                            {openBlock == null ? (
                                                <BlockListEditor
                                                    address={pageListAddress}
                                                    list={pageListDefinition}
                                                    blocks={blocks}
                                                    actions={actions}
                                                    showErrors={isBlocksSubmitted}
                                                    rowRef={trackElement(rowElements.current)}
                                                />
                                            ) : (
                                                <PageBlockFields
                                                    key={openBlock.id}
                                                    block={openBlock}
                                                    actions={actions}
                                                    showErrors={isBlocksSubmitted}
                                                    rowRef={trackElement(rowElements.current)}
                                                />
                                            )}
                                        </div>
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
                        setPickerQuery("");
                    }
                }}
                title={`Add ${pickerTarget?.list.itemNoun ?? "block"}`}
            >
                <BlockPicker
                    items={pickerItems}
                    categories={blockCategories.filter((category) => pickerItems.some((item) => item.category === category.value))}
                    recent={recentTypes.filter((type) => pickerItems.some((item) => item.value === type))}
                    query={pickerQuery}
                    onQueryChange={setPickerQuery}
                    onSelect={(type) => {
                        if (pickerTarget != null && isPageBlockType(type)) {
                            insertBlock(type, pickerTarget);
                        }
                    }}
                >
                    <Checkbox checked={shouldEditAfterAdding} onChange={setShouldEditAfterAdding}>
                        Edit after adding
                    </Checkbox>
                    {pickerTarget != null && (
                        <p className={styles.insertionHint}>{insertionHint(pickerBlocks, pickerTarget.index, pickerTarget.list.label)}</p>
                    )}
                </BlockPicker>
            </Drawer>
            <ToastViewport toasts={toasts} onDismiss={dismiss} />
        </PageTypeShell>
    );
}
