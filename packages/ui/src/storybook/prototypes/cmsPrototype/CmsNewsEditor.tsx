import { useState } from "react";

import { AssetThumbnail } from "../../../components/assetThumbnail/AssetThumbnail";
import { Button } from "../../../components/button/Button";
import { DatePicker } from "../../../components/datePicker/DatePicker";
import { Dialog } from "../../../components/dialog/Dialog";
import { EditLayout, type EditLayoutProps } from "../../../components/editLayout/EditLayout";
import { Field } from "../../../components/field/Field";
import { Icon } from "../../../components/icon/Icon";
import { Input } from "../../../components/input/Input";
import { KeyValueList } from "../../../components/keyValueList/KeyValueList";
import { PageHeader } from "../../../components/pageHeader/PageHeader";
import { Panel } from "../../../components/panel/Panel";
import { Picker } from "../../../components/picker/Picker";
import { RichTextEditor } from "../../../components/richTextEditor/RichTextEditor";
import { SaveState, type SaveStateValue } from "../../../components/saveState/SaveState";
import { SegmentedControl } from "../../../components/segmentedControl/SegmentedControl";
import { Select } from "../../../components/select/Select";
import { StatusIndicator } from "../../../components/statusIndicator/StatusIndicator";
import { Switch } from "../../../components/switch/Switch";
import { Textarea } from "../../../components/textarea/Textarea";
import { PageTypeShell } from "../../pageTypes/PageTypeShell";
import { type Asset, assets, type NewsArticle, newsCategories } from "./cmsData";
import { formatArticleDate } from "./CmsNews";
import styles from "./cmsPrototype.module.scss";
import { SampleSite } from "./SampleSite";
import { UnsavedChangesDialog } from "./UnsavedChangesDialog";
import { useCmsAccess } from "./users/CmsAccessContext";
import { formatSite } from "./users/contentScope";
import { ViewOnlyChip } from "./ViewOnlyChip";

type Pane = NonNullable<EditLayoutProps["pane"]>;

const imageAssets = assets.filter((asset) => asset.type === "image");

function AssetDialog({
    open,
    onOpenChange,
    value,
    onChange,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    value: Asset | null;
    onChange: (asset: Asset) => void;
}) {
    const [selectedId, setSelectedId] = useState(value?.id);
    return (
        <Dialog
            open={open}
            onOpenChange={onOpenChange}
            title="Choose an image"
            description="From the assets, shared by all scopes."
            size="large"
            footer={
                <>
                    <Button variant="outlined" color="secondary" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button
                        disabled={selectedId == null}
                        onClick={() => {
                            const asset = imageAssets.find((candidate) => candidate.id === selectedId);
                            if (asset) {
                                onChange(asset);
                            }
                            onOpenChange(false);
                        }}
                    >
                        Choose
                    </Button>
                </>
            }
        >
            <ul className={styles.assetChoices}>
                {imageAssets.map((asset) => (
                    <li key={asset.id}>
                        <button
                            type="button"
                            className={styles.assetChoice}
                            aria-pressed={selectedId === asset.id}
                            onClick={() => setSelectedId(asset.id)}
                            onDoubleClick={() => {
                                onChange(asset);
                                onOpenChange(false);
                            }}
                        >
                            <AssetThumbnail
                                type="image"
                                src={asset.src}
                                badges={asset.badges}
                                title={asset.name}
                                meta={asset.size}
                                selected={selectedId === asset.id}
                            />
                        </button>
                    </li>
                ))}
            </ul>
        </Dialog>
    );
}

export function CmsNewsEditor({ article }: { article?: NewsArticle }) {
    const { can, canOpen, site } = useCmsAccess();
    const canEdit = can("News.update");
    const canPublish = can("News.publish");
    const canSave = canEdit || canPublish;
    const isNew = article == null;
    const [pane, setPane] = useState<Pane>("editor");
    const [title, setTitle] = useState(article?.title ?? "");
    const [teaser, setTeaser] = useState(article?.teaser ?? "");
    const [category, setCategory] = useState<string | null>(article?.category ?? null);
    const [date, setDate] = useState<string | null>(article?.date ?? "2026-11-19");
    const [image, setImage] = useState<Asset | null>(() =>
        article ? (assets.find((asset) => asset.src === article.image && asset.type === "image") ?? null) : null,
    );
    const [body, setBody] = useState(
        article
            ? `<p>${article.teaser}</p><h2>What changes</h2><p>Editors see the result while they type, and every change is saved as a draft until it is published.</p><ul><li>Faster editing</li><li>Fewer clicks</li><li>Clear status</li></ul>`
            : "",
    );
    const [published, setPublished] = useState(article?.status === "published");
    const [assetDialogOpen, setAssetDialogOpen] = useState(false);
    const [saveState, setSaveState] = useState<SaveStateValue>(isNew ? "dirty" : "saved");
    // Unlike the save state, not set for a new article that nobody has written anything in yet
    const [hasChanges, setHasChanges] = useState(false);

    function change<Value>(setValue: (value: Value) => void) {
        return (value: Value) => {
            setValue(value);
            setSaveState("dirty");
            setHasChanges(true);
        };
    }

    function save() {
        setHasChanges(false);
        setSaveState("saving");
        window.setTimeout(() => setSaveState((current) => (current === "saving" ? "saved" : current)), 800);
        return true;
    }

    const status = article?.status === "archived" ? "archived" : published ? "published" : "unpublished";

    return (
        <PageTypeShell currentId="news">
            <EditLayout
                variant="formWithPreview"
                header={
                    <PageHeader
                        variant="compact"
                        back={{ label: "Back to news", href: "#news" }}
                        eyebrow={`News · ${formatSite(site)}`}
                        title={title || "New article"}
                        status={<StatusIndicator status={status} />}
                        subtitle={article && <span>Last saved by {article.author}</span>}
                        actionStatus={canSave ? <SaveState state={saveState} /> : <ViewOnlyChip />}
                        secondaryActions={[
                            { label: "Preview on the website", icon: <Icon name="external-link" /> },
                            ...(canEdit ? [{ label: "Duplicate", icon: <Icon name="copy" /> }] : []),
                            ...(canPublish
                                ? [
                                      published
                                          ? { label: "Unpublish", icon: <Icon name="eye-off" />, onClick: () => change(setPublished)(false) }
                                          : { label: "Publish", icon: <Icon name="eye" />, onClick: () => change(setPublished)(true) },
                                  ]
                                : []),
                            ...(can("News.delete")
                                ? [{ label: "Delete …", icon: <Icon name="trash" />, color: "error" as const, separatorBefore: true }]
                                : []),
                        ]}
                        primaryAction={
                            canSave
                                ? {
                                      label: "Save",
                                      icon: <Icon name="check" />,
                                      onClick: save,
                                  }
                                : undefined
                        }
                    />
                }
                preview={
                    <SampleSite url={`example.com/news/${article?.id ?? "new-article"}`} image={image?.src}>
                        <article className={styles.siteArticle}>
                            <span className={styles.siteMeta}>{[category, date && formatArticleDate(date)].filter(Boolean).join(" · ")}</span>
                            <h1>{title || "Untitled article"}</h1>
                            <p className={styles.siteLead}>{teaser}</p>
                            {/* The editor's own HTML, shown as the site would render it */}
                            <div dangerouslySetInnerHTML={{ __html: body }} />
                        </article>
                    </SampleSite>
                }
                pane={pane}
                paneSwitch={
                    <SegmentedControl
                        aria-label="View"
                        value={pane}
                        onChange={setPane}
                        options={[
                            { value: "editor", label: "Edit", icon: <Icon name="edit" /> },
                            { value: "preview", label: "Preview", icon: <Icon name="eye" /> },
                        ]}
                    />
                }
            >
                <Panel>
                    <div className={styles.sections}>
                        <section className={styles.section}>
                            <div className={styles.sectionHead}>
                                <h3>Article</h3>
                                <p>Title, teaser, and image appear in the news list and in teasers.</p>
                            </div>
                            <div className={styles.fields}>
                                <Field className={styles.full} label="Title" required={canEdit} readOnly={!canEdit}>
                                    <Input name="title" value={title} onChange={(event) => change(setTitle)(event.target.value)} />
                                </Field>
                                <Field label="Category" readOnly={!canEdit}>
                                    <Select
                                        name="category"
                                        value={category}
                                        onChange={change(setCategory)}
                                        options={newsCategories.map((value) => ({ value, label: value }))}
                                    />
                                </Field>
                                <Field label="Date" readOnly={!canEdit}>
                                    <DatePicker name="date" value={date} onChange={change(setDate)} />
                                </Field>
                                <Field className={styles.full} label="Teaser" readOnly={!canEdit}>
                                    <Textarea
                                        name="teaser"
                                        rows={3}
                                        value={teaser}
                                        onChange={(event) => change(setTeaser)(event.target.value)}
                                        showCount
                                        maxLength={200}
                                    />
                                </Field>
                                <Field
                                    className={styles.full}
                                    label="Image"
                                    description={canEdit ? "Choose from the assets." : undefined}
                                    readOnly={!canEdit}
                                >
                                    <Picker<Asset>
                                        value={image}
                                        renderValue={(asset) => asset.name}
                                        icon={<Icon name="image" />}
                                        placeholder="No image"
                                        onOpen={() => setAssetDialogOpen(true)}
                                        onClear={() => change(setImage)(null)}
                                    />
                                </Field>
                            </div>
                        </section>
                        <section className={styles.section}>
                            <div className={styles.sectionHead}>
                                <h3>Text</h3>
                            </div>
                            <Field label="Body" layout="stacked" readOnly={!canEdit}>
                                <RichTextEditor name="body" value={body} onChange={change(setBody)} minRows={8} />
                            </Field>
                        </section>
                        <section className={styles.section}>
                            <div className={styles.sectionHead}>
                                <h3>Publishing</h3>
                            </div>
                            {canPublish && (
                                <Switch
                                    checked={published}
                                    onChange={change(setPublished)}
                                    description={
                                        published ? "Saving puts the change live right away." : "Only visible in the admin until you publish."
                                    }
                                >
                                    Published
                                </Switch>
                            )}
                            <KeyValueList
                                items={[
                                    { key: "Author", value: article?.author ?? "Max Mustermann" },
                                    { key: "Scope", value: formatSite(site) },
                                    ...(canOpen("page-tree") ? [{ key: "Shown on", value: <a href="#page-tree/newsroom">Newsroom</a> }] : []),
                                ]}
                            />
                        </section>
                    </div>
                </Panel>
            </EditLayout>
            <UnsavedChangesDialog dirty={hasChanges} description="This article has changes that aren’t saved." onSave={save} />
            {assetDialogOpen && <AssetDialog open={assetDialogOpen} onOpenChange={setAssetDialogOpen} value={image} onChange={change(setImage)} />}
        </PageTypeShell>
    );
}
