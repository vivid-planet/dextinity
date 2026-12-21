import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, waitFor } from "storybook/test";

import { PageTypeShell } from "../../../storybook/pageTypes/PageTypeShell";
import { landscapeImage, portraitImage } from "../../../storybook/sampleImages";
import { themeDecorator } from "../../../storybook/themeDecorator";
import type { FocalPoint } from "../../assetThumbnail/AssetThumbnail";
import { Avatar } from "../../avatar/Avatar";
import { Breadcrumbs } from "../../breadcrumbs/Breadcrumbs";
import { EmptyState } from "../../emptyState/EmptyState";
import { Field } from "../../field/Field";
import { FieldActions } from "../../fieldActions/FieldActions";
import { FocalPointPicker } from "../../focalPointPicker/FocalPointPicker";
import { Icon } from "../../icon/Icon";
import { Input } from "../../input/Input";
import { KeyValueList } from "../../keyValueList/KeyValueList";
import { LinkedContent } from "../../linkedContent/LinkedContent";
import { PageHeader } from "../../pageHeader/PageHeader";
import { Panel } from "../../panel/Panel";
import { SaveState } from "../../saveState/SaveState";
import { SegmentedControl } from "../../segmentedControl/SegmentedControl";
import { Tabs } from "../../tabs/Tabs";
import { Textarea } from "../../textarea/Textarea";
import { EditLayout } from "../EditLayout";
import styles from "./AssetDetail.stories.module.scss";

interface Asset {
    name: string;
    src: string;
    width: number;
    height: number;
    size: string;
    alt: string;
    title: string;
    focalPoint: FocalPoint;
    focalPointAuto: boolean;
    copyright: string;
    usages: { page: string; path: string; block: string }[];
}

const teamOffsite: Asset = {
    name: "team-offsite.jpg",
    src: landscapeImage,
    width: 1200,
    height: 800,
    size: "1.4 MB",
    alt: "Sunset over the hills at the team offsite",
    title: "",
    focalPoint: { x: 0.56, y: 0.34 },
    focalPointAuto: true,
    copyright: "Example Inc.",
    usages: [
        { page: "Careers", path: "/careers", block: "Stage" },
        { page: "About us", path: "/about-us", block: "Image" },
    ],
};

const lobby: Asset = {
    name: "lobby-portrait.jpg",
    src: portraitImage,
    width: 800,
    height: 1000,
    size: "860 KB",
    alt: "",
    title: "",
    focalPoint: { x: 0.5, y: 0.3 },
    focalPointAuto: false,
    copyright: "",
    usages: [],
};

type Draft = Pick<Asset, "name" | "alt" | "title" | "focalPoint" | "focalPointAuto" | "copyright">;

function SettingsTab({ asset, draft, onChange }: { asset: Asset; draft: Draft; onChange: (changes: Partial<Draft>) => void }) {
    const altMissing = draft.alt.trim() === "";
    return (
        <div className={styles.tabContent}>
            <Field
                label="Alt text"
                state={altMissing ? "warning" : undefined}
                description="Describes the image for screen readers and search engines."
                validationMessage={altMissing ? "Missing. Without alt text, screen readers only read out the file name." : undefined}
                actions={
                    <FieldActions
                        translate
                        onTranslateSuggest={async () => `${draft.alt || asset.name} (German)`}
                        onTranslateAccept={(alt) => onChange({ alt })}
                    />
                }
            >
                <Textarea name="alt" rows={3} value={draft.alt} onChange={(event) => onChange({ alt: event.target.value })} />
            </Field>
            <Field label="Title">
                <Input name="title" placeholder="Optional" value={draft.title} onChange={(event) => onChange({ title: event.target.value })} />
            </Field>
            <Field
                label="Focal point"
                layout="group"
                description={
                    draft.focalPointAuto ? "Detected from the image. Click into the image to set it yourself." : "Click or drag in the image."
                }
            >
                <SegmentedControl
                    value={draft.focalPointAuto ? "auto" : "manual"}
                    onChange={(value) =>
                        onChange({ focalPointAuto: value === "auto", focalPoint: value === "auto" ? asset.focalPoint : draft.focalPoint })
                    }
                    options={[
                        { value: "auto", label: "Automatic" },
                        { value: "manual", label: "Manual" },
                    ]}
                />
            </Field>
            <Field label="Copyright">
                <Input name="copyright" value={draft.copyright} onChange={(event) => onChange({ copyright: event.target.value })} />
            </Field>
        </div>
    );
}

function InfoTab({ asset }: { asset: Asset }) {
    return (
        <KeyValueList
            className={styles.info}
            items={[
                { key: "File name", value: asset.name },
                { key: "Type", value: "Image (JPG)" },
                { key: "Dimensions", value: `${asset.width} × ${asset.height}` },
                { key: "Size", value: asset.size },
                { key: "Folder", value: "Website / Team" },
                {
                    key: "Uploaded",
                    value: (
                        <span className={styles.uploaded}>
                            12.10.2026
                            <Avatar name="Anna Klein" size="small" tooltip />
                        </span>
                    ),
                },
            ]}
        />
    );
}

function UsagesTab({ asset }: { asset: Asset }) {
    if (asset.usages.length === 0) {
        return <EmptyState icon={<Icon name="unlink" />} title="Not used anywhere" description="Archiving it changes no page." />;
    }
    return (
        <div className={styles.tabContent}>
            {asset.usages.map((usage) => (
                <LinkedContent
                    key={usage.path}
                    title={usage.page}
                    description={`${usage.path} · ${usage.block}`}
                    icon={<Icon name="page" />}
                    href={`#page-tree${usage.path}`}
                />
            ))}
        </div>
    );
}

function AssetDetailPage({ asset, loading = false }: { asset: Asset; loading?: boolean }) {
    const [saved, setSaved] = useState<Draft>(asset);
    const [draft, setDraft] = useState<Draft>(asset);
    const [tab, setTab] = useState("settings");
    const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
    const change = (changes: Partial<Draft>) => setDraft({ ...draft, ...changes });

    return (
        <PageTypeShell currentId="assets">
            <EditLayout
                variant="media"
                loading={loading}
                header={
                    <PageHeader
                        variant="compact"
                        back={{ label: "Back to the folder", href: "#assets" }}
                        breadcrumbs={
                            <Breadcrumbs
                                variant="label"
                                separator="›"
                                items={[
                                    { label: "Assets", href: "#assets" },
                                    { label: "Website", href: "#assets" },
                                    { label: "Team", href: "#assets" },
                                    { label: draft.name },
                                ]}
                            />
                        }
                        title={draft.name}
                        onTitleChange={(name) => change({ name })}
                        labels={{ titleInput: "File name" }}
                        subtitle={`${asset.width} × ${asset.height}, ${asset.size} · ${
                            asset.usages.length > 0 ? `${asset.usages.length} usages` : "not used"
                        }`}
                        actionStatus={<SaveState state={dirty ? "dirty" : "saved"} />}
                        secondaryActions={[
                            { label: "Download", icon: <Icon name="download" /> },
                            { label: "Replace file …", icon: <Icon name="swap" /> },
                            { label: "Move …", icon: <Icon name="folder" /> },
                            { label: "Archive", icon: <Icon name="archive" />, separatorBefore: true },
                            { label: "Delete …", icon: <Icon name="trash" />, color: "error" },
                        ]}
                        primaryAction={{
                            label: "Save",
                            icon: <Icon name="check" />,
                            disabled: !dirty,
                            onClick: () => setSaved(draft),
                            keyboardShortcut: "mod+s",
                        }}
                    />
                }
                preview={
                    <Panel>
                        <FocalPointPicker
                            aria-label="Focal point"
                            className={styles.picker}
                            src={asset.src}
                            alt={draft.alt}
                            value={draft.focalPoint}
                            onChange={(focalPoint) => change({ focalPoint, focalPointAuto: false })}
                            auto={draft.focalPointAuto}
                            slotProps={{
                                stage: { className: styles.stage },
                                image: { className: styles.image },
                                previews: { className: styles.previews },
                            }}
                        />
                    </Panel>
                }
            >
                <Panel>
                    <Tabs
                        aria-label="Asset"
                        value={tab}
                        onChange={setTab}
                        items={[
                            { value: "settings", label: "Settings", panel: <SettingsTab asset={asset} draft={draft} onChange={change} /> },
                            { value: "info", label: "Info", panel: <InfoTab asset={asset} /> },
                            { value: "usages", label: "Usages", count: asset.usages.length || undefined, panel: <UsagesTab asset={asset} /> },
                        ]}
                    />
                </Panel>
            </EditLayout>
        </PageTypeShell>
    );
}

const meta = {
    component: EditLayout,
    title: "Page types/Asset detail",
    decorators: [themeDecorator],
    parameters: {
        layout: "fullscreen",
        controls: { disable: true },
        docs: {
            description: {
                component:
                    'The detail page of a file in the asset library: the file on the left, at most as tall as the window, and the panel with the tabs Settings, Info, and Usages on the right. It uses `EditLayout` with `variant="media"`. The page header leads back to the folder, holds the editable file name, the save state, and “Save”; changes apply once saved.',
            },
            story: { inline: false, height: "960px" },
        },
    },
    args: { variant: "media", header: null },
    render: () => <AssetDetailPage asset={teamOffsite} />,
} satisfies Meta<typeof EditLayout>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * An image: click or drag in it to set the focal point, and the crops below follow. Changing a setting marks the page as unsaved until
 * "Save".
 *
 * **Rules**
 *
 * - Do: show the whole file, at most as tall as the window; saving is the only primary action.
 * - Don't: crop the preview; save each field on its own.
 */
export const Default: Story = {
    play: async ({ canvas }) => {
        const save = canvas.getByRole("button", { name: "Save" });
        await expect(save).toBeDisabled();
        await userEvent.clear(canvas.getByRole("textbox", { name: "Alt text" }));
        await userEvent.type(canvas.getByRole("textbox", { name: "Alt text" }), "Sunset over the hills");
        await expect(save).toBeEnabled();
        await userEvent.click(save);
        await waitFor(() => expect(save).toBeDisabled());

        const point = canvas.getByRole("slider", { name: "Focal point" });
        point.focus();
        await userEvent.keyboard("{ArrowRight}");
        await expect(point).toHaveAttribute("aria-valuenow", "57");
        await expect(canvas.getByRole("radio", { name: "Manual" })).toBeChecked();

        await userEvent.click(canvas.getByRole("tab", { name: /Usages/ }));
        await expect(canvas.getByRole("link", { name: /Careers/ })).toBeVisible();
    },
};

/**
 * A tall image keeps the whole picture in view: it is at most as tall as the room below the header. Without alt text, the field warns.
 */
export const TallImage: Story = {
    render: () => <AssetDetailPage asset={lobby} />,
    play: async ({ canvas }) => {
        const image = canvas.getByRole("slider", { name: "Focal point" }).parentElement;
        await waitFor(() => expect(image?.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight));
    },
};

/**
 * `loading` shows placeholders for the file and the panel while the asset loads. The header stays.
 */
export const Loading: Story = {
    render: () => <AssetDetailPage asset={teamOffsite} loading />,
};
