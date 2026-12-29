import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";

import { documentImage, interiorImage, landscapeImage, portraitImage } from "../../../storybook/sampleImages";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { Checkbox } from "../../checkbox/Checkbox";
import { Icon } from "../../icon/Icon";
import { IconButton } from "../../iconButton/IconButton";
import { Menu } from "../../menu/Menu";
import { MenuItem } from "../../menu/MenuItem";
import { AssetThumbnail } from "../AssetThumbnail";
import styles from "./AssetThumbnail.stories.module.scss";

const meta = {
    component: AssetThumbnail,
    title: "Building blocks/Media & upload/AssetThumbnail",
    decorators: [themeDecorator],
    args: {
        type: "image",
        src: landscapeImage,
        title: "sunset-hills.jpg",
        meta: "JPG · 2.4 MB",
    },
    argTypes: {
        title: { control: "text" },
        meta: { control: "text" },
        type: { control: "select", options: ["image", "video", "audio", "document", "folder"] },
        ratio: { control: "radio", options: ["4:3", "1:1", "original"] },
        badges: { control: "check", options: ["aiGenerated", "missingAlt"] },
        selected: { control: "boolean" },
        archived: { control: "boolean" },
        dropTarget: { control: "boolean" },
        selecting: { control: "boolean" },
        checkbox: {
            control: "select",
            options: ["Checkbox"],
            mapping: { Checkbox: <Checkbox aria-label="Select sunset-hills.jpg" checked={false} onChange={fn()} /> },
        },
        actions: {
            control: "select",
            options: ["Menu"],
            mapping: { Menu: <AssetActions name="sunset-hills.jpg" /> },
        },
        className: { control: false },
        slotProps: { control: false },
    },
    render: (args) => (
        <div className={styles.single}>
            <AssetThumbnail {...args} />
        </div>
    ),
} satisfies Meta<typeof AssetThumbnail>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * **Rules**
 *
 * - Crop around the focal point, never blindly around the center.
 * - Badges only for exceptions, e.g. a missing alt text.
 */
export const Default: Story = {};

/**
 * The crop follows `focalPoint`: here the sun near the right edge stays in a square crop.
 */
export const FocalPoint: Story = {
    args: { ratio: "1:1", focalPoint: { x: 0.56, y: 0.34 } },
};

export const Square: Story = {
    args: { ratio: "1:1" },
};

export const Original: Story = {
    args: { ratio: "original", src: portraitImage, title: "product.png", meta: "PNG · 840 KB" },
};

/**
 * **Rules**
 *
 * - Alt texts are kept per language; a missing one shows as a badge.
 * - Mark a picture made by AI with `aiGenerated`, so editors can label it where the law asks for it.
 */
export const Badges: Story = {
    args: { src: interiorImage, title: "lobby.jpg", badges: ["aiGenerated", "missingAlt"] },
    play: async ({ canvas }) => {
        await expect(canvas.getByRole("img", { name: "AI-generated" })).toBeVisible();
        await expect(canvas.getByRole("img", { name: "Alt text missing" })).toBeVisible();
    },
};

export const Document: Story = {
    args: { type: "document", src: documentImage, fileType: "PDF", title: "annual-report.pdf", meta: "PDF · 1.2 MB" },
};

export const Video: Story = {
    args: { type: "video", src: landscapeImage, duration: "0:42", title: "campaign.mp4", meta: "MP4 · 18 MB" },
};

/**
 * Without a waveform picture, the audio icon stands in.
 */
export const Audio: Story = {
    args: { type: "audio", src: undefined, duration: "3:12", title: "podcast-intro.mp3", meta: "MP3 · 4.6 MB" },
};

export const Folder: Story = {
    args: { type: "folder", src: undefined, title: "Campaigns", meta: "12 items" },
};

export const Selected: Story = {
    args: { selected: true },
};

/**
 * An archived asset shows its picture in grey. The meta line says so in words.
 */
export const Archived: Story = {
    args: { archived: true, meta: "Archived · JPG · 2.4 MB" },
};

/**
 * While the user drags items over a folder, the folder shows where they go.
 */
export const DropTarget: Story = {
    args: { type: "folder", src: undefined, title: "Campaigns", meta: "12 items", dropTarget: true },
};

/**
 * In a library of files, each asset has a checkbox in the top start corner and its actions in the top end corner. The actions show on
 * hover and focus, the checkbox where the pointer or the focus is, on a selected asset, and on all assets while `selecting`. A click
 * on the checkbox or in the actions doesn't open the asset.
 */
export const SelectableWithActions: Story = {
    args: { tabIndex: 0, "aria-label": "sunset-hills.jpg", onClick: fn() },
    argTypes: { selected: { control: false }, checkbox: { control: false } },
    render: function Render(args) {
        const [selected, setSelected] = useState(args.selected === true);
        return (
            <div className={styles.single}>
                <AssetThumbnail
                    {...args}
                    selected={selected}
                    checkbox={<Checkbox aria-label="Select sunset-hills.jpg" checked={selected} onChange={setSelected} />}
                    actions={<AssetActions name="sunset-hills.jpg" />}
                />
            </div>
        );
    },
    play: async ({ args, canvas, step }) => {
        const checkbox = canvas.getByRole("checkbox", { name: "Select sunset-hills.jpg" });
        const trigger = canvas.getByRole("button", { name: "Actions for sunset-hills.jpg" });

        await step("The checkbox selects the asset without opening it", async () => {
            await userEvent.click(checkbox);
            await expect(checkbox).toBeChecked();
            await expect(canvas.getByLabelText("sunset-hills.jpg")).toHaveAttribute("data-selected");
            await expect(args.onClick).not.toHaveBeenCalled();
        });

        await step("The actions open their menu without opening the asset", async () => {
            await userEvent.click(trigger);
            await userEvent.click(await screen.findByRole("menuitem", { name: "Rename" }));
            await waitFor(() => expect(screen.queryByRole("menuitem", { name: "Rename" })).not.toBeInTheDocument());
            await expect(args.onClick).not.toHaveBeenCalled();
        });

        await step("A click elsewhere on the thumbnail reaches its own handler", async () => {
            await userEvent.click(canvas.getByText("sunset-hills.jpg"));
            await expect(args.onClick).toHaveBeenCalledOnce();
        });
    },
};

/**
 * While the user selects several assets, the checkbox shows on every asset, also on those not selected yet.
 */
export const Selecting: Story = {
    args: {
        selecting: true,
        checkbox: <Checkbox aria-label="Select sunset-hills.jpg" checked={false} onChange={fn()} />,
    },
};

/**
 * Without a picture, the type's icon stands in.
 */
export const WithoutPreview: Story = {
    args: { type: "document", src: undefined, fileType: "DOCX", title: "contract.docx", meta: "DOCX · 48 KB" },
};

/**
 * The thumbnail is presentational; make it interactive by rendering it focusable (or as an option inside a listbox). It then lifts
 * on hover and shows the focus ring.
 */
export const Interactive: Story = {
    args: { tabIndex: 0, "aria-label": "sunset-hills.jpg" },
    play: async ({ canvas }) => {
        await userEvent.tab();
        await expect(canvas.getByLabelText("sunset-hills.jpg")).toHaveFocus();
    },
};

/**
 * All types side by side, as on the draft page.
 */
export const Overview: Story = {
    render: () => (
        <div className={styles.row}>
            <AssetThumbnail type="image" src={interiorImage} badges={["missingAlt"]} title="lobby.jpg" meta="JPG · 3.1 MB" />
            <AssetThumbnail type="image" src={portraitImage} title="product.png" meta="PNG · 840 KB" />
            <AssetThumbnail type="document" src={documentImage} fileType="PDF" title="annual-report.pdf" meta="PDF · 1.2 MB" />
            <AssetThumbnail type="video" src={landscapeImage} duration="0:42" title="campaign.mp4" meta="MP4 · 18 MB" />
            <AssetThumbnail type="audio" duration="3:12" title="podcast-intro.mp3" meta="MP3 · 4.6 MB" />
            <AssetThumbnail type="image" src={landscapeImage} badges={["aiGenerated"]} archived title="hero-old.jpg" meta="Archived" />
            <AssetThumbnail type="folder" title="Campaigns" meta="12 items" />
        </div>
    ),
};

function AssetActions({ name }: { name: string }) {
    const [open, setOpen] = useState(false);
    return (
        <Menu
            placement="bottom-end"
            open={open}
            onOpenChange={setOpen}
            trigger={
                <IconButton aria-label={`Actions for ${name}`} variant="text" color="secondary" size="small">
                    <Icon name="more-horizontal" />
                </IconButton>
            }
        >
            <MenuItem label="Rename" icon={<Icon name="pencil-line" />} />
            <MenuItem label="Download" icon={<Icon name="download" />} />
            <MenuItem label="Archive" icon={<Icon name="archive" />} />
        </Menu>
    );
}
