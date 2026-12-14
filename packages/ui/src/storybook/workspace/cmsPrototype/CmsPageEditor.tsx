import { type ReactNode, useEffect, useRef, useState } from "react";

import { Banner } from "../../../components/banner/Banner";
import { Block } from "../../../components/blockList/Block";
import { BlockList } from "../../../components/blockList/BlockList";
import { BlockListHeader } from "../../../components/blockList/BlockListHeader";
import { BlockPicker } from "../../../components/blockPicker/BlockPicker";
import { Checkbox } from "../../../components/checkbox/Checkbox";
import { Drawer } from "../../../components/drawer/Drawer";
import { EditLayout, type EditLayoutProps } from "../../../components/editLayout/EditLayout";
import { Field } from "../../../components/field/Field";
import { Icon } from "../../../components/icon/Icon";
import { IconButton } from "../../../components/iconButton/IconButton";
import { Input } from "../../../components/input/Input";
import { Menu } from "../../../components/menu/Menu";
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
import type { SitePage } from "./cmsData";
import styles from "./cmsPrototype.module.scss";
import { useCmsSite } from "./CmsSiteContext";
import {
    blockCategories,
    blockPickerItems,
    blockSummary,
    blockTitle,
    blockTypes,
    createBlock,
    duplicateBlock,
    findImage,
    firstBlockError,
    getBlockErrors,
    isPageBlockType,
    type PageBlock,
    PageBlockFields,
    type PageBlockType,
} from "./PageBlockFields";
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

function initialBlocks(page: SitePage): PageBlock[] {
    return [
        {
            id: "stage",
            type: "stage",
            visible: true,
            title: page.label,
            text: "Software that lasts, made in Austria.",
            imageId: "home-stage",
            teasers: [],
        },
        {
            id: "text",
            type: "text",
            visible: true,
            title: `Welcome to ${page.label}`,
            text: "We build digital products that stay in use for many years. Find out what we offer and how we work.",
            imageId: null,
            teasers: [],
        },
        {
            id: "teasers",
            type: "teasers",
            visible: true,
            title: "What we do",
            text: "",
            imageId: null,
            teasers: ["Content management", "Commerce", "Analytics"].map((title) => ({ id: title, title, visible: true })),
        },
        { id: "cta", type: "cta", visible: true, title: "Get in touch", text: "/contact", imageId: null, teasers: [] },
    ];
}

function isEqual(first: unknown, second: unknown) {
    return JSON.stringify(first) === JSON.stringify(second);
}

function insertionHint(blocks: PageBlock[], index: number) {
    if (blocks.length === 0) {
        return "Will be the first block of the page.";
    }
    if (index === 0) {
        return "Will be inserted at the top of the page.";
    }
    if (index >= blocks.length) {
        return "Will be inserted at the end of the page.";
    }
    return `Will be inserted after “${blockTitle(blocks[index - 1])}”.`;
}

/** Puts removed blocks back at their former positions, keeping the changes made since. */
function restoreBlocks(current: PageBlock[], removed: { block: PageBlock; index: number }[]) {
    const next = [...current];
    for (const { block, index } of removed) {
        next.splice(Math.min(index, next.length), 0, block);
    }
    return next;
}

function PreviewBlock({ block, selected, onSelect }: { block: PageBlock; selected: boolean; onSelect: () => void }) {
    return (
        <button
            type="button"
            className={styles.previewBlock}
            data-selected={selected ? "" : undefined}
            onClick={onSelect}
            aria-label={`Select ${blockTitle(block)}`}
        >
            {block.type === "stage" && (
                <>
                    <h1>{block.title}</h1>
                    <p>{block.text}</p>
                </>
            )}
            {block.type === "text" && (
                <>
                    <h2>{block.title}</h2>
                    <p>{block.text}</p>
                </>
            )}
            {block.type === "teasers" && (
                <>
                    <h2>{block.title}</h2>
                    <span className={styles.siteTeasers}>
                        {block.teasers
                            .filter((teaser) => teaser.visible)
                            .map((teaser) => (
                                <span key={teaser.id} className={styles.siteTeaser}>
                                    {teaser.title}
                                </span>
                            ))}
                    </span>
                </>
            )}
            {block.type === "cta" && <span className={styles.siteButton}>{block.title}</span>}
        </button>
    );
}

function BlockMenu({ onDuplicate, onDelete }: { onDuplicate: () => void; onDelete: () => void }) {
    const [open, setOpen] = useState(false);
    return (
        <Menu
            open={open}
            onOpenChange={setOpen}
            placement="bottom-end"
            trigger={
                <IconButton variant="text" color="secondary" size="small" aria-label="More actions">
                    <Icon name="more-horizontal" />
                </IconButton>
            }
        >
            <MenuItem label="Duplicate" icon={<Icon name="duplicate" />} onClick={onDuplicate} />
            <MenuSeparator />
            <MenuItem label="Delete" icon={<Icon name="trash" />} color="error" onClick={onDelete} />
        </Menu>
    );
}

function BulkAction({ label, icon, disabled, onClick }: { label: string; icon: ReactNode; disabled: boolean; onClick: () => void }) {
    return (
        <Tooltip content={label}>
            <IconButton variant="text" color="secondary" size="small" aria-label={label} disabled={disabled} onClick={onClick}>
                {icon}
            </IconButton>
        </Tooltip>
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
    const [blocks, setBlocks] = useState(() => initialBlocks(page));
    const [savedBlocks, setSavedBlocks] = useState(blocks);
    const [selectedId, setSelectedId] = useState<string | null>(blocks[0].id);
    const [expandedIds, setExpandedIds] = useState<string[]>([blocks[0].id]);
    const [checkedIds, setCheckedIds] = useState<string[]>([]);
    const [isBlocksSubmitted, setIsBlocksSubmitted] = useState(false);
    const [insertIndex, setInsertIndex] = useState<number | null>(null);
    const [pickerQuery, setPickerQuery] = useState("");
    const [recentTypes, setRecentTypes] = useState<string[]>(["text"]);
    const [shouldEditAfterAdding, setShouldEditAfterAdding] = useState(true);
    const [seoForm, setSeoForm] = useState<SeoForm>(() => ({
        metaTitle: `${page.label} · Example Inc.`,
        metaDescription: "Software that lasts: content management, commerce, and analytics from Vienna.",
    }));
    const [savedSeoForm, setSavedSeoForm] = useState(seoForm);
    const [isSaving, setIsSaving] = useState(false);
    const { toasts, add: addToast, dismiss } = useToasts();
    const undoToast = useUndoToast({ addToast });
    const blockElements = useRef(new Map<string, HTMLElement>());
    const previewElements = useRef(new Map<string, HTMLElement>());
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
    // A hidden block is never live, so it may stay incomplete
    const blockErrors = new Map(blocks.filter((block) => block.visible).map((block) => [block.id, getBlockErrors(block)]));
    const invalidBlocks = blocks.filter((block) => {
        const errors = blockErrors.get(block.id);
        return errors != null && firstBlockError(errors) != null;
    });
    const stageImage = blocks.find((block) => block.type === "stage" && block.visible)?.imageId;
    const hasCheckedBlocks = checkedIds.length > 0;

    useEffect(() => {
        if (selectedId == null) {
            return;
        }
        blockElements.current.get(selectedId)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
        previewElements.current.get(selectedId)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }, [selectedId]);

    // The settings go into the page tree with the editor's Save, like the blocks, so the page has one save state
    function save() {
        const hasInvalidSettings =
            hasSettingsChanges &&
            hasPageSettingsErrors(getPageSettingsErrors(settingsForm, { isSubmitted: true, isPathTaken, redirectedPaths, isHomePage }));
        if (hasInvalidSettings) {
            setIsSettingsSubmitted(true);
        }
        if (invalidBlocks.length > 0) {
            setIsBlocksSubmitted(true);
            setTab("blocks");
            selectBlock(invalidBlocks[0].id);
            undoToast.block(
                invalidBlocks.length === 1
                    ? "A block contains errors · nothing saved"
                    : `${invalidBlocks.length} blocks contain errors · nothing saved`,
            );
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

    function updateBlock(updated: PageBlock) {
        setBlocks((current) => current.map((block) => (block.id === updated.id ? updated : block)));
    }

    function setExpanded(id: string, expanded: boolean) {
        setExpandedIds((current) =>
            expanded ? [...current.filter((expandedId) => expandedId !== id), id] : current.filter((expandedId) => expandedId !== id),
        );
    }

    function selectBlock(id: string) {
        setSelectedId(id);
        setExpanded(id, true);
        setTab("blocks");
    }

    function addBlock(type: PageBlockType, index: number) {
        const block = createBlock(type);
        setBlocks((current) => [...current.slice(0, index), block, ...current.slice(index)]);
        setRecentTypes((current) => [type, ...current.filter((recent) => recent !== type)].slice(0, 3));
        setSelectedId(block.id);
        setExpanded(block.id, shouldEditAfterAdding);
        setInsertIndex(null);
        setPickerQuery("");
    }

    function duplicateBlocks(ids: string[]) {
        const copies = new Map(blocks.filter((block) => ids.includes(block.id)).map((block) => [block.id, duplicateBlock(block)]));
        setBlocks((current) =>
            current.flatMap((block) => {
                const copy = copies.get(block.id);
                return copy != null ? [block, copy] : [block];
            }),
        );
        const lastCopy = [...copies.values()].at(-1);
        if (lastCopy != null) {
            setSelectedId(lastCopy.id);
        }
        addToast({ message: copies.size === 1 ? "Block duplicated" : `${copies.size} blocks duplicated`, icon: <Icon name="duplicate" /> });
    }

    function deleteBlocks(ids: string[]) {
        const removed = blocks.flatMap((block, index) => (ids.includes(block.id) ? [{ block, index }] : []));
        const [onlyRemoved] = removed;
        undoToast.perform({
            run: () => {
                setBlocks((current) => current.filter((block) => !ids.includes(block.id)));
                setCheckedIds((current) => current.filter((id) => !ids.includes(id)));
                if (selectedId != null && ids.includes(selectedId)) {
                    setSelectedId(null);
                }
            },
            undo: () => setBlocks((current) => restoreBlocks(current, removed)),
            message: removed.length === 1 ? `“${blockTitle(onlyRemoved.block)}” deleted` : `${removed.length} blocks deleted`,
            undoneMessage: removed.length === 1 ? `“${blockTitle(onlyRemoved.block)}” restored` : `${removed.length} blocks restored`,
            icon: <Icon name="trash" />,
        });
    }

    function setVisibility(ids: string[], visible: boolean) {
        setBlocks((current) => current.map((block) => (ids.includes(block.id) ? { ...block, visible } : block)));
    }

    function trackElement(elements: Map<string, HTMLElement>, id: string) {
        return (element: HTMLElement | null) => {
            if (element != null) {
                elements.set(id, element);
            } else {
                elements.delete(id);
            }
        };
    }

    return (
        <PageTypeShell currentId="page-tree">
            <EditLayout
                variant="page"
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
                    <SampleSite url={`example.com${page.path ?? ""}`} image={findImage(stageImage ?? null)?.src}>
                        {blocks
                            .filter((block) => block.visible)
                            .map((block) => (
                                <div key={block.id} ref={trackElement(previewElements.current, block.id)}>
                                    <PreviewBlock block={block} selected={selectedId === block.id} onSelect={() => selectBlock(block.id)} />
                                </div>
                            ))}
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
                                    <BlockList
                                        aria-label="Blocks"
                                        header={
                                            <BlockListHeader
                                                count={blocks.length}
                                                selectedCount={checkedIds.length}
                                                onSelectAllChange={(selected) => setCheckedIds(selected ? blocks.map((block) => block.id) : [])}
                                                actions={
                                                    <>
                                                        <BulkAction
                                                            label="Show selected"
                                                            icon={<Icon name="eye" />}
                                                            disabled={!hasCheckedBlocks}
                                                            onClick={() => setVisibility(checkedIds, true)}
                                                        />
                                                        <BulkAction
                                                            label="Hide selected"
                                                            icon={<Icon name="eye-off" />}
                                                            disabled={!hasCheckedBlocks}
                                                            onClick={() => setVisibility(checkedIds, false)}
                                                        />
                                                        <BulkAction
                                                            label="Duplicate selected"
                                                            icon={<Icon name="duplicate" />}
                                                            disabled={!hasCheckedBlocks}
                                                            onClick={() => duplicateBlocks(checkedIds)}
                                                        />
                                                        <BulkAction
                                                            label="Delete selected"
                                                            icon={<Icon name="trash" />}
                                                            disabled={!hasCheckedBlocks}
                                                            onClick={() => deleteBlocks(checkedIds)}
                                                        />
                                                    </>
                                                }
                                            />
                                        }
                                        onReorder={(fromIndex, toIndex) => {
                                            setBlocks((current) => {
                                                const next = [...current];
                                                const [moved] = next.splice(fromIndex, 1);
                                                next.splice(toIndex, 0, moved);
                                                return next;
                                            });
                                        }}
                                        onAdd={setInsertIndex}
                                    >
                                        {blocks.map((block) => {
                                            const errors = blockErrors.get(block.id) ?? { teaserTitles: {} };
                                            const error = firstBlockError(errors);
                                            return (
                                                <Block
                                                    key={block.id}
                                                    ref={trackElement(blockElements.current, block.id)}
                                                    title={blockTitle(block)}
                                                    summary={blockSummary(block)}
                                                    icon={blockTypes[block.type].icon}
                                                    selected={selectedId === block.id}
                                                    onSelect={() => selectBlock(block.id)}
                                                    expanded={expandedIds.includes(block.id)}
                                                    onExpandedChange={(expanded) => setExpanded(block.id, expanded)}
                                                    visible={block.visible}
                                                    onVisibleChange={(visible) => setVisibility([block.id], visible)}
                                                    invalid={isBlocksSubmitted && error != null}
                                                    invalidReason={error}
                                                    checked={checkedIds.includes(block.id)}
                                                    onCheckedChange={(checked) =>
                                                        setCheckedIds((current) =>
                                                            checked ? [...current, block.id] : current.filter((id) => id !== block.id),
                                                        )
                                                    }
                                                    actions={
                                                        <BlockMenu
                                                            onDuplicate={() => duplicateBlocks([block.id])}
                                                            onDelete={() => deleteBlocks([block.id])}
                                                        />
                                                    }
                                                >
                                                    <PageBlockFields
                                                        block={block}
                                                        onChange={updateBlock}
                                                        errors={errors}
                                                        showErrors={isBlocksSubmitted}
                                                    />
                                                </Block>
                                            );
                                        })}
                                    </BlockList>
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
            </EditLayout>
            <Drawer
                open={insertIndex != null}
                onOpenChange={(open) => {
                    if (!open) {
                        setInsertIndex(null);
                        setPickerQuery("");
                    }
                }}
                title="Add block"
            >
                <BlockPicker
                    items={blockPickerItems}
                    categories={blockCategories}
                    recent={recentTypes}
                    query={pickerQuery}
                    onQueryChange={setPickerQuery}
                    onSelect={(type) => {
                        if (isPageBlockType(type)) {
                            addBlock(type, insertIndex ?? blocks.length);
                        }
                    }}
                >
                    <Checkbox checked={shouldEditAfterAdding} onChange={setShouldEditAfterAdding}>
                        Edit after adding
                    </Checkbox>
                    <p className={styles.insertionHint}>{insertionHint(blocks, insertIndex ?? blocks.length)}</p>
                </BlockPicker>
            </Drawer>
            <ToastViewport toasts={toasts} onDismiss={dismiss} />
        </PageTypeShell>
    );
}
