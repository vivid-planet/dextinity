import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";

import { themeDecorator } from "../../../storybook/themeDecorator";
import { Checkbox } from "../../checkbox/Checkbox";
import { Icon } from "../../icon/Icon";
import { IconButton } from "../../iconButton/IconButton";
import { Menu } from "../../menu/Menu";
import { MenuItem } from "../../menu/MenuItem";
import { FolderTile } from "../FolderTile";
import styles from "./FolderTile.stories.module.scss";

const meta = {
    component: FolderTile,
    title: "Building blocks/Media & upload/FolderTile",
    decorators: [themeDecorator],
    args: {
        title: "Campaigns",
        meta: "12 items",
    },
    argTypes: {
        title: { control: "text" },
        meta: { control: "text" },
        icon: {
            control: "select",
            options: ["Shared folder"],
            mapping: { "Shared folder": <Icon name="folder-user" /> },
        },
        selected: { control: "boolean" },
        dropTarget: { control: "boolean" },
        selecting: { control: "boolean" },
        checkbox: {
            control: "select",
            options: ["Checkbox"],
            mapping: { Checkbox: <Checkbox aria-label="Select Campaigns" checked={false} onChange={fn()} /> },
        },
        actions: {
            control: "select",
            options: ["Menu"],
            mapping: { Menu: <FolderActions name="Campaigns" /> },
        },
        className: { control: false },
        slotProps: { control: false },
    },
    render: (args) => (
        <div className={styles.single}>
            <FolderTile {...args} />
        </div>
    ),
} satisfies Meta<typeof FolderTile>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * **Rules**
 *
 * - Show folders before the files, in a grid of their own.
 * - Say in `meta` how many items the folder holds.
 */
export const Default: Story = {};

export const CustomIcon: Story = {
    args: { title: "Shared with agency", icon: <Icon name="folder-user" /> },
};

export const Selected: Story = {
    args: { selected: true },
};

/**
 * While the user drags items over a folder, the folder shows where they go.
 */
export const DropTarget: Story = {
    args: { dropTarget: true },
};

/**
 * The checkbox takes the place of the icon where the pointer or the focus is, on a selected folder, and on all folders while
 * `selecting`, so a click elsewhere on the tile clearly opens the folder. The actions show on hover and focus. A click on the checkbox
 * or in the actions doesn't open the folder.
 */
export const SelectableWithActions: Story = {
    args: { tabIndex: 0, "aria-label": "Campaigns", onClick: fn() },
    argTypes: { selected: { control: false }, checkbox: { control: false } },
    render: function Render(args) {
        const [selected, setSelected] = useState(args.selected === true);
        return (
            <div className={styles.single}>
                <FolderTile
                    {...args}
                    selected={selected}
                    checkbox={<Checkbox aria-label="Select Campaigns" checked={selected} onChange={setSelected} />}
                    actions={<FolderActions name="Campaigns" />}
                />
            </div>
        );
    },
    play: async ({ args, canvas, step }) => {
        const checkbox = canvas.getByRole("checkbox", { name: "Select Campaigns" });

        await step("The checkbox selects the folder without opening it", async () => {
            await userEvent.click(checkbox);
            await expect(checkbox).toBeChecked();
            await expect(canvas.getByLabelText("Campaigns")).toHaveAttribute("data-selected");
            await expect(args.onClick).not.toHaveBeenCalled();
        });

        await step("The actions open their menu without opening the folder", async () => {
            await userEvent.click(canvas.getByRole("button", { name: "Actions for Campaigns" }));
            await userEvent.click(await screen.findByRole("menuitem", { name: "Rename" }));
            await waitFor(() => expect(screen.queryByRole("menuitem", { name: "Rename" })).not.toBeInTheDocument());
            await expect(args.onClick).not.toHaveBeenCalled();
        });

        await step("A click elsewhere on the tile reaches its own handler", async () => {
            await userEvent.click(canvas.getByText("12 items"));
            await expect(args.onClick).toHaveBeenCalledOnce();
        });
    },
};

/**
 * While the user selects several items, the checkbox shows on every folder in place of the icon.
 */
export const Selecting: Story = {
    args: {
        selecting: true,
        checkbox: <Checkbox aria-label="Select Campaigns" checked={false} onChange={fn()} />,
    },
};

/**
 * Folders in a grid above the files of a library.
 */
export const Grid: Story = {
    parameters: { controls: { disable: true } },
    render: () => (
        <div className={styles.grid}>
            <FolderTile title="Campaigns" meta="12 items" actions={<FolderActions name="Campaigns" />} />
            <FolderTile title="Products" meta="48 items" selected actions={<FolderActions name="Products" />} />
            <FolderTile title="Team" meta="1 item" dropTarget actions={<FolderActions name="Team" />} />
        </div>
    ),
};

function FolderActions({ name }: { name: string }) {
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
            <MenuItem label="Move to …" icon={<Icon name="folder" />} />
            <MenuItem label="Delete" icon={<Icon name="trash" />} color="error" />
        </Menu>
    );
}
