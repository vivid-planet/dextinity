import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { EditLayout } from "../EditLayout";
import editLayoutMeta from "./EditLayout.stories";

const meta = {
    component: EditLayout,
    title: "Page types/Page detail",
    tags: ["development", "!autodocs", "!manifest"],
    parameters: editLayoutMeta.parameters,
    render: editLayoutMeta.render,
    args: { ...editLayoutMeta.args, variant: "page" },
} satisfies Meta<typeof EditLayout>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ResizeEditorWithLimitsInRem: Story = {
    decorators: [
        (Story) => (
            <>
                <style>
                    {
                        "[data-variant=page][data-resizable] { --dextinity-edit-layout-panel-min-width: 21rem !important; --dextinity-edit-layout-panel-max-width: 25rem !important; --dextinity-edit-layout-preview-min-width: 10rem !important; }"
                    }
                </style>
                <Story />
            </>
        ),
    ],
    play: async ({ canvas }) => {
        const handle = canvas.getByRole("separator", { name: "Width of the editor" });
        await waitFor(() => expect(handle).toHaveAttribute("aria-valuemin", "336"));
        await expect(handle).toHaveAttribute("aria-valuemax", "400");
        handle.focus();
        await userEvent.keyboard("{Home}");
        await waitFor(() => expect(handle).toHaveAttribute("aria-valuenow", "400"));
        await userEvent.keyboard("{End}");
        await waitFor(() => expect(handle).toHaveAttribute("aria-valuenow", "336"));
    },
};

export const UndoOfADeletionKeepsLaterChanges: Story = {
    play: async ({ canvas, canvasElement }) => {
        const body = within(canvasElement.ownerDocument.body);
        await userEvent.click(canvas.getByRole("button", { name: "More actions for “Open positions”" }));
        await userEvent.click(await body.findByRole("menuitem", { name: "Delete" }));
        await expect(canvas.queryByRole("button", { name: /^Open positions/ })).toBeNull();

        await userEvent.click(canvas.getByRole("heading", { name: "Why us" }));
        await userEvent.type(canvas.getByRole("textbox", { name: "Heading" }), "!");
        await userEvent.click(within(body.getByRole("region", { name: "Notifications" })).getByRole("button", { name: "Undo" }));
        await expect(body.getByText("Block restored")).toBeVisible();

        await expect(canvas.getByRole("textbox", { name: "Heading" })).toHaveValue("Why us!");
        await userEvent.click(canvas.getByRole("button", { name: "Up one level" }));
        await expect(canvas.getByRole("list", { name: "Blocks" })).toHaveTextContent(/What we offer.*Open positions.*Apply now/);
    },
};

export const UndoReturnsToTheSavedPage: Story = {
    play: async ({ canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: /^Apply now/ }));
        const link = canvas.getByRole("textbox", { name: "Link" });
        const save = canvas.getByRole("button", { name: "Save" });
        await userEvent.type(link, "/apply");
        await userEvent.click(save);
        await waitFor(() => expect(save).toBeDisabled());
        await userEvent.type(link, "-now");
        await userEvent.click(canvas.getByRole("button", { name: "Undo" }));
        await expect(link).toHaveValue("/apply");
        await expect(save).toBeDisabled();
    },
};
