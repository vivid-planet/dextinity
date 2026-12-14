import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, userEvent, waitFor } from "storybook/test";

import { expectPopupStaysOpen } from "../../../storybook/expectPopupStaysOpen";
import { Field } from "../../field/Field";
import { Input } from "../../input/Input";
import { Dialog } from "../Dialog";
import dialogMeta, { AlertDialog, CloseButton, InitialFocus, NotDismissible, OverBrightPage, WithForm, WithFormActions } from "./Dialog.stories";

const meta = {
    component: Dialog,
    title: "Building blocks/Modals & overlays/Dialog",
    tags: ["development", "!autodocs", "!manifest"],
    decorators: dialogMeta.decorators,
    render: dialogMeta.render,
    args: dialogMeta.args,
} satisfies Meta<typeof Dialog>;

export default meta;

type Story = StoryObj<typeof meta>;

export const CloseButtonClosesTheDialog: Story = {
    ...CloseButton,
    play: async ({ args }) => {
        await userEvent.click(await screen.findByRole("button", { name: "Close" }));
        await waitFor(() => expect(args.onOpenChange).toHaveBeenLastCalledWith(false));
    },
};

export const OverBrightPageSurfaceIsNearlyOpaque: Story = {
    ...OverBrightPage,
    play: async () => {
        const alphaOf = (color: string) => Number(/\/\s*([\d.]+)\s*\)$/.exec(color)?.[1] ?? 1);
        const dialog = await screen.findByRole("dialog", { name: "Choose a page" });
        await expect(alphaOf(getComputedStyle(dialog).backgroundColor)).toBeGreaterThanOrEqual(0.95);

        // Dark mode is where a bright page shone through, so check the surface in every color scheme, not only the one shown
        for (const colorScheme of ["light", "dark", "high-contrast"]) {
            const probe = document.createElement("div");
            probe.dataset.dextinityColorScheme = colorScheme;
            probe.style.background = "var(--dextinity-dialog-background)";
            document.body.append(probe);
            const background = getComputedStyle(probe).backgroundColor;
            probe.remove();
            await expect(background, colorScheme).not.toBe("rgba(0, 0, 0, 0)");
            await expect(alphaOf(background), colorScheme).toBeGreaterThanOrEqual(0.95);
        }
    },
};

export const InitialFocusFocusesTheGivenElement: Story = {
    ...InitialFocus,
    play: async () => {
        await waitFor(() => expect(screen.getByRole("button", { name: "Save and continue" })).toHaveFocus());
    },
};

export const AlertDialogHasTheAlertdialogRole: Story = {
    ...AlertDialog,
    play: async () => {
        await expect(await screen.findByRole("alertdialog")).toBeInTheDocument();
    },
};

export const NotDismissibleIgnoresEscapeAndTheCloseButton: Story = {
    ...NotDismissible,
    play: async ({ args }) => {
        const dialog = await screen.findByRole("dialog");
        await expect(screen.getByRole("button", { name: "Close" })).toBeDisabled();
        await userEvent.keyboard("{Escape}");
        await expectPopupStaysOpen(dialog);
        await expect(args.onOpenChange).not.toHaveBeenCalled();
    },
};

export const WithFormActionsKeepsTheDialogOpenWhileSubmitting: Story = {
    ...WithFormActions,
    play: async ({ args }) => {
        const dialog = await screen.findByRole("dialog", { name: "New folder" });
        await expect(screen.getByRole("button", { name: "Create" })).toBeDisabled();
        await userEvent.type(screen.getByRole("textbox", { name: "Name" }), "Press kit");
        await userEvent.click(screen.getByRole("button", { name: "Create" }));
        await waitFor(() => expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled());
        await userEvent.keyboard("{Escape}");
        await expectPopupStaysOpen(dialog);
        await expect(args.onOpenChange).not.toHaveBeenCalled();
        await waitFor(() => expect(args.onOpenChange).toHaveBeenLastCalledWith(false), { timeout: 3000 });
    },
};

const longSlug = "a-very-long-slug-without-any-spaces-that-would-otherwise-widen-the-field-and-push-the-dialog-past-the-window-edge";

export const LongFieldValuesStayWithinTheDialog: Story = {
    ...WithForm,
    globals: { viewport: { value: "mobile1" } },
    args: {
        ...WithForm.args,
        title: "Page settings",
        children: (
            <Field label="Slug" prefix="/products/" description={`Complete path: example.com/products/${longSlug}`}>
                <Input name="slug" defaultValue={longSlug} />
            </Field>
        ),
    },
    play: async () => {
        const dialog = await screen.findByRole("dialog", { name: "Page settings" });
        const dialogBox = dialog.getBoundingClientRect();
        await expect(dialogBox.right).toBeLessThanOrEqual(document.documentElement.clientWidth - dialogBox.left);
        for (const element of [dialog, screen.getByText(`Complete path: example.com/products/${longSlug}`)]) {
            await expect(element.scrollWidth).toBeLessThanOrEqual(element.clientWidth);
        }
    },
};
