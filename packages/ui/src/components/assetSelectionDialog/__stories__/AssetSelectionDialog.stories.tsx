import type { Meta, StoryObj } from "@storybook/react-vite";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";

import { PageTypeShell, StructureFrame, StructureRegion } from "../../../storybook/pageTypes/PageTypeShell";
import {
    PatternKeyboardShortcuts,
    PatternLegend,
    PatternPage,
    PatternRules,
    PatternSection,
    PatternUses,
} from "../../../storybook/patterns/PatternPage";
import { documentImage, landscapeImage } from "../../../storybook/sampleImages";
import { themeDecorator } from "../../../storybook/themeDecorator";
import {
    folders,
    getFolder,
    getFolderTrail,
    initialAssets,
    isInFolder,
    type StoryAsset,
    type StoryAssetType,
    type StoryFolder,
} from "../../assetLibraryLayout/__stories__/assetLibraryStoryData";
import { AssetThumbnail } from "../../assetThumbnail/AssetThumbnail";
import { Breadcrumbs, type BreadcrumbsItem } from "../../breadcrumbs/Breadcrumbs";
import { Button } from "../../button/Button";
import { Dropzone, type DropzoneUpload } from "../../dropzone/Dropzone";
import { EditLayout } from "../../editLayout/EditLayout";
import { EmptyState } from "../../emptyState/EmptyState";
import { Field } from "../../field/Field";
import { FilterBar } from "../../filterBar/FilterBar";
import { FilterChip } from "../../filterChip/FilterChip";
import { FolderTile } from "../../folderTile/FolderTile";
import { Icon } from "../../icon/Icon";
import { IconButton } from "../../iconButton/IconButton";
import { Input } from "../../input/Input";
import { PageHeader } from "../../pageHeader/PageHeader";
import { Panel } from "../../panel/Panel";
import { Picker } from "../../picker/Picker";
import { Tooltip } from "../../tooltip/Tooltip";
import { AssetSelectionDialog } from "../AssetSelectionDialog";
import styles from "./AssetSelectionDialog.stories.module.scss";

const kindLabels: Record<StoryAssetType, { one: string; many: string }> = {
    image: { one: "Image", many: "Images" },
    video: { one: "Video", many: "Videos" },
    audio: { one: "Audio file", many: "Audio files" },
    document: { one: "Document", many: "Documents" },
};

const kindIcons = { image: "image", video: "play", audio: "file-audio", document: "file" } as const;

const acceptedFileTypes: Record<StoryAssetType, string> = {
    image: "image/*",
    video: "video/*",
    audio: "audio/*",
    document: "application/pdf",
};

function getKind(file: File): StoryAssetType {
    if (file.type.startsWith("video/")) {
        return "video";
    }
    if (file.type.startsWith("audio/")) {
        return "audio";
    }
    return file.type.startsWith("image/") ? "image" : "document";
}

function describeAsset(asset: StoryAsset) {
    return `${asset.fileType} · ${asset.size}`;
}

/** Whether the folder or one of its subfolders holds a file the field takes. */
function holdsAcceptedFiles(folder: StoryFolder, assets: StoryAsset[], accept: StoryAssetType[]) {
    return assets.some(
        (asset) => asset.archived !== true && accept.includes(asset.type) && (asset.folderId === folder.id || isInFolder(asset.folderId, folder.id)),
    );
}

interface Location {
    folderId: string | null;
    search: string;
    kind: StoryAssetType | null;
}

function getContent(location: Location, assets: StoryAsset[], accept: StoryAssetType[]) {
    const kinds = location.kind != null ? [location.kind] : accept;
    const choosable = assets.filter((asset) => asset.archived !== true && kinds.includes(asset.type));
    const term = location.search.trim().toLowerCase();
    if (term !== "") {
        return {
            folderItems: folders.filter((folder) => folder.name.toLowerCase().includes(term) && holdsAcceptedFiles(folder, assets, kinds)),
            files: choosable.filter((asset) => asset.name.toLowerCase().includes(term)),
        };
    }
    return {
        folderItems: folders.filter((folder) => folder.parentId === location.folderId && holdsAcceptedFiles(folder, assets, kinds)),
        files: choosable.filter((asset) => asset.folderId === location.folderId),
    };
}

interface AssetSelectionProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    accept: StoryAssetType[];
    value: StoryAsset | null;
    onChoose: (asset: StoryAsset) => void;
    assets: StoryAsset[];
    onAssetsChange: (assets: StoryAsset[]) => void;
}

/**
 * The application's asset selection: the folders and files the field takes, the search, the kind filter, and the upload, in an
 * `AssetSelectionDialog`.
 */
function AssetSelection({ open, onOpenChange, title, accept, value, onChoose, assets, onAssetsChange }: AssetSelectionProps) {
    const [location, setLocation] = useState<Location>({ folderId: value?.folderId ?? null, search: "", kind: null });
    const [selectedId, setSelectedId] = useState(value?.id);
    const [uploads, setUploads] = useState<Array<DropzoneUpload & { progress: number; file: File; folderId: string }>>([]);
    const uploadInputRef = useRef<HTMLInputElement>(null);
    const itemsRef = useRef<HTMLDivElement>(null);
    const focusesItemsRef = useRef(false);

    const { folderItems, files } = getContent(location, assets, accept);
    const selected = assets.find((asset) => asset.id === selectedId);
    const searching = location.search.trim() !== "";
    const currentFolder = getFolder(location.folderId);
    // Files always live in a folder, so uploads at the top go into Imagery
    const uploadFolderId = location.folderId ?? "imagery";
    const tabStopId = files.some((asset) => asset.id === selectedId) ? selectedId : files[0]?.id;
    const accepted = location.kind != null ? [location.kind] : accept;

    function openFolder(folderId: string | null) {
        setLocation((current) => ({ ...current, folderId, search: "" }));
    }

    // The opened folder tile is gone, so the focus moves to the first folder or the files of the folder it opened
    function openFolderFromTile(folderId: string) {
        focusesItemsRef.current = true;
        openFolder(folderId);
    }

    useEffect(() => {
        if (focusesItemsRef.current) {
            focusesItemsRef.current = false;
            itemsRef.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
        }
    }, [location.folderId]);

    function upload(newFiles: File[]) {
        setUploads((current) => [
            ...current,
            ...newFiles.map((file, index) => ({ id: `upload-${Date.now()}-${index}`, name: file.name, progress: 0, file, folderId: uploadFolderId })),
        ]);
    }

    // Fakes the progress of the uploads, then adds the files to the folder and selects the last one
    useEffect(() => {
        if (uploads.length === 0) {
            return;
        }
        const timer = window.setTimeout(() => {
            if (uploads.every((item) => item.progress >= 1)) {
                const uploaded = uploads.map((item): StoryAsset => {
                    const type = getKind(item.file);
                    return {
                        id: item.id,
                        name: item.name,
                        folderId: item.folderId,
                        type,
                        src: type === "document" ? documentImage : type === "audio" ? undefined : landscapeImage,
                        fileType: item.name.split(".").at(-1)?.toUpperCase() ?? "",
                        size: "1.2 MB",
                        usages: 0,
                    };
                });
                onAssetsChange([...assets, ...uploaded]);
                setSelectedId(uploaded.at(-1)?.id);
                // Shows the uploaded files, also when they went into Imagery from the top
                setLocation((current) => ({ ...current, folderId: uploaded.at(-1)?.folderId ?? current.folderId }));
                setUploads([]);
            } else {
                setUploads((current) => current.map((item) => ({ ...item, progress: Math.min(1, item.progress + 0.25) })));
            }
        }, 250);
        return () => window.clearTimeout(timer);
    }, [uploads, assets, onAssetsChange]);

    const crumbs: BreadcrumbsItem[] = [
        searching || location.folderId != null ? { label: "Assets", onClick: () => openFolder(null) } : { label: "Assets" },
        ...(searching
            ? [{ label: `Search “${location.search.trim()}”` }]
            : getFolderTrail(location.folderId).map((folder, index, trail) =>
                  index === trail.length - 1 ? { label: folder.name } : { label: folder.name, onClick: () => openFolder(folder.id) },
              )),
    ];

    const onlyKind = accept.length === 1 ? kindLabels[accept[0]].many.toLowerCase() : null;

    return (
        <AssetSelectionDialog
            open={open}
            onOpenChange={onOpenChange}
            title={title}
            description={
                onlyKind != null
                    ? `Only ${onlyKind}. From the assets, shared by all scopes.`
                    : `${accept.map((kind) => kindLabels[kind].many).join(", ")}. From the assets, shared by all scopes.`
            }
            toolbar={
                <FilterBar
                    searchValue={location.search}
                    onSearchChange={(search) => setLocation((current) => ({ ...current, search }))}
                    searchKeyboardShortcut={false}
                    labels={{ search: "Search all assets", searchPlaceholder: "Search all assets" }}
                    actions={
                        <Button
                            variant="outlined"
                            color="secondary"
                            startIcon={<Icon name="cloud-upload" />}
                            onClick={() => uploadInputRef.current?.click()}
                        >
                            Upload
                        </Button>
                    }
                >
                    {accept.length > 1 &&
                        accept.map((kind) => (
                            <FilterChip
                                key={kind}
                                selected={location.kind === kind}
                                onClick={() => setLocation((current) => ({ ...current, kind: current.kind === kind ? null : kind }))}
                                startAdornment={<Icon name={kindIcons[kind]} size="small" />}
                            >
                                {kindLabels[kind].many}
                            </FilterChip>
                        ))}
                </FilterBar>
            }
            pathBar={
                <>
                    {currentFolder != null && !searching && (
                        <Tooltip content="Up one level">
                            <IconButton
                                variant="outlined"
                                color="secondary"
                                size="small"
                                aria-label="Up one level"
                                onClick={() => openFolder(currentFolder.parentId)}
                            >
                                <Icon name="arrow-up" />
                            </IconButton>
                        </Tooltip>
                    )}
                    <Breadcrumbs items={crumbs} />
                </>
            }
            status={selected != null ? `${selected.name} · ${describeAsset(selected)}` : "Nothing selected"}
            chooseDisabled={selected == null}
            onChoose={() => {
                if (selected != null) {
                    onChoose(selected);
                    onOpenChange(false);
                }
            }}
        >
            <input
                ref={uploadInputRef}
                type="file"
                multiple
                hidden
                accept={accepted.map((kind) => acceptedFileTypes[kind]).join(",")}
                onChange={(event) => {
                    upload(Array.from(event.target.files ?? []));
                    event.target.value = "";
                }}
            />
            <Dropzone
                overlay
                disabled={searching}
                accept={accepted.map((kind) => acceptedFileTypes[kind]).join(",")}
                onFiles={upload}
                uploads={uploads}
                labels={{ drop: `Drop files to upload them to “${getFolder(uploadFolderId)?.name}”` }}
                className={styles.dropzone}
            >
                <div ref={itemsRef} className={styles.items}>
                    {folderItems.length === 0 && files.length === 0 ? (
                        <div className={styles.empty}>
                            {searching ? (
                                <EmptyState
                                    icon={<Icon name="search" />}
                                    title={`Nothing found for “${location.search.trim()}”`}
                                    description="Searches the names in all folders."
                                />
                            ) : (
                                <EmptyState
                                    icon={<Icon name="folder" />}
                                    title={onlyKind != null ? `No ${onlyKind} in this folder` : "Nothing to choose in this folder"}
                                    description="Drag files here or upload them."
                                />
                            )}
                        </div>
                    ) : (
                        <>
                            {folderItems.length > 0 && (
                                <ul className={styles.folderGrid} aria-label="Folders">
                                    {folderItems.map((folder) => (
                                        <li key={folder.id}>
                                            <FolderTile
                                                role="button"
                                                tabIndex={0}
                                                title={folder.name}
                                                onClick={() => openFolderFromTile(folder.id)}
                                                onKeyDown={(event: KeyboardEvent) => {
                                                    if (event.key === "Enter" || event.key === " ") {
                                                        event.preventDefault();
                                                        openFolderFromTile(folder.id);
                                                    }
                                                }}
                                            />
                                        </li>
                                    ))}
                                </ul>
                            )}
                            {files.length > 0 && (
                                <div role="listbox" aria-label="Files" className={styles.fileGrid}>
                                    {files.map((asset) => (
                                        <AssetThumbnail
                                            key={asset.id}
                                            role="option"
                                            aria-selected={asset.id === selectedId}
                                            aria-label={asset.name}
                                            tabIndex={asset.id === tabStopId ? 0 : -1}
                                            onFocus={() => setSelectedId(asset.id)}
                                            onClick={() => setSelectedId(asset.id)}
                                            type={asset.type}
                                            src={asset.src}
                                            fileType={asset.fileType}
                                            duration={asset.duration}
                                            badges={asset.badges}
                                            title={asset.name}
                                            meta={describeAsset(asset)}
                                            selected={asset.id === selectedId}
                                            slotProps={{ badge: { tabIndex: -1 } }}
                                        />
                                    ))}
                                </div>
                            )}
                        </>
                    )}
                </div>
            </Dropzone>
        </AssetSelectionDialog>
    );
}

interface AssetFieldProps {
    label: string;
    description?: string;
    dialogTitle: string;
    accept: StoryAssetType[];
    value: StoryAsset | null;
    onChange: (value: StoryAsset | null) => void;
    assets: StoryAsset[];
    onAssetsChange: (assets: StoryAsset[]) => void;
    initialOpen?: boolean;
}

/** A field that takes a file from the assets: a `Picker` shows the chosen file and opens the asset selection. */
function AssetField({ label, description, dialogTitle, accept, value, onChange, assets, onAssetsChange, initialOpen = false }: AssetFieldProps) {
    const [open, setOpen] = useState(initialOpen);
    // A new selection starts at the chosen file each time the dialog opens
    const [session, setSession] = useState(0);
    return (
        <>
            <Field label={label} description={description}>
                <Picker<StoryAsset>
                    value={value}
                    renderValue={(asset) => (
                        <>
                            <AssetThumbnail type={asset.type} src={asset.src} ratio="1:1" className={styles.pickerThumbnail} />
                            {asset.name}
                        </>
                    )}
                    icon={<Icon name={accept.length === 1 ? kindIcons[accept[0]] : "folder"} />}
                    placeholder={accept.length === 1 ? `No ${kindLabels[accept[0]].one.toLowerCase()}` : "No file"}
                    onOpen={() => {
                        setSession((current) => current + 1);
                        setOpen(true);
                    }}
                    onClear={() => onChange(null)}
                />
            </Field>
            <AssetSelection
                key={session}
                open={open}
                onOpenChange={setOpen}
                title={dialogTitle}
                accept={accept}
                value={value}
                onChoose={onChange}
                assets={assets}
                onAssetsChange={onAssetsChange}
            />
        </>
    );
}

interface JobAdEditorProps {
    initialImageId?: string;
    openField?: "image" | "attachment";
}

function JobAdEditor({ initialImageId, openField }: JobAdEditorProps) {
    const [assets, setAssets] = useState(initialAssets);
    const [title, setTitle] = useState("Senior UX Designer");
    const [image, setImage] = useState(initialAssets.find((asset) => asset.id === initialImageId) ?? null);
    const [attachment, setAttachment] = useState<StoryAsset | null>(null);
    return (
        <PageTypeShell currentId="job-ads">
            <EditLayout
                header={
                    <PageHeader
                        variant="compact"
                        back={{ label: "Back to job ads", href: "#job-ads" }}
                        eyebrow="Job ad"
                        title={title}
                        primaryAction={{ label: "Save", icon: <Icon name="check" /> }}
                    />
                }
            >
                <Panel title="Content">
                    <div className={styles.fields}>
                        <Field label="Title" required>
                            <Input name="title" value={title} onChange={(event) => setTitle(event.target.value)} />
                        </Field>
                        <AssetField
                            label="Header image"
                            description="Shown above the job ad and in teasers."
                            dialogTitle="Choose an image"
                            accept={["image"]}
                            value={image}
                            onChange={setImage}
                            assets={assets}
                            onAssetsChange={setAssets}
                            initialOpen={openField === "image"}
                        />
                        <AssetField
                            label="Attachment"
                            description="A document or an image applicants can download."
                            dialogTitle="Choose an attachment"
                            accept={["document", "image"]}
                            value={attachment}
                            onChange={setAttachment}
                            assets={assets}
                            onAssetsChange={setAssets}
                            initialOpen={openField === "attachment"}
                        />
                    </div>
                </Panel>
            </EditLayout>
        </PageTypeShell>
    );
}

const meta = {
    component: AssetSelectionDialog,
    title: "Page types/Asset selection",
    decorators: [themeDecorator],
    parameters: {
        layout: "fullscreen",
        controls: { disable: true },
        docs: {
            description: {
                component:
                    "Choosing a file from the assets for a field, e.g. the image of a page block or a news article. A `Picker` shows the chosen file and opens a dialog with the content of the asset library: the search, the folders, the files the field takes, and the upload. The field can then change or remove the file.",
            },
            story: { inline: false, height: "960px" },
        },
    },
    args: {
        open: false,
        onOpenChange: fn(),
        title: "Choose an image",
        onChoose: fn(),
    },
    argTypes: {
        toolbar: { control: false },
        pathBar: { control: false },
        children: { control: false },
        status: { control: false },
        labels: { control: false },
        className: { control: false },
        slotProps: { control: false },
    },
} satisfies Meta<typeof AssetSelectionDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * A job ad with a header image and an attachment. The field of the header image takes images only, so the dialog shows only images
 * and the folders that hold some. The search looks through all folders. A click on a folder opens it, a click on a file selects it,
 * and Choose or a double click takes it. Files dropped onto the content are uploaded to the current folder and selected.
 *
 * **Rules**
 *
 * - Do: open the dialog in the folder of the chosen file, with the file selected; show only the kinds of files the field takes.
 * - Don't: choose on a single click; offer files the field can't take, even disabled.
 */
export const Default: Story = {
    render: () => <JobAdEditor />,
    play: async ({ canvas, step }) => {
        await step("The dialog shows only images and the folders that hold some", async () => {
            await userEvent.click(canvas.getByRole("button", { name: /^Header image/ }));
            const dialog = await screen.findByRole("dialog", { name: "Choose an image" });
            await userEvent.click(await within(dialog).findByRole("button", { name: "Careers" }));
            await expect(await within(dialog).findByRole("button", { name: "Team" })).toBeVisible();
            await expect(within(dialog).queryByText("benefits.pdf")).toBeNull();
        });

        await step("A click selects a file, Choose takes it", async () => {
            const dialog = screen.getByRole("dialog", { name: "Choose an image" });
            await userEvent.click(within(dialog).getByRole("button", { name: "Team" }));
            await userEvent.click(await within(dialog).findByRole("option", { name: "team-offsite.jpg" }));
            await expect(within(dialog).getByRole("option", { name: "team-offsite.jpg" })).toHaveAttribute("aria-selected", "true");
            await userEvent.click(within(dialog).getByRole("button", { name: "Choose" }));
            await waitFor(() => expect(canvas.getByRole("button", { name: /^Header image team-offsite\.jpg/ })).toBeVisible());
        });
    },
};

/**
 * The dialog of the header image, open on its own page.
 */
export const Open: Story = {
    parameters: { closedOnDocsPage: true },
    render: (_args, context) => <JobAdEditor openField={context.viewMode === "docs" ? undefined : "image"} />,
};

/**
 * With a file chosen, the field shows its thumbnail and name. Opening it again starts in the file's folder with the file selected; the
 * clear button removes it.
 */
export const ChangeOrRemove: Story = {
    render: () => <JobAdEditor initialImageId="lobby" />,
    play: async ({ canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: /^Header image lobby\.jpg/ }));
        const dialog = await screen.findByRole("dialog", { name: "Choose an image" });
        await expect(await within(dialog).findByRole("option", { name: "lobby.jpg" })).toHaveAttribute("aria-selected", "true");
        await userEvent.dblClick(within(dialog).getByRole("option", { name: "spring-hero.jpg" }));
        await waitFor(() => expect(canvas.getByRole("button", { name: /^Header image spring-hero\.jpg/ })).toBeVisible());
        await userEvent.click(canvas.getAllByRole("button", { name: "Clear" })[0]);
        await expect(canvas.getByRole("button", { name: "Header image No image" })).toBeVisible();
    },
};

/**
 * Only the keyboard: Enter opens a folder and moves the focus into it, the arrow keys, Home, and End move between the files and
 * select them, and Enter chooses.
 */
export const Keyboard: Story = {
    render: () => <JobAdEditor />,
    play: async ({ canvas }) => {
        canvas.getByRole("button", { name: /^Header image/ }).focus();
        await userEvent.keyboard("{Enter}");
        const dialog = await screen.findByRole("dialog", { name: "Choose an image" });
        await waitFor(() => expect(within(dialog).getByRole("searchbox", { name: "Search all assets" })).toHaveFocus());
        within(dialog).getByRole("button", { name: "Imagery" }).focus();
        await userEvent.keyboard("{Enter}");
        const first = await within(dialog).findByRole("option", { name: "photo-01.jpg" });
        await waitFor(() => expect(first).toHaveFocus());
        await waitFor(() => expect(first).toHaveAttribute("aria-selected", "true"));
        await userEvent.keyboard("{ArrowRight}");
        await expect(within(dialog).getByRole("option", { name: "photo-02.jpg" })).toHaveFocus();
        await userEvent.keyboard("{End}");
        await waitFor(() => expect(within(dialog).getByRole("option", { name: "photo-14.jpg" })).toHaveAttribute("aria-selected", "true"));
        await userEvent.keyboard("{ArrowUp}{Home}{Enter}");
        await waitFor(() => expect(canvas.getByRole("button", { name: /^Header image photo-01\.jpg/ })).toBeVisible());
    },
};

/**
 * A field that takes several kinds of files offers a filter for each kind, here documents and images.
 */
export const SeveralKinds: Story = {
    parameters: { closedOnDocsPage: true },
    render: (_args, context) => <JobAdEditor openField={context.viewMode === "docs" ? undefined : "attachment"} />,
    play: async ({ viewMode }) => {
        if (viewMode === "docs") {
            return;
        }
        const dialog = await screen.findByRole("dialog", { name: "Choose an attachment" });
        await userEvent.type(within(dialog).getByRole("searchbox", { name: "Search all assets" }), "e");
        await expect(await within(dialog).findByRole("option", { name: "benefits.pdf" })).toBeVisible();
        // The filter chip, not the folder of the same name
        await userEvent.click(within(dialog).getByRole("button", { name: "Documents", pressed: false }));
        await waitFor(() => expect(within(dialog).queryByRole("option", { name: "lobby.jpg" })).toBeNull());
        await expect(within(dialog).getByRole("option", { name: "terms.pdf" })).toBeVisible();
    },
};

/**
 * Files dropped onto the content are uploaded to the current folder and selected, ready to choose.
 */
export const Upload: Story = {
    parameters: { closedOnDocsPage: true },
    render: (_args, context) => <JobAdEditor openField={context.viewMode === "docs" ? undefined : "image"} />,
    play: async ({ viewMode }) => {
        if (viewMode === "docs") {
            return;
        }
        const dialog = await screen.findByRole("dialog", { name: "Choose an image" });
        const dropzone = dialog.querySelector(".dextinityDropzone");
        if (dropzone == null) {
            throw new Error("missing dropzone");
        }
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(new File(["x"], "new-office.jpg", { type: "image/jpeg" }));
        dropzone.dispatchEvent(new DragEvent("dragenter", { bubbles: true, cancelable: true, dataTransfer }));
        await waitFor(() => expect(dropzone).toHaveAttribute("data-dragging"));
        dropzone.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer }));
        await expect(await within(dialog).findByRole("progressbar", { name: "new-office.jpg" })).toBeVisible();
        await waitFor(() => expect(within(dialog).getByRole("option", { name: "new-office.jpg" })).toHaveAttribute("aria-selected", "true"), {
            timeout: 3000,
        });
    },
};

/**
 * The regions of the asset selection.
 */
export const Structure: Story = {
    parameters: { layout: "padded", docs: { story: { inline: true } } },
    render: () => (
        <PatternPage>
            <PatternSection title="Structure" description="A dialog in front of the form, opened from the field.">
                <div className={styles.structure}>
                    <StructureFrame>
                        <div className={styles.structureDialog}>
                            <StructureRegion number={1} label="Title · the kinds the field takes" variant="dashed" />
                            <StructureRegion number={2} label="Search · kind filters · Upload" />
                            <StructureRegion number={3} label="Up · path" />
                            <StructureRegion number={4} label="Folders · files" variant="accent" className={styles.structureContent} />
                            <StructureRegion number={5} label="Selected file · Cancel · Choose" />
                        </div>
                    </StructureFrame>
                    <PatternLegend
                        items={[
                            { title: "Header", description: "What to choose and which kinds of files the field takes." },
                            { title: "Toolbar", description: "Search across all assets, a filter per kind when the field takes several, Upload." },
                            { title: "Path bar", description: "Up one level, the path to the folder." },
                            {
                                title: "Content",
                                description: "Folders that hold files the field takes, then the files. Drop files to upload them.",
                            },
                            { title: "Footer", description: "The selected file, Cancel, and Choose." },
                        ]}
                    />
                </div>
            </PatternSection>
            <PatternKeyboardShortcuts
                keyboardShortcuts={[
                    { keyboardShortcut: "ArrowRight", description: "Next file" },
                    { keyboardShortcut: "ArrowDown", description: "File below" },
                    { keyboardShortcut: "Home", description: "First file" },
                    { keyboardShortcut: "End", description: "Last file" },
                    { keyboardShortcut: "Enter", description: "Open the folder, choose the file" },
                    { keyboardShortcut: "Escape", description: "Close without a change" },
                ]}
            />
            <PatternUses pages={["Form fields", "Media & upload", "Modals & overlays"]} />
            <PatternRules
                dos={["Start in the folder of the chosen file, with the file selected.", "Show only the kinds of files the field takes."]}
                donts={["Choose on a single click.", "A grid of files without the folders, the search, and the upload of the asset library."]}
            />
        </PatternPage>
    ),
};
