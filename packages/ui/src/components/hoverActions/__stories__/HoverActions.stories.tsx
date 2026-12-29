import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";

import { landscapeImage } from "../../../storybook/sampleImages";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { AssetThumbnail } from "../../assetThumbnail/AssetThumbnail";
import { Icon } from "../../icon/Icon";
import { IconButton } from "../../iconButton/IconButton";
import { Menu } from "../../menu/Menu";
import { MenuItem } from "../../menu/MenuItem";
import { HoverActions } from "../HoverActions";
import styles from "./HoverActions.stories.module.scss";

const editAndDelete = (
    <>
        <IconButton aria-label="Edit" variant="text" color="secondary" size="small" onClick={fn()}>
            <Icon name="edit" />
        </IconButton>
        <IconButton aria-label="Delete" variant="text" color="error" size="small" onClick={fn()}>
            <Icon name="trash" />
        </IconButton>
    </>
);

const meta = {
    component: HoverActions,
    title: "Building blocks/Buttons/HoverActions",
    decorators: [themeDecorator],
    args: {
        actions: editAndDelete,
        children: "Careers",
        className: styles.entry,
    },
    argTypes: {
        actions: {
            control: "select",
            options: ["Edit and delete", "Edit"],
            mapping: {
                "Edit and delete": editAndDelete,
                Edit: (
                    <IconButton aria-label="Edit" variant="text" color="secondary" size="small" onClick={fn()}>
                        <Icon name="edit" />
                    </IconButton>
                ),
            },
        },
        placement: { control: "radio", options: ["end", "top-end"] },
        children: { control: false },
        className: { control: false },
        slotProps: { control: false },
        render: { control: false },
    },
} satisfies Meta<typeof HoverActions>;

export default meta;

type Story = StoryObj<typeof meta>;

function getActionsGroup(button: HTMLElement) {
    const group = button.closest(".dextinityHoverActions__actions");
    if (!(group instanceof HTMLElement)) {
        throw new Error("The button is not inside the actions of a HoverActions");
    }
    return group;
}

/** The opacity without hover or focus: the theme's idle opacity, or fully visible without hover and with forced colors. */
function idleOpacity(actions: HTMLElement) {
    if (window.matchMedia("(hover: none), (forced-colors: active)").matches) {
        return "1";
    }
    return getComputedStyle(actions).getPropertyValue("--dextinity-hover-actions-idle-opacity").trim();
}

async function expectOpacity(element: HTMLElement, opacity: string) {
    await waitFor(() => expect(getComputedStyle(element).opacity).toBe(opacity));
}

/**
 * **Rules**
 *
 * - Only for secondary actions that also have another way in, e.g. a menu or the detail view: a pointer user sees them only
 *   on hover.
 * - At most three actions; put more in a menu as the last action.
 * - Use small `IconButton`s with the `text` variant, each with a name that says what it does.
 */
export const Default: Story = {
    tags: ["forced-colors"],
    play: async ({ canvas, step }) => {
        const edit = canvas.getByRole("button", { name: "Edit" });
        const remove = canvas.getByRole("button", { name: "Delete" });
        const actions = getActionsGroup(edit);

        await step("Without hover or focus, the actions take the idle opacity", async () => {
            await expectOpacity(actions, idleOpacity(actions));
        });

        await step("Tab reaches the hidden actions, which show while the focus is inside", async () => {
            await userEvent.tab();
            await expect(edit).toHaveFocus();
            await expectOpacity(actions, "1");
            await userEvent.tab();
            await expect(remove).toHaveFocus();
            await expectOpacity(actions, "1");
        });

        await step("The actions hide again when the focus leaves", async () => {
            await userEvent.tab();
            await expect(remove).not.toHaveFocus();
            await expectOpacity(actions, idleOpacity(actions));
        });
    },
};

/**
 * In the top end corner, for cards and images.
 */
export const TopEnd: Story = {
    args: { placement: "top-end", className: styles.thumbnail },
    render: (args) => (
        <HoverActions {...args}>
            <AssetThumbnail type="image" src={landscapeImage} title="sunset-hills.jpg" meta="JPG · 2.4 MB" />
        </HoverActions>
    ),
};

/**
 * Each entry of a list with its own actions. `render` makes the list item the area that shows them. The actions stay visible
 * while the menu of one of them is open.
 */
export const InList: Story = {
    parameters: { controls: { disable: true } },
    render: () => {
        const pages = ["Careers", "Open positions", "Contact"];
        return (
            <ul className={styles.list}>
                {pages.map((page) => (
                    <HoverActions key={page} render={<li />} className={styles.entry} actions={<PageActions page={page} />}>
                        {page}
                    </HoverActions>
                ))}
            </ul>
        );
    },
    play: async ({ canvas, step }) => {
        const trigger = canvas.getByRole("button", { name: "More actions for Open positions" });
        const actions = getActionsGroup(trigger);

        await step("Tab reaches the actions of each entry in reading order", async () => {
            await userEvent.tab();
            await expect(canvas.getByRole("button", { name: "Edit Careers" })).toHaveFocus();
            await userEvent.tab();
            await userEvent.tab();
            await expect(canvas.getByRole("button", { name: "Edit Open positions" })).toHaveFocus();
            await userEvent.tab();
            await expect(trigger).toHaveFocus();
        });

        await step("The actions stay visible while the focus is in their open menu", async () => {
            await userEvent.keyboard("{Enter}");
            const menuItem = await screen.findByRole("menuitem", { name: "Duplicate" });
            await waitFor(() => expect(menuItem).toBeVisible());
            await waitFor(() => expect(trigger).not.toHaveFocus());
            await expectOpacity(actions, "1");
            await userEvent.keyboard("{Escape}");
            await waitFor(() => expect(trigger).toHaveFocus());
        });
    },
};

function PageActions({ page }: { page: string }) {
    const [open, setOpen] = useState(false);
    return (
        <>
            <IconButton aria-label={`Edit ${page}`} variant="text" color="secondary" size="small">
                <Icon name="edit" />
            </IconButton>
            <Menu
                placement="bottom-end"
                open={open}
                onOpenChange={setOpen}
                trigger={
                    <IconButton aria-label={`More actions for ${page}`} variant="text" color="secondary" size="small">
                        <Icon name="more-horizontal" />
                    </IconButton>
                }
            >
                <MenuItem label="Duplicate" icon={<Icon name="copy" />} />
                <MenuItem label="Delete" icon={<Icon name="trash" />} color="error" />
            </Menu>
        </>
    );
}
