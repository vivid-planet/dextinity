import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRef, useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { PageTypeShell } from "../../../storybook/pageTypes/PageTypeShell";
import { PatternLegend, PatternPage, PatternRules, PatternSection, PatternUses } from "../../../storybook/patterns/PatternPage";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { Block } from "../../blockList/Block";
import { BlockList } from "../../blockList/BlockList";
import { Button } from "../../button/Button";
import { DevicePreview, type DevicePreviewDevice } from "../../devicePreview/DevicePreview";
import { Field } from "../../field/Field";
import { Icon } from "../../icon/Icon";
import { IconButton } from "../../iconButton/IconButton";
import { Input } from "../../input/Input";
import { useKeyboardShortcut } from "../../keyboardShortcut/useKeyboardShortcut";
import { KeyValueList } from "../../keyValueList/KeyValueList";
import { Menu } from "../../menu/Menu";
import { MenuItem } from "../../menu/MenuItem";
import { PageHeader, type PageHeaderAction } from "../../pageHeader/PageHeader";
import { Panel } from "../../panel/Panel";
import { SaveState, type SaveStateValue } from "../../saveState/SaveState";
import { SegmentedControl } from "../../segmentedControl/SegmentedControl";
import { Select } from "../../select/Select";
import { StatusIndicator } from "../../statusIndicator/StatusIndicator";
import { Switch } from "../../switch/Switch";
import { Tabs } from "../../tabs/Tabs";
import { Textarea } from "../../textarea/Textarea";
import { ToastViewport } from "../../toast/ToastViewport";
import { useToasts } from "../../toast/useToasts";
import { useUndoToast } from "../../undoToast/useUndoToast";
import { EditLayout, type EditLayoutProps } from "../EditLayout";
import styles from "./EditLayout.stories.module.scss";
import pageStyles from "./pageDetail.module.scss";
import { BlockNavigator, BlockNavigatorTools, type FinderScope } from "./pageDetailNavigator";
import { initialSeoForm, PageSeoFields, structuredDataError } from "./pageDetailSeo";
import {
    AddBlockDrawer,
    type BlockEditorActions,
    blockError,
    BlockFields,
    BlockLevelList,
    type BlockPlace,
    copyBlocks,
    createBlock,
    findPath,
    flattenBlocks,
    initialPageBlocks,
    insertCopies,
    moveBlock,
    outline,
    PagePreview,
    removeBlocks,
    restoreBlocks,
    type SampleBlock,
    updateBlocks,
    updateList,
} from "./pageDetailStoryParts";

type Variant = NonNullable<EditLayoutProps["variant"]>;
type Pane = NonNullable<EditLayoutProps["pane"]>;

function SampleSite() {
    return (
        <div className={styles.site}>
            <header className={styles.siteHeader}>
                <span className={styles.siteLogo}>Example Inc.</span>
                <nav className={styles.siteNav}>
                    <span>Jobs</span>
                    <span>Company</span>
                    <span>Contact</span>
                </nav>
            </header>
            <div className={styles.siteStage} />
            <main className={styles.siteMain}>
                <h1>Senior UX Designer</h1>
                <p>Vienna · Full-time · from € 58,000 gross per year</p>
                <p>You shape the interfaces of our products, from the first sketch to the finished component in the design system.</p>
            </main>
        </div>
    );
}

function Preview() {
    const [device, setDevice] = useState<DevicePreviewDevice>("responsive");
    return (
        <DevicePreview url="example.com/careers/senior-ux-designer" device={device} onDeviceChange={setDevice}>
            <SampleSite />
        </DevicePreview>
    );
}

const jobAdBlocks = [
    { id: "tasks", title: "Tasks", summary: "List · 4 items", icon: <Icon name="list" /> },
    { id: "benefits", title: "Benefits", summary: "Tags · 5", icon: <Icon name="magic-wand" /> },
    { id: "contact", title: "Contact", summary: "Contact person", icon: <Icon name="user" /> },
];

function Blocks({ blocks, label }: { blocks: typeof jobAdBlocks; label: string }) {
    const [order, setOrder] = useState(blocks);
    const [selectedId, setSelectedId] = useState(blocks[0].id);
    const [hiddenIds, setHiddenIds] = useState<string[]>([]);
    return (
        <BlockList
            aria-label={label}
            onReorder={(fromIndex, toIndex) =>
                setOrder((current) => {
                    const next = [...current];
                    const [moved] = next.splice(fromIndex, 1);
                    next.splice(toIndex, 0, moved);
                    return next;
                })
            }
            onAdd={() => undefined}
        >
            {order.map((block) => (
                <Block
                    key={block.id}
                    title={block.title}
                    summary={block.summary}
                    icon={block.icon}
                    selected={selectedId === block.id}
                    onSelect={() => setSelectedId(block.id)}
                    visible={!hiddenIds.includes(block.id)}
                    onVisibleChange={(visible) => setHiddenIds((ids) => (visible ? ids.filter((id) => id !== block.id) : [...ids, block.id]))}
                />
            ))}
        </BlockList>
    );
}

function JobAdFields() {
    const [title, setTitle] = useState("Senior UX Designer");
    const [location, setLocation] = useState<string | null>("vienna");
    const [salary, setSalary] = useState("58,000");
    const [teaser, setTeaser] = useState("You shape the interfaces of our products, from the first sketch to the finished component.");
    return (
        <div className={styles.sections}>
            <section className={styles.section}>
                <div className={styles.sectionHead}>
                    <h3>Basics</h3>
                    <p>These details appear in the list and on job boards.</p>
                </div>
                <div className={styles.fields}>
                    <Field className={styles.full} label="Title" required description="Use gender-inclusive wording.">
                        <Input name="title" value={title} onChange={(event) => setTitle(event.target.value)} />
                    </Field>
                    <Field label="Location">
                        <Select
                            name="location"
                            value={location}
                            onChange={setLocation}
                            options={[
                                { value: "vienna", label: "Vienna" },
                                { value: "graz", label: "Graz" },
                                { value: "remote", label: "Remote" },
                            ]}
                        />
                    </Field>
                    <Field label="Salary from" suffix="€ gross / year" description="Required in Austria.">
                        <Input name="salary" value={salary} onChange={(event) => setSalary(event.target.value)} />
                    </Field>
                </div>
            </section>
            <section className={styles.section}>
                <div className={styles.sectionHead}>
                    <h3>Description</h3>
                </div>
                <Field label="Teaser">
                    <Textarea name="teaser" rows={3} value={teaser} onChange={(event) => setTeaser(event.target.value)} showCount maxLength={200} />
                </Field>
            </section>
        </div>
    );
}

interface SettingsForm {
    name: string;
    path: string;
    template: string | null;
    isInMenu: boolean;
}

const initialSettingsForm: SettingsForm = { name: "Careers", path: "careers", template: "content", isInMenu: true };

/** The blocks with undo and redo. Typing into one field is one step, not one per key. */
function useBlockHistory() {
    const [history, setHistory] = useState({ blocks: initialPageBlocks, past: [] as SampleBlock[][], future: [] as SampleBlock[][], lastKey: "" });
    return {
        blocks: history.blocks,
        canUndo: history.past.length > 0,
        canRedo: history.future.length > 0,
        change: (update: (blocks: SampleBlock[]) => SampleBlock[], key = "") =>
            setHistory((current) => ({
                blocks: update(current.blocks),
                past: key !== "" && key === current.lastKey ? current.past : [...current.past, current.blocks],
                future: [],
                lastKey: key,
            })),
        endStep: () => setHistory((current) => ({ ...current, lastKey: "" })),
        undo: () =>
            setHistory((current) =>
                current.past.length === 0
                    ? current
                    : {
                          blocks: current.past[current.past.length - 1],
                          past: current.past.slice(0, -1),
                          future: [current.blocks, ...current.future],
                          lastKey: "",
                      },
            ),
        redo: () =>
            setHistory((current) =>
                current.future.length === 0
                    ? current
                    : { blocks: current.future[0], past: [...current.past, current.blocks], future: current.future.slice(1), lastKey: "" },
            ),
    };
}

/**
 * The page detail: the blocks, SEO and settings of a page in one editor with one save state, next to a preview that follows every change.
 */
function PageDetail({ loading, stickyHeader, initialPane = "editor" }: { loading?: boolean; stickyHeader?: boolean; initialPane?: Pane }) {
    const [pane, setPane] = useState<Pane>(initialPane);
    const [tab, setTab] = useState("blocks");
    const [panelWidth, setPanelWidth] = useState<number>();
    const history = useBlockHistory();
    const { blocks } = history;
    const [savedBlocks, setSavedBlocks] = useState(blocks);
    const [seoForm, setSeoForm] = useState(initialSeoForm);
    const [savedSeoForm, setSavedSeoForm] = useState(seoForm);
    const [settingsForm, setSettingsForm] = useState(initialSettingsForm);
    const [savedSettingsForm, setSavedSettingsForm] = useState(settingsForm);
    const [isSaving, setIsSaving] = useState(false);
    const [showErrors, setShowErrors] = useState(false);
    const [openId, setOpenId] = useState<string | null>(null);
    const [hoveredId, setHoveredId] = useState<string | null>(null);
    const [addTarget, setAddTarget] = useState<{ parentId: string | null; index: number } | null>(null);
    const [isFinderOpen, setIsFinderOpen] = useState(false);
    const [finderScope, setFinderScope] = useState<FinderScope | null>(null);
    const openBlockRef = useRef<HTMLDivElement>(null);
    const [isOptionsMenuOpen, setIsOptionsMenuOpen] = useState(false);
    const { toasts, add: addToast, dismiss } = useToasts();
    const undoToast = useUndoToast({ addToast });
    const isDirty = blocks !== savedBlocks || seoForm !== savedSeoForm || settingsForm !== savedSettingsForm;
    const saveState: SaveStateValue = isSaving ? "saving" : isDirty ? "dirty" : "saved";
    const openPath = openId != null ? (findPath(blocks, openId) ?? []) : [];
    const openBlock = openPath.at(-1);
    const openParent = openPath.at(-2);
    const openSiblings = openParent != null ? (openParent.children ?? []) : blocks;
    const openIndex = openBlock != null ? openSiblings.findIndex((block) => block.id === openBlock.id) : -1;
    const openPlace: BlockPlace = {
        parentId: openParent?.id ?? null,
        index: openIndex,
        count: openSiblings.length,
        previousId: openSiblings[openIndex - 1]?.id,
        nextId: openSiblings[openIndex + 1]?.id,
    };
    const entries = outline(blocks);
    const hoveredIds = hoveredId != null ? (findPath(blocks, hoveredId) ?? []).map((block) => block.id) : [];

    function open(id: string | null) {
        setOpenId(id);
        setTab("blocks");
    }

    function save() {
        const invalid = flattenBlocks(blocks).filter((block) => blockError(block) != null);
        if (invalid.length > 0) {
            setShowErrors(true);
            open(invalid[0].id);
            setPane("editor");
            undoToast.block(
                invalid.length === 1 ? "A block contains errors · nothing saved" : `${invalid.length} blocks contain errors · nothing saved`,
            );
            return;
        }
        if (structuredDataError(seoForm.structuredData) != null) {
            setTab("seo");
            setPane("editor");
            undoToast.block("The structured data is not valid JSON · nothing saved");
            return;
        }
        setSavedBlocks(blocks);
        // Typing on in the same field after saving is a new step, so undo returns to the saved page
        history.endStep();
        setSavedSeoForm(seoForm);
        setSavedSettingsForm(settingsForm);
        setIsSaving(true);
        window.setTimeout(() => setIsSaving(false), 800);
        addToast({ message: "Saved · the changes are live", icon: <Icon name="check" /> });
    }

    useKeyboardShortcut("mod+s", () => {
        if (isDirty) {
            save();
        }
    });
    // The history holds only the blocks, so in the other tabs and in the finder the shortcuts keep the undo of the text field
    const isEditingBlocks = tab === "blocks" && !isFinderOpen;
    useKeyboardShortcut("mod+z", history.undo, { enabled: isEditingBlocks && history.canUndo });
    useKeyboardShortcut("mod+shift+z", history.redo, { enabled: isEditingBlocks && history.canRedo });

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
            <MenuItem label="Undo" icon={<Icon name="undo" />} keyboardShortcut="mod+z" disabled={!history.canUndo} onClick={history.undo} />
            <MenuItem label="Redo" icon={<Icon name="redo" />} keyboardShortcut="mod+shift+z" disabled={!history.canRedo} onClick={history.redo} />
        </Menu>
    );

    function listOf(parentId: string | null) {
        return parentId == null ? blocks : (findPath(blocks, parentId)?.at(-1)?.children ?? []);
    }

    const actions: BlockEditorActions = {
        open,
        add: (parentId, index) => setAddTarget({ parentId, index }),
        move: (parentId, fromIndex, toIndex) =>
            history.change((current) => updateList(current, parentId, (list) => moveBlock(list, fromIndex, toIndex))),
        // The toast's Undo reverses only its own action, since the page may have changed again while the toast is shown
        duplicate: (parentId, ids) => {
            const copies = copyBlocks(listOf(parentId), ids);
            const copyIds = [...copies.values()].map((block) => block.id);
            undoToast.perform({
                run: () => history.change((current) => updateList(current, parentId, (list) => insertCopies(list, copies))),
                undo: () => history.change((current) => updateList(current, parentId, (list) => removeBlocks(list, copyIds))),
                message: ids.length === 1 ? "Block duplicated" : `${ids.length} blocks duplicated`,
                icon: <Icon name="duplicate" />,
            });
        },
        remove: (parentId, ids) => {
            const previousList = listOf(parentId);
            undoToast.perform({
                run: () => history.change((current) => updateList(current, parentId, (list) => removeBlocks(list, ids))),
                undo: () => history.change((current) => updateList(current, parentId, (list) => restoreBlocks(list, previousList, ids))),
                message: ids.length === 1 ? "Block deleted" : `${ids.length} blocks deleted`,
                undoneMessage: ids.length === 1 ? "Block restored" : `${ids.length} blocks restored`,
                icon: <Icon name="trash" />,
            });
        },
        setVisible: (ids, visible) => history.change((current) => updateBlocks(current, ids, (block) => ({ ...block, visible }))),
        changeField: (id, key, value) =>
            history.change(
                (current) => updateBlocks(current, [id], (block) => ({ ...block, fields: { ...block.fields, [key]: value } })),
                `${id}:${key}`,
            ),
        hover: setHoveredId,
    };

    const layout = (
        <EditLayout
            variant="page"
            loading={loading}
            stickyHeader={stickyHeader}
            panelWidth={panelWidth}
            onPanelWidthChange={setPanelWidth}
            header={
                <PageHeader
                    variant="compact"
                    back={{ label: "Back to the page tree", href: "#page-tree" }}
                    eyebrow="Page · Austria · German"
                    title={settingsForm.name}
                    status={<StatusIndicator status="published" />}
                    subtitle={
                        <span className={styles.metaLine}>
                            <span>/{settingsForm.path}</span>
                            <span>Last saved by Anna Klein</span>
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
                        tooltip: "Save and put the changes live",
                    }}
                />
            }
            preview={
                <PagePreview
                    blocks={blocks}
                    url={`example.com/${settingsForm.path}`}
                    openPathIds={openPath.map((block) => block.id)}
                    hoveredId={hoveredId}
                    onSelect={(id) => {
                        open(id);
                        setPane("editor");
                    }}
                    onHover={setHoveredId}
                />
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
                            panel: (
                                <div className={pageStyles.blockLevel}>
                                    <BlockNavigator
                                        entries={entries}
                                        showErrors={showErrors}
                                        openPath={openPath}
                                        onOpen={open}
                                        onHover={setHoveredId}
                                        isOpen={isFinderOpen}
                                        onOpenChange={(isOpen) => {
                                            setIsFinderOpen(isOpen);
                                            if (isOpen) {
                                                setPane("editor");
                                            }
                                        }}
                                        scope={finderScope}
                                        onScopeChange={setFinderScope}
                                        openBlockRef={openBlockRef}
                                    />
                                    {openBlock == null ? (
                                        <BlockLevelList
                                            parentId={null}
                                            blocks={blocks}
                                            label="Blocks"
                                            noun="block"
                                            hoveredIds={hoveredIds}
                                            showErrors={showErrors}
                                            actions={actions}
                                            tools={
                                                <BlockNavigatorTools
                                                    entries={entries}
                                                    showErrors={showErrors}
                                                    onOpenFinder={(scope) => {
                                                        setFinderScope(scope);
                                                        setIsFinderOpen(true);
                                                    }}
                                                    menu={optionsMenu}
                                                />
                                            }
                                        />
                                    ) : (
                                        <BlockFields
                                            key={openBlock.id}
                                            rootRef={openBlockRef}
                                            block={openBlock}
                                            place={openPlace}
                                            isHiddenByParent={openPath.slice(0, -1).some((block) => !block.visible)}
                                            hoveredIds={hoveredIds}
                                            showErrors={showErrors}
                                            actions={actions}
                                        />
                                    )}
                                </div>
                            ),
                        },
                        {
                            value: "seo",
                            label: "SEO",
                            panel: <PageSeoFields page={{ name: settingsForm.name, path: settingsForm.path }} form={seoForm} onChange={setSeoForm} />,
                        },
                        {
                            value: "settings",
                            label: "Settings",
                            panel: (
                                <div className={pageStyles.tabFields}>
                                    <Field label="Name" required description="The title in the page tree and in the navigation.">
                                        <Input
                                            name="name"
                                            value={settingsForm.name}
                                            onChange={(event) => setSettingsForm({ ...settingsForm, name: event.target.value })}
                                        />
                                    </Field>
                                    <Field label="URL path" prefix="example.com/" description="Changing it adds a redirect from the old path.">
                                        <Input
                                            name="path"
                                            value={settingsForm.path}
                                            onChange={(event) => setSettingsForm({ ...settingsForm, path: event.target.value })}
                                        />
                                    </Field>
                                    <Field label="Template">
                                        <Select
                                            name="template"
                                            value={settingsForm.template}
                                            onChange={(template) => setSettingsForm({ ...settingsForm, template })}
                                            options={[
                                                { value: "content", label: "Content page" },
                                                { value: "overview", label: "Overview" },
                                                { value: "form", label: "Form" },
                                            ]}
                                        />
                                    </Field>
                                    <Switch checked={settingsForm.isInMenu} onChange={(isInMenu) => setSettingsForm({ ...settingsForm, isInMenu })}>
                                        Show in the main navigation
                                    </Switch>
                                </div>
                            ),
                        },
                    ]}
                />
            </Panel>
        </EditLayout>
    );
    return (
        <PageTypeShell currentId="page-tree">
            {layout}
            <AddBlockDrawer
                target={addTarget}
                blocks={blocks}
                onClose={() => setAddTarget(null)}
                onSelect={(type) => {
                    if (addTarget != null) {
                        const block = createBlock(type);
                        history.change((current) =>
                            updateList(current, addTarget.parentId, (list) => [
                                ...list.slice(0, addTarget.index),
                                block,
                                ...list.slice(addTarget.index),
                            ]),
                        );
                        open(block.id);
                    }
                    setAddTarget(null);
                }}
            />
            <ToastViewport toasts={toasts} onDismiss={dismiss} />
        </PageTypeShell>
    );
}

function FormEditor({ withBlocks }: { withBlocks: boolean }) {
    const [tab, setTab] = useState("content");
    const content = (
        <div className={styles.sections}>
            <JobAdFields />
            {withBlocks && (
                <section className={styles.section}>
                    <div className={styles.sectionHead}>
                        <h3>Blocks</h3>
                        <p>Drag to reorder. Each block collapses.</p>
                    </div>
                    <Blocks blocks={jobAdBlocks} label="Job ad blocks" />
                </section>
            )}
        </div>
    );
    return (
        <Panel>
            <Tabs
                aria-label="Editor"
                value={tab}
                onChange={setTab}
                items={[
                    { value: "content", label: "Content", panel: content },
                    { value: "seo", label: "SEO", panel: <p className={styles.muted}>Meta title, description, and the search result preview.</p> },
                    { value: "settings", label: "Settings", panel: <p className={styles.muted}>Job boards, application form, highlight.</p> },
                ]}
            />
        </Panel>
    );
}

function StatusAside() {
    const [published, setPublished] = useState(true);
    return (
        <>
            <Panel title="Status">
                <div className={styles.asideBody}>
                    <Switch
                        checked={published}
                        onChange={setPublished}
                        description={published ? "Saving puts the change live right away." : "Only visible in the admin until you publish."}
                    >
                        Published
                    </Switch>
                    <KeyValueList
                        items={[
                            { key: "Current", value: <StatusIndicator status={published ? "published" : "unpublished"} /> },
                            { key: "Scope", value: "Austria · German" },
                            { key: "Created", value: "02.10.2026" },
                            { key: "Saved", value: "12 min ago" },
                        ]}
                    />
                </div>
            </Panel>
            <Panel title="Archive or delete" description="Archived, it stays in the admin.">
                <div className={styles.dangerActions}>
                    <Button variant="outlined" color="secondary" size="small" startIcon={<Icon name="archive" />}>
                        Archive
                    </Button>
                    <Button variant="outlined" color="error" size="small" startIcon={<Icon name="trash" />}>
                        Delete
                    </Button>
                </div>
            </Panel>
        </>
    );
}

const editSecondaryActions: PageHeaderAction[] = [
    { label: "Preview", icon: <Icon name="eye" /> },
    { label: "Duplicate", icon: <Icon name="copy" /> },
    { label: "Delete …", icon: <Icon name="trash" />, color: "error", separatorBefore: true },
];

function EditHeader({ compact }: { compact: boolean }) {
    return (
        <PageHeader
            variant={compact ? "compact" : "default"}
            back={{ label: "Back to job ads", href: "#job-ads" }}
            eyebrow="Job ad · Austria · German"
            title="Senior UX Designer"
            status={<StatusIndicator status="published" />}
            subtitle={
                <span className={styles.metaLine}>
                    <span>JOB-041</span>
                    <span>Last saved by Anna Klein</span>
                </span>
            }
            actionStatus={<SaveState state="dirty" />}
            secondaryActions={editSecondaryActions}
            primaryAction={{ label: "Save", icon: <Icon name="check" />, keyboardShortcut: "mod+s" }}
        />
    );
}

function EditPage({
    variant,
    pane: initialPane,
    loading = false,
    stickyHeader,
}: {
    variant: Variant;
    pane?: Pane;
    loading?: boolean;
    stickyHeader?: boolean;
}) {
    const [pane, setPane] = useState<Pane>(initialPane ?? "editor");
    if (variant === "page") {
        return <PageDetail initialPane={initialPane} loading={loading} stickyHeader={stickyHeader} />;
    }
    const layout = (
        <EditLayout
            variant={variant}
            header={<EditHeader compact={variant !== "form"} />}
            preview={<Preview />}
            aside={<StatusAside />}
            asideLabel="Status"
            pane={pane}
            loading={loading}
            stickyHeader={stickyHeader}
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
            <FormEditor withBlocks={variant === "formWithBlocks"} />
        </EditLayout>
    );
    return <PageTypeShell currentId="job-ads">{layout}</PageTypeShell>;
}

function Wireframe({ label, variant, regions }: { label: string; variant: Variant; regions: [string, string, string][] }) {
    return (
        <figure className={styles.wireframe}>
            <div className={styles.wireframeFrame} data-variant={variant}>
                {regions.map(([area, number, text]) => (
                    <div key={area} className={styles.wireframeRegion} data-area={area}>
                        <span className={styles.wireframeNumber}>{number}</span>
                        {text}
                    </div>
                ))}
            </div>
            <figcaption>{label}</figcaption>
        </figure>
    );
}

const meta = {
    component: EditLayout,
    title: "Page types/Page detail",
    decorators: [themeDecorator],
    parameters: {
        layout: "fullscreen",
        docs: {
            description: {
                component:
                    "The detail of a page: the preview on the left, the editor with the tabs Blocks, SEO, and Settings on the right, and one save state for all three. The page header leads back to the page tree and holds the save state and “Save”; the top bar stays the same as on every page. `EditLayout` also lays out structured content, such as a job ad, in one of three form variants, shown at the end.",
            },
            story: { inline: false, height: "960px" },
        },
    },
    args: {
        header: null,
        children: null,
    },
    argTypes: {
        variant: { control: "select", options: ["page", "form", "formWithPreview", "formWithBlocks"] },
        pane: { control: "radio", options: ["editor", "preview"] },
        loading: { control: "boolean" },
        stickyHeader: { control: "boolean" },
        asideLabel: { control: "text" },
        header: { control: false },
        children: { control: false },
        preview: { control: false },
        aside: { control: false },
        paneSwitch: { control: false },
        panelWidth: { control: false },
        onPanelWidthChange: { control: false },
        labels: { control: false },
        className: { control: false },
        slotProps: { control: false },
    },
    render: (args) => <EditPage variant={args.variant ?? "form"} pane={args.pane} loading={args.loading} stickyHeader={args.stickyHeader} />,
} satisfies Meta<typeof EditLayout>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * The editor shows one level of blocks at a time: the page's blocks, or the open block with its nested blocks below its fields. A click
 * on a block in the list or in the preview opens it; the breadcrumbs and "Up one level" in their own row lead back. The open block's head
 * names its type and whether it is live, and holds its visibility, the previous and the next block, and its menu. Pointing at a block
 * marks it in both places. Saving checks the blocks first: with an error, nothing is saved, and the first block with an error opens.
 *
 * **Rules**
 *
 * - Do: saving is the only primary action, for the blocks, SEO, and settings together; panel and preview stay in sync.
 * - Don't: put the preview on the right of a page; save part of a page on its own.
 */
export const Default: Story = {
    args: { variant: "page" },
    play: async ({ canvas }) => {
        const save = canvas.getByRole("button", { name: "Save" });
        await expect(save).toBeDisabled();

        await userEvent.click(canvas.getByRole("heading", { name: "Why us" }));
        await expect(canvas.getByRole("navigation", { name: "Open block" })).toHaveTextContent("Why us");
        const heading = canvas.getByRole("textbox", { name: "Heading" });
        await expect(heading).toHaveValue("Why us");
        await expect(canvas.getByRole("button", { name: "Previous block" })).toBeEnabled();
        await userEvent.type(heading, " – and why now");
        await expect(save).toBeEnabled();

        await userEvent.click(canvas.getByRole("button", { name: "Up one level" }));
        await expect(canvas.getByRole("list", { name: "Blocks" })).toBeVisible();

        await userEvent.click(save);
        const link = await canvas.findByRole("textbox", { name: "Link" });
        await expect(link).toHaveAttribute("aria-invalid", "true");
        await userEvent.type(link, "/apply");
        await userEvent.click(save);
        await waitFor(() => expect(save).toBeDisabled());
    },
};

/**
 * A block with nested blocks, such as a teaser list, shows its fields and then its nested blocks; the breadcrumbs name each level.
 * Checked blocks get the bulk actions at the bottom of the window. Deleting shows "Undo" instead of asking first.
 */
export const NestedBlocksAndBulkActions: Story = {
    args: { variant: "page" },
    play: async ({ canvas, canvasElement }) => {
        await userEvent.click(canvas.getByRole("button", { name: /^What we offer/ }));
        await expect(canvas.getByRole("navigation", { name: "Open block" })).toHaveTextContent("What we offer");
        const teasers = canvas.getByRole("list", { name: "What we offer: Teasers" });
        await expect(teasers).toBeVisible();

        await userEvent.click(canvas.getByRole("checkbox", { name: "Select all teasers" }));
        const bulkActions = within(canvasElement.ownerDocument.body).getByRole("toolbar", { name: "Bulk actions" });
        await expect(bulkActions).toHaveTextContent("3 teasers selected");
        await userEvent.click(within(bulkActions).getByRole("button", { name: "Hide" }));

        await userEvent.click(canvas.getByRole("button", { name: "Up one level" }));
        await expect(canvas.getByRole("button", { name: "Hidden blocks: 3" })).toBeVisible();
        await expect(canvas.getByRole("button", { name: /^What we offer/ })).toHaveTextContent("3 hidden inside");
    },
};

/**
 * The finder jumps to any block on the page: `/` or the search button beside the checkbox opens it. Without a search, it lists the
 * page as an outline, with the hidden blocks and, after saving was tried, the blocks with errors first. Their counts beside the
 * search button open the finder with only these blocks. Typing finds blocks on all levels; Enter opens the chosen one, with the blocks it is in in the breadcrumbs.
 */
export const FindABlock: Story = {
    args: { variant: "page" },
    play: async ({ canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Find a block" }));
        const finder = canvas.getByRole("combobox", { name: "Find a block" });
        await expect(finder).toHaveFocus();
        await expect(canvas.getByRole("listbox", { name: "Blocks on this page" })).toHaveTextContent("Hidden blocks");

        await userEvent.type(finder, "remote");
        await expect(canvas.getByRole("option", { name: /Remote days/ })).toHaveAttribute("aria-selected", "true");
        await userEvent.keyboard("{Enter}");

        await expect(canvas.getByRole("navigation", { name: "Open block" })).toHaveTextContent("What we offer");
        await expect(canvas.getByRole("navigation", { name: "Open block" })).toHaveTextContent("Remote days");
        await expect(canvas.getByText("Hidden, not live")).toBeVisible();
        await userEvent.click(canvas.getByRole("button", { name: "Hide" }));
        await expect(canvas.getByText("Visible")).toBeVisible();
    },
};

/**
 * The preview shows hidden blocks faded, and highlights spaces and anchors, which the website doesn't show. The toggles in the preview's
 * bar take either out, to judge the page as it looks live.
 */
export const PreviewToggles: Story = {
    args: { variant: "page" },
    play: async ({ canvas, canvasElement }) => {
        const hiddenTeaser = () => canvasElement.querySelector("[data-block-type='teaser'][data-hidden]");
        const anchor = () => canvasElement.querySelector("[data-block-type='anchor']");
        await expect(hiddenTeaser()).not.toBeNull();
        await expect(anchor()).not.toBeNull();

        const onlyVisible = canvas.getByRole("button", { name: "Show only visible blocks" });
        await userEvent.click(onlyVisible);
        await expect(onlyVisible).toHaveAttribute("aria-pressed", "true");
        await expect(hiddenTeaser()).toBeNull();

        const highlights = canvas.getByRole("button", { name: "Highlight spaces and anchors" });
        await expect(highlights).toHaveAttribute("aria-pressed", "true");
        await userEvent.click(highlights);
        await expect(highlights).toHaveAttribute("aria-pressed", "false");
        await expect(anchor()).toBeNull();
    },
};

/**
 * The SEO tab: how the page appears in search results and as a shared link, the sitemap, its addresses, and structured data. An empty
 * field falls back to another, which its placeholder and the previews show: the shared link takes the search result's title and
 * description, and the page's first image. Structured data that isn't valid JSON stops saving, like an error in a block.
 */
export const Seo: Story = {
    args: { variant: "page" },
    play: async ({ canvas }) => {
        await userEvent.click(canvas.getByRole("tab", { name: "SEO" }));
        const sharedLink = canvas.getByLabelText("Shared link preview");
        await expect(sharedLink).toHaveTextContent("Careers · Example Inc.");
        await expect(sharedLink).toHaveTextContent("careers-stage.jpg");

        const [metaTitle, socialTitle] = canvas.getAllByRole("textbox", { name: "Title" });
        await userEvent.clear(metaTitle);
        await userEvent.type(metaTitle, "Jobs in Vienna");
        await expect(canvas.getByLabelText("Search result preview")).toHaveTextContent("Jobs in Vienna");
        await expect(socialTitle).toHaveAttribute("placeholder", "Jobs in Vienna");
        await expect(sharedLink).toHaveTextContent("Jobs in Vienna");

        await userEvent.type(socialTitle, "Join us");
        await expect(sharedLink).toHaveTextContent("Join us");
        await expect(canvas.getByRole("button", { name: "Save" })).toBeEnabled();
    },
};

/**
 * The handle between the preview and the editor gives the editor more or less room: drag it, or focus it and use the arrow keys. A double
 * click restores the default width. The preview keeps its smallest width, and in narrow layouts, where the pane switch shows one pane, the
 * handle is hidden.
 */
export const ResizeEditor: Story = {
    args: { variant: "page" },
    play: async ({ canvas }) => {
        const handle = canvas.getByRole("separator", { name: "Width of the editor" });
        await waitFor(() => expect(handle).toHaveAttribute("aria-valuenow"));
        const width = Number(handle.getAttribute("aria-valuenow"));
        handle.focus();
        await userEvent.keyboard("{ArrowLeft}");
        await waitFor(() => expect(Number(handle.getAttribute("aria-valuenow"))).toBeGreaterThan(width));
        await userEvent.dblClick(handle);
        await waitFor(() => expect(Number(handle.getAttribute("aria-valuenow"))).toBe(width));
    },
};

/**
 * Structured content as a form: the fields in sections, with status and the danger zone in a side column. The page header leads back
 * before the title and keeps Save at the end.
 */
export const Form: Story = {
    args: { variant: "form" },
    play: async ({ canvas }) => {
        await expect(canvas.getByRole("complementary", { name: "Status" })).toBeVisible();
        const header = canvas.getByRole("heading", { level: 1, name: "Senior UX Designer" }).closest("header");
        await expect(header).toContainElement(canvas.getByRole("link", { name: "Back to job ads" }));
        await expect(header).toContainElement(canvas.getByRole("button", { name: "Save" }));
    },
};

/**
 * The fields on the left, the preview of the result on the right.
 */
export const FormWithPreview: Story = {
    args: { variant: "formWithPreview" },
};

/**
 * The preview on the left, the fields and the blocks on the right.
 */
export const FormWithBlocks: Story = {
    args: { variant: "formWithBlocks" },
};

/**
 * By default, the header with back, title, and Save stays in view below the top bar while the form scrolls, so saving is always one
 * click away; the preview and the side column stop below it.
 */
export const StickyHeader: Story = {
    args: { variant: "formWithBlocks" },
    play: async ({ canvas }) => {
        const header = canvas.getByRole("link", { name: "Back to job ads" }).closest(".dextinityEditLayout__header");
        await expect(header).not.toHaveAttribute("data-stuck");
        window.scrollTo(0, document.scrollingElement?.scrollHeight ?? 0);
        await waitFor(() => expect(header).toHaveAttribute("data-stuck"));
        await expect(canvas.getByRole("button", { name: "Save" })).toBeVisible();
        window.scrollTo(0, 0);
        await waitFor(() => expect(header).not.toHaveAttribute("data-stuck"));
    },
};

/**
 * `stickyHeader={false}` lets the header scroll with the page, e.g. for a short form that fits the viewport anyway.
 */
export const HeaderScrollsWithPage: Story = {
    args: { variant: "formWithBlocks", stickyHeader: false },
    play: async ({ canvas }) => {
        const back = canvas.getByRole("link", { name: "Back to job ads" });
        const backTop = back.getBoundingClientRect().top;
        window.scrollTo(0, 120);
        await waitFor(() => expect(back.getBoundingClientRect().top).toBeLessThan(backTop - 60));
        await expect(back.closest(".dextinityEditLayout__header")).not.toHaveAttribute("data-stuck");
        window.scrollTo(0, 0);
    },
};

/**
 * `loading` shows placeholders in the shape of the variant, e.g. the preview and the block panel of a page, while the edited item loads.
 * The header stays.
 */
export const Loading: Story = {
    args: { variant: "page", loading: true },
    play: async ({ canvasElement }) => {
        await expect(canvasElement.querySelector(".dextinityEditLayout__body")).toHaveAttribute("aria-busy", "true");
    },
};

export const LoadingForm: Story = {
    args: { variant: "form", loading: true },
};

export const LoadingFormWithBlocks: Story = {
    args: { variant: "formWithBlocks", loading: true },
};

/**
 * In narrow layouts only one pane fits: the pane switch chooses between the preview and the editor. A page keeps its preview next to
 * the editor down to a narrower width than the form variants, as long as the preview still shows a phone.
 */
export const NarrowPaneSwitch: Story = {
    args: { variant: "page" },
    parameters: { layout: "padded", docs: { story: { inline: true } } },
    render: () => (
        <div className={styles.narrow}>
            <EditPage variant="page" />
        </div>
    ),
    play: async ({ canvas }) => {
        await expect(canvas.getByRole("tab", { name: /Blocks/ })).toBeVisible();
        await userEvent.click(canvas.getByRole("radio", { name: "Preview" }));
        await expect(canvas.queryByRole("tab", { name: /Blocks/ })).toBeNull();
        await expect(canvas.getByText("example.com/careers")).toBeVisible();
    },
};

/**
 * The four variants, the regions of the page detail, and the draft's rules.
 */
export const Structure: Story = {
    parameters: { layout: "padded", docs: { story: { inline: true } } },
    render: () => (
        <PatternPage>
            <PatternSection
                title="Variants"
                description="Pages always with the preview on the left and the blocks on the right. Structured content uses one of the three form variants per content type."
            >
                <div className={styles.wireframes}>
                    <Wireframe
                        label="Page"
                        variant="page"
                        regions={[
                            ["header", "1", "Header · title · status"],
                            ["preview", "2", "Preview"],
                            ["panel", "4", "Blocks · SEO · settings"],
                        ]}
                    />
                    <Wireframe
                        label="Form"
                        variant="form"
                        regions={[
                            ["header", "1", "Header"],
                            ["panel", "5", "Fields in sections"],
                        ]}
                    />
                    <Wireframe
                        label="Form + preview"
                        variant="formWithPreview"
                        regions={[
                            ["header", "1", "Header"],
                            ["panel", "5", "Fields"],
                            ["preview", "2", "Preview"],
                        ]}
                    />
                    <Wireframe
                        label="Form + blocks"
                        variant="formWithBlocks"
                        regions={[
                            ["header", "1", "Header"],
                            ["preview", "2", "Preview"],
                            ["panel", "4", "Fields + blocks"],
                        ]}
                    />
                </div>
            </PatternSection>
            <PatternSection title="Structure">
                <PatternLegend
                    items={[
                        { title: "Header", description: "Back, title, kind · scope, status; save state and Save at the end." },
                        {
                            title: "Preview",
                            description:
                                "Device frames, responsive by default; toggles for the hidden blocks and for highlighting spaces and anchors. A click opens the block, the pointer marks it in the panel too.",
                        },
                        { title: "Resize handle", description: "Between preview and panel; drag or arrow keys, double click resets." },
                        {
                            title: "Panel",
                            description:
                                "Tabs Blocks, SEO, Settings. One level of blocks at a time, with up one level and breadcrumbs in their own row. Beside the checkbox: find a block (/), the hidden and invalid blocks, undo and redo in the menu. Checked blocks get the bulk actions.",
                        },
                        { title: "Form", description: "Fields in sections, with translate at the label." },
                    ]}
                />
            </PatternSection>
            <PatternUses pages={["Blocks & preview", "Form fields", "Loading & save state", "Menus & messages", "Modals & overlays"]} />
            <PatternRules
                dos={[
                    "Saving is the only primary action, for blocks, SEO, and settings together.",
                    "Panel and preview stay in sync.",
                    "Saving with errors saves nothing and opens the first block with an error.",
                ]}
                donts={["Preview on the right of a page.", "More than eight fields without sections."]}
            />
        </PatternPage>
    ),
};
