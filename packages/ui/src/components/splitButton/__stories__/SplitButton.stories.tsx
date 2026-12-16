import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";

import { useControlledArg } from "../../../storybook/storyArgs";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { SplitButton } from "../SplitButton";

const meta = {
    component: SplitButton,
    title: "Building blocks/Buttons/SplitButton",
    tags: ["forced-colors"],
    decorators: [themeDecorator],
    args: {
        actions: [
            { id: "save", label: "Save", onClick: fn() },
            { id: "save-and-close", label: "Save and close", onClick: fn() },
            { id: "save-as-draft", label: "Save as draft", onClick: fn() },
        ],
        open: false,
        onOpenChange: fn(),
    },
    argTypes: {
        actions: { control: "object" },
        mainActionId: { control: "select", options: ["save", "save-and-close", "save-as-draft"] },
        variant: { control: "radio", options: ["contained", "outlined"] },
        color: { control: "select", options: ["primary", "secondary", "error", "success"] },
        size: { control: "radio", options: ["default", "small"] },
        placement: { control: "select", options: ["bottom-start", "bottom-end", "top-start", "top-end"] },
        disabled: { control: "boolean" },
        loading: { control: "boolean" },
        labels: { control: "object" },
        className: { control: false },
        slotProps: { control: false },
    },
    render: (args, context) => {
        const [open, setOpen] = useControlledArg(args, "open", context);
        return (
            <SplitButton
                {...args}
                open={open}
                onOpenChange={(nextOpen) => {
                    args.onOpenChange(nextOpen);
                    setOpen(nextOpen);
                }}
            />
        );
    },
} satisfies Meta<typeof SplitButton>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * The first action is on the button, the others are in the menu. Choosing one from the menu runs it and leaves the button as it
 * is. Use it when one action is the usual one and the others are variants of it, e.g. "Save" and "Save and close"; for unrelated
 * actions, use separate buttons or a menu.
 */
export const Default: Story = {
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        const trigger = canvas.getByRole("button", { name: "More actions" });

        await userEvent.click(canvas.getByRole("button", { name: "Save" }));
        await expect(args.actions[0].onClick).toHaveBeenCalledTimes(1);

        await userEvent.tab();
        await expect(trigger).toHaveFocus();
        await userEvent.keyboard("{Enter}");
        await waitFor(() => expect(trigger).toHaveAttribute("aria-expanded", "true"));
        await expect(screen.queryByRole("menuitem", { name: "Save" })).not.toBeInTheDocument();

        await waitFor(() => expect(screen.getByRole("menuitem", { name: "Save and close" })).toHaveFocus());
        await userEvent.keyboard("{ArrowDown}");
        await waitFor(() => expect(screen.getByRole("menuitem", { name: "Save as draft" })).toHaveFocus());
        await userEvent.keyboard("{Enter}");
        await expect(args.actions[2].onClick).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(trigger).toHaveAttribute("aria-expanded", "false"));
        await expect(canvas.getByRole("button", { name: "Save" })).toBeInTheDocument();
    },
};

/**
 * With `mainActionId` and `onMainActionChange`, an action chosen from the menu moves to the button, so the next click repeats it.
 * Store the `id` where it should last, e.g. in `localStorage`, to remember the choice across visits.
 */
export const RememberChosenAction: Story = {
    args: { mainActionId: "save", onMainActionChange: fn() },
    render: (args, context) => {
        const [open, setOpen] = useControlledArg(args, "open", context);
        const [mainActionId, setMainActionId] = useControlledArg(args, "mainActionId", context);
        return (
            <SplitButton
                {...args}
                open={open}
                onOpenChange={(nextOpen) => {
                    args.onOpenChange(nextOpen);
                    setOpen(nextOpen);
                }}
                mainActionId={mainActionId}
                onMainActionChange={(actionId) => {
                    args.onMainActionChange?.(actionId);
                    setMainActionId(actionId);
                }}
            />
        );
    },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        const trigger = canvas.getByRole("button", { name: "More actions" });

        trigger.focus();
        await userEvent.keyboard("{Enter}");
        await waitFor(() => expect(trigger).toHaveAttribute("aria-expanded", "true"));
        await waitFor(() => expect(screen.getByRole("menuitem", { name: "Save and close" })).toHaveFocus());
        await userEvent.keyboard("{Enter}");

        await expect(args.onMainActionChange).toHaveBeenCalledWith("save-and-close");
        await expect(args.actions[1].onClick).toHaveBeenCalledTimes(1);
        const mainButton = await canvas.findByRole("button", { name: "Save and close" });

        await userEvent.click(mainButton);
        await expect(args.actions[1].onClick).toHaveBeenCalledTimes(2);

        await userEvent.click(trigger);
        await expect(await screen.findByRole("menuitem", { name: "Save" })).toBeInTheDocument();
        await expect(screen.queryByRole("menuitem", { name: "Save and close" })).not.toBeInTheDocument();
        await userEvent.keyboard("{Escape}");
        await waitFor(() => expect(trigger).toHaveAttribute("aria-expanded", "false"));
    },
};

export const Outlined: Story = {
    args: { variant: "outlined" },
};

export const Secondary: Story = {
    args: { color: "secondary" },
};

export const Error: Story = {
    args: {
        color: "error",
        actions: [
            { id: "delete", label: "Delete", onClick: fn() },
            { id: "delete-with-subpages", label: "Delete with subpages", onClick: fn() },
        ],
    },
};

export const Success: Story = {
    args: {
        color: "success",
        actions: [
            { id: "publish", label: "Publish", onClick: fn() },
            { id: "publish-later", label: "Schedule publication", onClick: fn() },
        ],
    },
};

/**
 * In toolbars, table rows, and dense panels.
 */
export const Small: Story = {
    args: { size: "small" },
};

/**
 * Neither runs an action nor opens the menu.
 */
export const Disabled: Story = {
    args: { disabled: true },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
        await expect(canvas.getByRole("button", { name: "More actions" })).toBeDisabled();
        await expect(args.onOpenChange).not.toHaveBeenCalledWith(true);
    },
};

/**
 * While the main action runs, both buttons ignore clicks.
 */
export const Loading: Story = {
    args: { loading: true },
};

/**
 * An action that can't run now stays in the menu, with the reason in a tooltip.
 */
export const DisabledAlternative: Story = {
    args: {
        actions: [
            { id: "save", label: "Save", onClick: fn() },
            { id: "save-and-publish", label: "Save and publish", onClick: fn(), disabled: true, disabledReason: "Only editors can publish" },
        ],
    },
};

/**
 * With a single action, there's no menu, and the button keeps its round corners.
 */
export const SingleAction: Story = {
    args: { actions: [{ id: "save", label: "Save", onClick: fn() }] },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const button = canvas.getByRole("button", { name: "Save" });
        await expect(canvas.queryByRole("button", { name: "More actions" })).not.toBeInTheDocument();
        const { borderStartStartRadius, borderStartEndRadius, borderEndEndRadius } = getComputedStyle(button);
        await expect(borderStartStartRadius).not.toBe("0px");
        await expect([borderStartEndRadius, borderEndEndRadius]).toStrictEqual([borderStartStartRadius, borderStartStartRadius]);
    },
};
