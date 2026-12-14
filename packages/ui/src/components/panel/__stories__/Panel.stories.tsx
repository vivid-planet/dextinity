import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, waitFor } from "storybook/test";

import { useControlledArg } from "../../../storybook/storyArgs";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { Field } from "../../field/Field";
import { Icon } from "../../icon/Icon";
import { IconButton } from "../../iconButton/IconButton";
import { Input } from "../../input/Input";
import { Link } from "../../link/Link";
import { Panel } from "../Panel";
import styles from "./Panel.stories.module.scss";

const actionOptions = {
    Link: (
        <Link href="#pages" endIcon={<Icon name="arrow-right" />}>
            Page tree
        </Link>
    ),
    IconButton: (
        <IconButton variant="text" color="secondary" aria-label="More actions" size="small">
            <Icon name="more-horizontal" />
        </IconButton>
    ),
};

function StreetField() {
    const [street, setStreet] = useState("");
    return (
        <Field label="Street">
            <Input name="street" value={street} onChange={(event) => setStreet(event.target.value)} />
        </Field>
    );
}

const meta = {
    component: Panel,
    title: "Building blocks/Panels, cards & metrics/Panel",
    decorators: [
        (Story) => (
            <div className={styles.field}>
                <Story />
            </div>
        ),
        themeDecorator,
    ],
    parameters: { layout: "fullscreen" },
    args: {
        title: "Selected",
        children: "Content",
        onExpandedChange: fn(),
    },
    argTypes: {
        title: { control: "text" },
        description: { control: "text" },
        children: { control: false },
        variant: { control: "radio", options: ["glass", "solid"] },
        padding: { control: "radio", options: ["default", "none"] },
        actions: { control: "select", options: Object.keys(actionOptions), mapping: actionOptions },
        collapsible: { control: "boolean" },
        expanded: { control: "boolean" },
        className: { control: false },
        slots: { control: false },
        slotProps: { control: false },
    },
} satisfies Meta<typeof Panel>;

export default meta;

type Story = StoryObj<typeof meta>;

function elementAtCenterOf(element: HTMLElement) {
    const rect = element.getBoundingClientRect();
    return element.ownerDocument.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2) as HTMLElement;
}

/**
 * Glass over the light field. Groups one task.
 *
 * **Rules**
 *
 * - One panel per task, 18px (`--dextinity-space-panel-gap`) between panels.
 * - Don't put panels inside panels.
 */
export const Default: Story = {
    play: async ({ canvas }) => {
        await expect(canvas.getByRole("region", { name: "Selected" })).toBeInTheDocument();
    },
};

export const WithDescription: Story = {
    args: { title: "Panel", description: "Glass over the light field. Groups one task." },
};

/**
 * Actions sit at the end of the header: a quiet link to the full view, or an icon button.
 */
export const WithActions: Story = {
    args: { title: "Recently edited", actions: actionOptions.Link },
};

/**
 * Over media and busy backgrounds, where glass would be hard to read.
 */
export const Solid: Story = {
    args: { variant: "solid" },
};

/**
 * Tables and lists reach the edges of the panel.
 */
export const NoPadding: Story = {
    args: {
        padding: "none",
        title: undefined,
        children: (
            <ul className={styles.rows}>
                <li>Row</li>
                <li>Row</li>
                <li>Row</li>
            </ul>
        ),
    },
};

/**
 * Panels stack with the panel gap between them.
 */
export const Stacked: Story = {
    render: (args) => (
        <div className={styles.stack}>
            <Panel {...args} title="Panel" description="Glass over the light field. Groups one task." />
            <Panel {...args} title="Card" description="On the overview: title, a line, and actions such as a period or a menu." />
        </div>
    ),
};

/**
 * The user collapses the content to the header, e.g. a section of a long form that is rarely needed. A click anywhere in the header,
 * or `Enter` or `Space` on the title, expands and collapses it; the actions keep their own job.
 */
export const Collapsible: Story = {
    args: { title: "Address", description: "Where the invoices go.", collapsible: true, actions: actionOptions.IconButton },
    render: (args, context) => {
        const [expanded, setExpanded] = useControlledArg(args, "expanded", context);
        return (
            <Panel
                {...args}
                expanded={expanded}
                onExpandedChange={(next) => {
                    args.onExpandedChange?.(next);
                    setExpanded(next);
                }}
            />
        );
    },
    play: async ({ args, canvas, step }) => {
        const trigger = canvas.getByRole("button", { name: "Address" });
        await expect(canvas.getByRole("heading", { name: "Address" })).toContainElement(trigger);
        await expect(trigger).toHaveAttribute("aria-expanded", "true");
        await expect(canvas.getByText("Content")).toBeVisible();

        await step("A click on the header collapses and expands the panel", async () => {
            await userEvent.click(elementAtCenterOf(canvas.getByText("Where the invoices go.")));
            await waitFor(() => expect(args.onExpandedChange).toHaveBeenLastCalledWith(false));
            await expect(trigger).toHaveAttribute("aria-expanded", "false");
            await waitFor(() => expect(canvas.queryByText("Content")).not.toBeVisible());

            await userEvent.click(trigger);
            await waitFor(() => expect(args.onExpandedChange).toHaveBeenLastCalledWith(true));
            await waitFor(() => expect(canvas.getByText("Content")).toBeVisible());
        });

        await step("A click on an action doesn't toggle the panel", async () => {
            const callCount = (args.onExpandedChange as ReturnType<typeof fn>).mock.calls.length;
            const action = canvas.getByRole("button", { name: "More actions" });
            await expect(action).toContainElement(elementAtCenterOf(action));
            await userEvent.click(action);
            await expect(args.onExpandedChange).toHaveBeenCalledTimes(callCount);
            await expect(trigger).toHaveAttribute("aria-expanded", "true");
        });
    },
};

/**
 * Starts collapsed: the content is hidden until the user expands it.
 */
export const Collapsed: Story = {
    tags: ["forced-colors"],
    args: { title: "Advanced settings", collapsible: true, expanded: false },
    render: Collapsible.render,
    play: async ({ args, canvas }) => {
        const trigger = canvas.getByRole("button", { name: "Advanced settings" });
        await expect(trigger).toHaveAttribute("aria-expanded", "false");
        await expect(canvas.queryByText("Content")).not.toBeVisible();

        await userEvent.tab();
        await expect(trigger).toHaveFocus();
        await userEvent.keyboard("{Enter}");
        await waitFor(() => expect(args.onExpandedChange).toHaveBeenLastCalledWith(true));
        await waitFor(() => expect(canvas.getByText("Content")).toBeVisible());

        await userEvent.keyboard(" ");
        await waitFor(() => expect(args.onExpandedChange).toHaveBeenLastCalledWith(false));
        await expect(trigger).toHaveAttribute("aria-expanded", "false");
    },
};

/**
 * The content stays mounted while collapsed: what the user entered survives collapsing, and the browser's find in page expands the
 * panel when it finds a match in the hidden content.
 */
export const CollapsibleKeepsContent: Story = {
    args: { title: "Address", collapsible: true, children: <StreetField /> },
    render: Collapsible.render,
    play: async ({ args, canvas, canvasElement, step }) => {
        const trigger = canvas.getByRole("button", { name: "Address" });

        await step("A value entered survives collapsing and expanding", async () => {
            await userEvent.type(canvas.getByRole("textbox", { name: "Street" }), "Main Street 1");
            await userEvent.click(trigger);
            await waitFor(() => expect(args.onExpandedChange).toHaveBeenLastCalledWith(false));
            await waitFor(() => expect(canvas.getByRole("textbox", { name: "Street", hidden: true })).not.toBeVisible());
            await userEvent.click(trigger);
            await waitFor(() => expect(canvas.getByRole("textbox", { name: "Street" })).toHaveValue("Main Street 1"));
        });

        await step("Find in page expands the collapsed content", async () => {
            await userEvent.click(trigger);
            await waitFor(() => expect(args.onExpandedChange).toHaveBeenLastCalledWith(false));
            const hiddenContent = canvasElement.querySelector('[hidden="until-found"]');
            await expect(hiddenContent).toBeInstanceOf(HTMLElement);
            hiddenContent?.dispatchEvent(new Event("beforematch", { bubbles: true }));
            await waitFor(() => expect(args.onExpandedChange).toHaveBeenLastCalledWith(true));
            await waitFor(() => expect(canvas.getByRole("textbox", { name: "Street" })).toBeVisible());
        });
    },
};
