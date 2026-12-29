import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, waitFor } from "storybook/test";

import { themeDecorator } from "../../../storybook/themeDecorator";
import { Icon } from "../../icon/Icon";
import { ToastViewport } from "../../toast/ToastViewport";
import { useToasts } from "../../toast/useToasts";
import { Button } from "../Button";
import styles from "./Button.stories.module.scss";

const iconOptions = {
    Favorite: <Icon name="star-fill" />,
    Check: <Icon name="check" />,
    ArrowRight: <Icon name="arrow-right" />,
    Trash: <Icon name="trash" />,
};

const meta = {
    component: Button,
    title: "Building blocks/Buttons/Button",
    decorators: [themeDecorator],
    args: {
        children: "Button",
        onClick: fn(),
    },
    argTypes: {
        children: { control: "text" },
        variant: {
            control: "radio",
            options: ["contained", "outlined", "text"],
        },
        color: {
            control: "select",
            options: ["primary", "secondary", "error", "success"],
        },
        size: {
            control: "radio",
            options: ["default", "small"],
        },
        startIcon: {
            control: "select",
            options: Object.keys(iconOptions),
            mapping: iconOptions,
        },
        endIcon: {
            control: "select",
            options: Object.keys(iconOptions),
            mapping: iconOptions,
        },
        href: { control: "text" },
        external: { control: "boolean" },
        className: { control: false },
        slots: { control: false },
        slotProps: { control: false },
        render: { control: false },
    },
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * The primary action: one per area.
 *
 * **Rules**
 *
 * - Label with a verb: Save, Publish. Never "OK" or "Yes".
 * - One primary button per area; everything else is secondary (`outlined` + `secondary`) or ghost (`text` + `secondary`).
 * - Don't disable a button without saying why next to it; prefer showing the failed check.
 */
export const Default: Story = {};

export const Outlined: Story = {
    args: {
        variant: "outlined",
    },
};

export const Text: Story = {
    args: {
        variant: "text",
    },
};

/**
 * Quiet actions such as Cancel: `text` with `color="secondary"`.
 */
export const Ghost: Story = {
    args: {
        variant: "text",
        color: "secondary",
        children: "Cancel",
    },
};

export const Secondary: Story = {
    args: {
        color: "secondary",
    },
};

/**
 * Further actions: `outlined` with `color="secondary"`.
 */
export const OutlinedSecondary: Story = {
    args: {
        variant: "outlined",
        color: "secondary",
    },
};

/**
 * Destructive actions: `outlined` with `color="error"`.
 */
export const Danger: Story = {
    args: {
        variant: "outlined",
        color: "error",
        startIcon: <Icon name="trash" />,
        children: "Delete",
    },
};

export const Error: Story = {
    args: {
        color: "error",
    },
};

export const Success: Story = {
    args: {
        color: "success",
    },
};

export const Small: Story = {
    args: {
        size: "small",
    },
};

export const Disabled: Story = {
    args: {
        disabled: true,
    },
};

/**
 * The button stays in place and keeps its width: the spinner replaces the start icon, or covers the label when there is none.
 *
 * **Rules**
 *
 * - Show loading for long actions instead of disabling the button.
 */
export const Loading: Story = {
    args: {
        loading: true,
    },
    play: async ({ args, canvas }) => {
        const button = canvas.getByRole("button", { name: "Button" });
        await expect(button).toHaveAttribute("aria-busy", "true");
        await userEvent.click(button);
        await expect(args.onClick).not.toHaveBeenCalled();
        await userEvent.tab({ shift: true });
        await userEvent.tab();
        await expect(button).toHaveFocus();
        await userEvent.keyboard("{Enter}");
        await userEvent.keyboard(" ");
        await expect(args.onClick).not.toHaveBeenCalled();
    },
};

type AsyncAction = "save" | "publish";

const wait = (milliseconds: number) => new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

function AsyncActionsDemo({ onSave, onPublish }: { onSave: () => Promise<void> | void; onPublish: () => Promise<void> | void }) {
    const [pendingActions, setPendingActions] = useState<ReadonlySet<AsyncAction>>(new Set());
    const { toasts, add, dismiss } = useToasts();

    const run = async (action: AsyncAction, task: () => Promise<void>, successMessage: string, errorMessage: string) => {
        setPendingActions((previous) => new Set(previous).add(action));
        try {
            await task();
            add({ message: successMessage });
        } catch {
            add({ message: errorMessage, color: "error" });
        } finally {
            setPendingActions((previous) => {
                const next = new Set(previous);
                next.delete(action);
                return next;
            });
        }
    };

    return (
        <div className={styles.row}>
            <Button
                loading={pendingActions.has("save")}
                onClick={() =>
                    run(
                        "save",
                        async () => {
                            await (onSave() ?? wait(600));
                        },
                        "Saved – the change is live",
                        "Not saved – please try again",
                    )
                }
            >
                Save
            </Button>
            <Button
                variant="outlined"
                color="secondary"
                startIcon={<Icon name="cloud-upload" />}
                loading={pendingActions.has("publish")}
                onClick={() =>
                    run(
                        "publish",
                        async () => {
                            await (onPublish() ?? wait(600));
                            throw new globalThis.Error("Connection lost");
                        },
                        "Published",
                        "Not published – the connection was lost",
                    )
                }
            >
                Publish
            </Button>
            <ToastViewport toasts={toasts} onDismiss={dismiss} />
        </div>
    );
}

const onSave = fn();
const onPublish = fn();

/**
 * An action that takes a moment: `loading` while it runs, then a toast with the result – `color="error"` when it failed. The
 * button returns to its idle state right away, so the result is read in one place and the button never changes its label.
 *
 * ```tsx
 * const [saving, setSaving] = useState(false);
 * const { toasts, add, dismiss } = useToasts();
 *
 * const save = async () => {
 *     setSaving(true);
 *     try {
 *         await saveChanges();
 *         add({ message: "Saved – the change is live" });
 *     } catch {
 *         add({ message: "Not saved – please try again", color: "error" });
 *     } finally {
 *         setSaving(false);
 *     }
 * };
 *
 * <Button loading={saving} onClick={save}>Save</Button>
 * <ToastViewport toasts={toasts} onDismiss={dismiss} />
 * ```
 *
 * **Rules**
 *
 * - Don't show the result inside the button or in a tooltip on it: the toast keeps the result readable and announces it.
 * - For saving on an edit page, show the state in `SaveState` as well, see the "Save & status" pattern.
 */
export const LoadingThenResult: Story = {
    parameters: { controls: { disable: true } },
    render: () => <AsyncActionsDemo onSave={onSave} onPublish={onPublish} />,
    play: async ({ canvas }) => {
        onSave.mockClear();
        onPublish.mockClear();
        const save = canvas.getByRole("button", { name: "Save" });
        await userEvent.click(save);
        await expect(save).toHaveAttribute("aria-busy", "true");
        await expect(save).toHaveFocus();
        await userEvent.click(save);
        await expect(onSave).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(canvas.getByRole("region", { name: "Notifications" })).toHaveTextContent("Saved – the change is live"));
        await expect(save).not.toHaveAttribute("aria-busy");

        const publish = canvas.getByRole("button", { name: "Publish" });
        await userEvent.click(publish);
        await expect(publish).toHaveAttribute("aria-busy", "true");
        await waitFor(() => expect(canvas.getByRole("alert")).toHaveTextContent("Not published – the connection was lost"));
        await expect(publish).not.toHaveAttribute("aria-busy");
        await expect(onPublish).toHaveBeenCalledTimes(1);

        // Each action keeps its own loading state while the other one runs
        const saving = Promise.withResolvers<void>();
        const publishing = Promise.withResolvers<void>();
        onSave.mockImplementationOnce(() => saving.promise);
        onPublish.mockImplementationOnce(() => publishing.promise);
        await userEvent.click(save);
        await userEvent.click(publish);
        await expect(save).toHaveAttribute("aria-busy", "true");
        await expect(publish).toHaveAttribute("aria-busy", "true");
        await userEvent.click(save);
        await expect(onSave).toHaveBeenCalledTimes(2);
        saving.resolve();
        await waitFor(() => expect(save).not.toHaveAttribute("aria-busy"));
        await expect(publish).toHaveAttribute("aria-busy", "true");
        publishing.resolve();
        await waitFor(() => expect(publish).not.toHaveAttribute("aria-busy"));
    },
};

/**
 * Each button next to its loading state, at the same width.
 */
export const LoadingKeepsWidth: Story = {
    render: (args) => (
        <div className={styles.grid}>
            <Button {...args}>Save</Button>
            <Button {...args} loading>
                Save
            </Button>
            <Button {...args} variant="outlined" color="secondary" startIcon={<Icon name="eye" />}>
                Preview
            </Button>
            <Button {...args} variant="outlined" color="secondary" startIcon={<Icon name="eye" />} loading>
                Preview
            </Button>
        </div>
    ),
    play: async ({ canvas }) => {
        const [save, saving, preview, previewing] = canvas.getAllByRole("button");
        await expect(saving.getBoundingClientRect().width).toBe(save.getBoundingClientRect().width);
        await expect(previewing.getBoundingClientRect().width).toBe(preview.getBoundingClientRect().width);
    },
};

/**
 * `startIcon` and `endIcon` accept any `ReactNode`.
 */
export const WithIcons: Story = {
    render: () => (
        <div style={{ display: "flex", gap: "1rem" }}>
            <Button startIcon={<Icon name="star-fill" />}>Start only</Button>
            <Button endIcon={<Icon name="arrow-right" />}>End only</Button>
            <Button startIcon={<Icon name="star-fill" />} endIcon={<Icon name="arrow-right" />}>
                Both
            </Button>
        </div>
    ),
};

/**
 * With `href`, the button is a link that looks like a button: it navigates instead of triggering an action. With `render`, a
 * router's link component takes the place of the link, e.g. `render={<RouterLink to="/pages" />}`.
 *
 * **Rules**
 *
 * - Use it for navigation that needs the weight of a button, e.g. "Open preview". Use `Link` within text.
 */
export const AsLink: Story = {
    args: {
        href: "#",
        variant: "outlined",
        color: "secondary",
        children: "Open page",
    },
    play: async ({ canvas }) => {
        const link = canvas.getByRole("link", { name: "Open page" });
        await expect(link).toHaveAttribute("href", "#");
        await expect(canvas.queryByRole("button")).toBeNull();
        await userEvent.tab();
        await expect(link).toHaveFocus();
    },
};

/**
 * With `external`, the link opens in a new tab, shows the external-link icon, and tells assistive technology about the new tab.
 * Translate that text with `labels.opensInNewTab`.
 */
export const ExternalLink: Story = {
    args: {
        href: "https://example.com",
        external: true,
        variant: "outlined",
        color: "secondary",
        children: "Site",
    },
    play: async ({ canvas }) => {
        const link = canvas.getByRole("link", { name: "Site (opens in a new tab)" });
        await expect(link).toHaveAttribute("target", "_blank");
        await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    },
};

/**
 * A disabled link has no destination and leaves the tab order, but is still announced as a link.
 */
export const DisabledLink: Story = {
    args: {
        href: "#",
        disabled: true,
        variant: "outlined",
        color: "secondary",
        children: "Open page",
    },
    play: async ({ args, canvas }) => {
        const link = canvas.getByRole("link", { name: "Open page" });
        await expect(link).toHaveAttribute("aria-disabled", "true");
        await expect(link).not.toHaveAttribute("href");
        await userEvent.click(link);
        await expect(args.onClick).not.toHaveBeenCalled();
    },
};
