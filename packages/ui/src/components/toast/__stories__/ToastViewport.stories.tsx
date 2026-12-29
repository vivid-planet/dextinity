import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ComponentProps } from "react";
import { expect, fn, userEvent, waitFor } from "storybook/test";

import { appShellDecorator } from "../../../storybook/appShellDecorator";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { BulkActionBar } from "../../bulkActionBar/BulkActionBar";
import { Button } from "../../button/Button";
import { ToastViewport } from "../ToastViewport";
import { type NewToast, useToasts } from "../useToasts";
import styles from "./Toast.stories.module.scss";

const onUndo = fn();

function ToastDemo({ toast, ...props }: ComponentProps<typeof ToastViewport> & { toast: NewToast }) {
    const { toasts, add, dismiss } = useToasts();
    return (
        <div className={styles.demo}>
            <Button onClick={() => add(toast)}>Save</Button>
            <Button variant="outlined" color="secondary" onClick={() => add({ message: "Please enter a title first", color: "error" })}>
                Publish
            </Button>
            <ToastViewport
                {...props}
                toasts={toasts}
                onDismiss={(id) => {
                    dismiss(id);
                    props.onDismiss(id);
                }}
            />
        </div>
    );
}

const meta = {
    component: ToastViewport,
    title: "Building blocks/Menus & messages/ToastViewport",
    decorators: [themeDecorator],
    args: {
        toasts: [],
        onDismiss: fn(),
    },
    argTypes: {
        toasts: { control: false },
        labels: { control: false },
        className: { control: false },
        slotProps: { control: false },
    },
} satisfies Meta<typeof ToastViewport>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * Hold the toasts with `useToasts`: `add` shows a toast in place of the current one and returns its id, `dismiss` removes it.
 *
 * ```tsx
 * const { toasts, add, dismiss } = useToasts();
 * add({ message: "Saved – the change is live", action: { label: "Undo", onClick: undo } });
 * <ToastViewport toasts={toasts} onDismiss={dismiss} />
 * ```
 *
 * A toast dismisses itself after 5 seconds, or 8 with an action; the pointer or focus on it pauses the time.
 */
export const Default: Story = {
    render: (args) => <ToastDemo {...args} toast={{ message: "Saved – the change is live", action: { label: "Undo", onClick: onUndo } }} />,
    play: async ({ args, canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Save" }));
        const region = canvas.getByRole("region", { name: "Notifications" });
        await expect(region).toHaveTextContent("Saved – the change is live");
        await userEvent.click(canvas.getByRole("button", { name: "Undo" }));
        await waitFor(() => expect(onUndo).toHaveBeenCalled());
        await waitFor(() => expect(args.onDismiss).toHaveBeenCalledWith("toast-1"));
        await waitFor(() => expect(region).not.toHaveTextContent("Saved – the change is live"));
    },
};

/**
 * A new toast replaces the current one, so only the latest result is shown; the replaced toast fades out in its place.
 */
export const ReplacesCurrentToast: Story = {
    render: (args) => <ToastDemo {...args} toast={{ message: "Saved – the change is live" }} />,
    play: async ({ canvas }) => {
        const region = canvas.getByRole("region", { name: "Notifications" });
        await userEvent.click(canvas.getByRole("button", { name: "Save" }));
        const leavingToasts: string[] = [];
        const observer = new MutationObserver(() => {
            region.querySelectorAll("[data-ending-style][aria-hidden='true']").forEach((item) => leavingToasts.push(item.textContent ?? ""));
        });
        observer.observe(region, { subtree: true, childList: true, attributes: true });
        try {
            await userEvent.click(canvas.getByRole("button", { name: "Publish" }));
            await expect(canvas.getByRole("alert")).toHaveTextContent("Please enter a title first");
        } finally {
            observer.disconnect();
        }
        // The replaced toast fades out, hidden from assistive technology, and is gone once its exit animation has finished
        await expect(leavingToasts).toContain("Saved – the change is live");
        await waitFor(() => expect(region).not.toHaveTextContent("Saved"));
    },
};

/**
 * `duration` sets how long a toast stays, here half a second.
 */
export const Duration: Story = {
    render: (args) => <ToastDemo {...args} toast={{ message: "Link copied", duration: 500 }} />,
    play: async ({ args, canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Save" }));
        const region = canvas.getByRole("region", { name: "Notifications" });
        await expect(region).toHaveTextContent("Link copied");
        await waitFor(() => expect(args.onDismiss).toHaveBeenCalled(), { timeout: 2000 });
        await waitFor(() => expect(region).not.toHaveTextContent("Link copied"));
    },
};

/**
 * With the given `toasts`, as in the draft.
 */
export const Static: Story = {
    args: {
        toasts: [{ id: "saved", message: "Saved – the change is live", action: { label: "Undo", onClick: fn() }, duration: 3_600_000 }],
    },
};

/**
 * While a `BulkActionBar` is open, e.g. at the bottom of a list, the toasts move up above it, so its actions stay reachable, also when
 * they take two lines, as here. The `AppShell` measures the bar, and `--dextinity-toast-viewport-offset-above-bulk-action-bar` sets
 * the distance.
 */
export const AboveBulkActionBar: Story = {
    decorators: [appShellDecorator],
    render: (args) => (
        <>
            <ToastDemo {...args} toast={{ message: "2 jobs archived", action: { label: "Undo", onClick: onUndo } }} />
            <BulkActionBar
                count={2}
                actions={[
                    { label: "Publish", onClick: fn() },
                    { label: "Archive", onClick: fn() },
                    { label: "Duplicate", onClick: fn() },
                ]}
                onClear={fn()}
                className={styles.twoLineBulkActionBar}
            />
        </>
    ),
    play: async ({ canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Save" }));
        const toast = await canvas.findByText("2 jobs archived");
        const bar = canvas.getByRole("toolbar", { name: "Bulk actions" });
        await waitFor(() => expect(toast.closest("li")?.getBoundingClientRect().bottom).toBeLessThanOrEqual(bar.getBoundingClientRect().top));
    },
};
