import { type ReactNode, useState } from "react";

import { Banner } from "../../../components/banner/Banner";
import { Block } from "../../../components/blockList/Block";
import { BlockList } from "../../../components/blockList/BlockList";
import { EditLayout, type EditLayoutProps } from "../../../components/editLayout/EditLayout";
import { Field } from "../../../components/field/Field";
import { Icon } from "../../../components/icon/Icon";
import { Input } from "../../../components/input/Input";
import { PageHeader } from "../../../components/pageHeader/PageHeader";
import { Panel } from "../../../components/panel/Panel";
import { SaveState, type SaveStateValue } from "../../../components/saveState/SaveState";
import { SegmentedControl } from "../../../components/segmentedControl/SegmentedControl";
import { Select } from "../../../components/select/Select";
import { StatusIndicator } from "../../../components/statusIndicator/StatusIndicator";
import { Tabs } from "../../../components/tabs/Tabs";
import { Textarea } from "../../../components/textarea/Textarea";
import { PageTypeShell } from "../../pageTypes/PageTypeShell";
import { landscapeImage } from "../../sampleImages";
import type { SitePage } from "./cmsData";
import styles from "./cmsPrototype.module.scss";
import { useCmsSite } from "./CmsSiteContext";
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
import { UnsavedChangesDialog } from "./UnsavedChangesDialog";
import { useCmsAccess } from "./users/CmsAccessContext";
import { ViewOnlyChip } from "./ViewOnlyChip";

type Pane = NonNullable<EditLayoutProps["pane"]>;

interface PageBlock {
    id: string;
    type: "stage" | "text" | "teasers" | "cta";
    title: string;
    text: string;
}

const blockTypes: Record<PageBlock["type"], { label: string; icon: ReactNode }> = {
    stage: { label: "Stage", icon: <Icon name="image" /> },
    text: { label: "Text", icon: <Icon name="paragraph" /> },
    teasers: { label: "Teaser list", icon: <Icon name="columns-3" /> },
    cta: { label: "Call to action", icon: <Icon name="arrow-right" /> },
};

function initialBlocks(page: SitePage): PageBlock[] {
    return [
        { id: "stage", type: "stage", title: page.label, text: "Software that lasts, made in Austria." },
        {
            id: "text",
            type: "text",
            title: `Welcome to ${page.label}`,
            text: "We build digital products that stay in use for many years. Find out what we offer and how we work.",
        },
        { id: "teasers", type: "teasers", title: "What we do", text: "Content management · Commerce · Analytics" },
        { id: "cta", type: "cta", title: "Get in touch", text: "/contact" },
    ];
}

function BlockFields({ block, onChange, readOnly = false }: { block: PageBlock; onChange: (block: PageBlock) => void; readOnly?: boolean }) {
    return (
        <div className={styles.blockFields}>
            <Field label={block.type === "cta" ? "Button label" : "Heading"} readOnly={readOnly}>
                <Input name={`${block.id}-title`} value={block.title} onChange={(event) => onChange({ ...block, title: event.target.value })} />
            </Field>
            <Field label={block.type === "cta" ? "Link" : block.type === "teasers" ? "Teasers" : "Text"} readOnly={readOnly}>
                {block.type === "cta" ? (
                    <Input name={`${block.id}-text`} value={block.text} onChange={(event) => onChange({ ...block, text: event.target.value })} />
                ) : (
                    <Textarea
                        name={`${block.id}-text`}
                        rows={3}
                        value={block.text}
                        onChange={(event) => onChange({ ...block, text: event.target.value })}
                    />
                )}
            </Field>
        </div>
    );
}

function PreviewBlock({ block, selected, onSelect }: { block: PageBlock; selected: boolean; onSelect: () => void }) {
    return (
        <button
            type="button"
            className={styles.previewBlock}
            data-selected={selected ? "" : undefined}
            onClick={onSelect}
            aria-label={`Select ${block.title}`}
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
                        {block.text.split("·").map((teaser) => (
                            <span key={teaser} className={styles.siteTeaser}>
                                {teaser.trim()}
                            </span>
                        ))}
                    </span>
                </>
            )}
            {block.type === "cta" && <span className={styles.siteButton}>{block.title}</span>}
        </button>
    );
}

function SeoFields({ page, onChange, readOnly = false }: { page: SitePage; onChange: () => void; readOnly?: boolean }) {
    const [metaTitle, setMetaTitle] = useState(`${page.label} · Example Inc.`);
    const [metaDescription, setMetaDescription] = useState("Software that lasts: content management, commerce, and analytics from Vienna.");
    return (
        <div className={styles.tabFields}>
            <Field label="Meta title" description="Shown as the title in search results." readOnly={readOnly}>
                <Input
                    name="metaTitle"
                    value={metaTitle}
                    onChange={(event) => {
                        setMetaTitle(event.target.value);
                        onChange();
                    }}
                />
            </Field>
            <Field label="Meta description" readOnly={readOnly}>
                <Textarea
                    name="metaDescription"
                    rows={3}
                    value={metaDescription}
                    onChange={(event) => {
                        setMetaDescription(event.target.value);
                        onChange();
                    }}
                    showCount
                    maxLength={160}
                />
            </Field>
            <div className={styles.searchResult} aria-label="Search result preview">
                <span className={styles.searchResultUrl}>example.com{page.path}</span>
                <span className={styles.searchResultTitle}>{metaTitle}</span>
                <span>{metaDescription}</span>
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
    readOnly = false,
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
    readOnly?: boolean;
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
            <PageSettingsFields
                form={form}
                onChange={onChange}
                parentPath={parentPath}
                errors={errors}
                isHomePage={page.path === "/"}
                readOnly={readOnly}
            />
            {form.documentType === "page" && (
                <Field label="Template" readOnly={readOnly}>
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
    const { can } = useCmsAccess();
    const canEdit = can("Page.update");
    const [pane, setPane] = useState<Pane>("editor");
    const [tab, setTab] = useState("blocks");
    const [blocks, setBlocks] = useState(() => initialBlocks(page));
    const [selectedId, setSelectedId] = useState<string | null>(blocks[0].id);
    const [hiddenIds, setHiddenIds] = useState<string[]>([]);
    const [saveState, setSaveState] = useState<SaveStateValue>("saved");
    const { pages, setPages, redirects, setRedirects } = useCmsSite();
    const [settingsForm, setSettingsForm] = useState(() => getInitialPageSettingsForm(page));
    const [hasSettingsChanges, setHasSettingsChanges] = useState(false);
    const [isSettingsSubmitted, setIsSettingsSubmitted] = useState(false);
    const isHomePage = page.path === "/";
    const settings = { ...settingsForm, name: settingsForm.name.trim(), linkTarget: settingsForm.linkTarget.trim() };
    // A page of the sample data that the scenario leaves out opens, but isn't in the page tree to save its settings into
    const isInPageTree = findInTree(pages, page.id) != null;
    const settingsChange = changePageSettings(pages, page.id, settings);
    const isPathTaken = settingsChange.takenPaths.length > 0;
    const redirectedPaths = findRedirectedPaths(redirects, settingsChange.newPaths);
    const settingsErrors = getPageSettingsErrors(settingsForm, { isSubmitted: isSettingsSubmitted, isPathTaken, redirectedPaths, isHomePage });

    function changeSettings(form: PageSettingsForm) {
        setSettingsForm(form);
        setHasSettingsChanges(true);
        setSaveState("dirty");
    }

    // The settings go into the page tree with the editor's Save, like the blocks, so the page has one save state.
    // Returns whether the page was saved
    function save() {
        if (hasSettingsChanges) {
            if (hasPageSettingsErrors(getPageSettingsErrors(settingsForm, { isSubmitted: true, isPathTaken, redirectedPaths, isHomePage }))) {
                setIsSettingsSubmitted(true);
                setTab("settings");
                return false;
            }
            setPages(settingsChange.pages);
            setRedirects(
                redirectsAfterPathChanges(redirects, settingsChange.pathChanges, "Created automatically when changing the page settings", {
                    pages: settingsChange.pages,
                    linkTargetChanges: settingsChange.linkTargetChanges,
                }),
            );
            setHasSettingsChanges(false);
        }
        setSaveState("saving");
        window.setTimeout(() => setSaveState((current) => (current === "saving" ? "saved" : current)), 800);
        return true;
    }

    function updateBlock(updated: PageBlock) {
        setBlocks((current) => current.map((block) => (block.id === updated.id ? updated : block)));
        setSaveState("dirty");
    }

    function moveBlock(fromIndex: number, toIndex: number) {
        setBlocks((current) => {
            const next = [...current];
            const [moved] = next.splice(fromIndex, 1);
            next.splice(toIndex, 0, moved);
            return next;
        });
        setSaveState("dirty");
    }

    function setBlockVisible(id: string, visible: boolean) {
        setHiddenIds((ids) => (visible ? ids.filter((hiddenId) => hiddenId !== id) : [...ids, id]));
        setSaveState("dirty");
    }

    function selectBlock(id: string) {
        setSelectedId(id);
        setTab("blocks");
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
                        actionStatus={canEdit ? <SaveState state={saveState} /> : <ViewOnlyChip />}
                        secondaryActions={[
                            { label: "Preview on the website", icon: <Icon name="external-link" /> },
                            ...(canEdit
                                ? [
                                      { label: "Duplicate", icon: <Icon name="copy" /> },
                                      { label: "Move …", icon: <Icon name="folder" /> },
                                  ]
                                : []),
                            ...(can("Page.delete")
                                ? [{ label: "Delete …", icon: <Icon name="trash" />, color: "error" as const, separatorBefore: true }]
                                : []),
                        ]}
                        primaryAction={canEdit ? { label: "Save", icon: <Icon name="check" />, onClick: save } : undefined}
                    />
                }
                preview={
                    <SampleSite url={`example.com${page.path ?? ""}`} image={landscapeImage}>
                        {blocks
                            .filter((block) => !hiddenIds.includes(block.id))
                            .map((block) => (
                                <PreviewBlock
                                    key={block.id}
                                    block={block}
                                    selected={selectedId === block.id}
                                    onSelect={() => selectBlock(block.id)}
                                />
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
                                        onReorder={canEdit ? moveBlock : undefined}
                                        onAdd={canEdit ? () => undefined : undefined}
                                    >
                                        {blocks.map((block) => (
                                            <Block
                                                key={block.id}
                                                title={block.title}
                                                summary={blockTypes[block.type].label}
                                                icon={blockTypes[block.type].icon}
                                                selected={selectedId === block.id}
                                                expanded={selectedId === block.id}
                                                onExpandedChange={(expanded) => setSelectedId(expanded ? block.id : null)}
                                                onSelect={() => setSelectedId(selectedId === block.id ? null : block.id)}
                                                visible={!hiddenIds.includes(block.id)}
                                                onVisibleChange={canEdit ? (visible) => setBlockVisible(block.id, visible) : undefined}
                                            >
                                                <BlockFields block={block} onChange={updateBlock} readOnly={!canEdit} />
                                            </Block>
                                        ))}
                                    </BlockList>
                                ),
                            },
                            {
                                value: "seo",
                                label: "SEO",
                                panel: <SeoFields page={page} onChange={() => setSaveState("dirty")} readOnly={!canEdit} />,
                            },
                            {
                                value: "settings",
                                label: "Settings",
                                panel: (
                                    <SettingsFields
                                        page={page}
                                        parentPath={localParentPath(findTrail(pages, page.id) ?? trail)}
                                        form={settingsForm}
                                        onChange={changeSettings}
                                        errors={settingsErrors}
                                        pathChanges={settingsChange.pathChanges}
                                        pages={settingsChange.pages}
                                        isInPageTree={isInPageTree}
                                        readOnly={!canEdit}
                                    />
                                ),
                            },
                        ]}
                    />
                </Panel>
            </EditLayout>
            <UnsavedChangesDialog dirty={saveState === "dirty"} description="This page has changes that aren’t saved." onSave={save} />
        </PageTypeShell>
    );
}
