import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { EditLayout } from "../EditLayout";
import editLayoutMeta, { NarrowPaneSwitch } from "./EditLayout.stories";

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

const undoKeys = navigator.platform.startsWith("Mac") ? "{Meta>}z{/Meta}" : "{Control>}z{/Control}";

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
    play: async ({ canvas, canvasElement }) => {
        await userEvent.click(canvas.getByRole("button", { name: /^Apply now/ }));
        const link = canvas.getByRole("textbox", { name: "Link" });
        const save = canvas.getByRole("button", { name: "Save" });
        await userEvent.type(link, "/apply");
        await userEvent.click(save);
        await waitFor(() => expect(save).toBeDisabled());
        await userEvent.type(link, "-now");
        await userEvent.click(canvas.getByRole("button", { name: "Up one level" }));
        await userEvent.click(canvas.getByRole("button", { name: "Editor options" }));
        await userEvent.click(await within(canvasElement.ownerDocument.body).findByRole("menuitem", { name: /^Undo/ }));
        await userEvent.click(canvas.getByRole("button", { name: /^Apply now/ }));
        await expect(canvas.getByRole("textbox", { name: "Link" })).toHaveValue("/apply");
        await expect(save).toBeDisabled();
    },
};

export const UndoShortcutOutsideTheBlocksKeepsThem: Story = {
    play: async ({ canvas }) => {
        await userEvent.click(canvas.getByRole("heading", { name: "Why us" }));
        const heading = canvas.getByRole("textbox", { name: "Heading" });
        await userEvent.type(heading, "!");

        await userEvent.click(canvas.getByRole("tab", { name: "SEO" }));
        await userEvent.click(canvas.getAllByRole("textbox", { name: "Title" })[0]);
        await userEvent.keyboard(undoKeys);
        await userEvent.click(canvas.getByRole("tab", { name: /^Blocks/ }));
        await expect(canvas.getByRole("textbox", { name: "Heading" })).toHaveValue("Why us!");

        await userEvent.click(canvas.getByRole("textbox", { name: "Heading" }));
        await userEvent.keyboard(undoKeys);
        await expect(canvas.getByRole("textbox", { name: "Heading" })).toHaveValue("Why us");
    },
};

export const FinderReturnsTheFocus: Story = {
    play: async ({ canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Find a block" }));
        await userEvent.keyboard("{Escape}");
        await expect(canvas.getByRole("button", { name: "Find a block" })).toHaveFocus();

        await userEvent.keyboard("{Enter}");
        await userEvent.type(canvas.getByRole("combobox", { name: "Find a block" }), "remote{Enter}");
        await expect(canvas.getByRole("group", { name: "Remote days" })).toHaveFocus();
    },
};

export const FinderScopeIsRemovedWithTheKeyboard: Story = {
    play: async ({ canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Find a block" }));
        await userEvent.click(canvas.getByRole("option", { name: /^Hidden blocks/ }));
        await userEvent.tab({ shift: true });
        await expect(canvas.getByRole("button", { name: "Remove “Hidden blocks”" })).toHaveFocus();
        await userEvent.keyboard("{Enter}");
        await expect(canvas.getByRole("combobox", { name: "Find a block" })).toHaveFocus();
        await expect(canvas.getByRole("option", { name: /^Hidden blocks/ })).toBeVisible();
    },
};

export const StatusOpensTheFinderWithItsBlocks: Story = {
    play: async ({ canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: /^Why us/ }));
        await userEvent.type(canvas.getByRole("textbox", { name: "Heading" }), "!");
        await userEvent.click(canvas.getByRole("button", { name: "Save" }));
        await userEvent.click(canvas.getByRole("button", { name: "Page" }));

        await userEvent.click(canvas.getByRole("button", { name: "Hidden blocks: 1" }));
        await expect(canvas.getByRole("combobox", { name: "Find a block" })).toHaveFocus();
        await expect(canvas.getAllByRole("option")).toHaveLength(1);
        await expect(canvas.getByRole("option", { name: /^Remote days/ })).toBeVisible();
        await userEvent.keyboard("{Escape}");
        await expect(canvas.getByRole("button", { name: "Hidden blocks: 1" })).toHaveFocus();

        await userEvent.click(canvas.getByRole("button", { name: "Blocks with errors: 1" }));
        await expect(canvas.getAllByRole("option")).toHaveLength(1);
        await expect(canvas.getByRole("option", { name: /^Apply now/ })).toBeVisible();
        await userEvent.keyboard("{Escape}");

        await userEvent.click(canvas.getByRole("button", { name: "Find a block" }));
        await expect(canvas.queryByRole("button", { name: /^Remove/ })).toBeNull();
    },
};

export const FinderShortcutShowsTheEditor: Story = {
    render: NarrowPaneSwitch.render,
    play: async ({ canvas }) => {
        await userEvent.click(canvas.getByRole("radio", { name: "Preview" }));
        await userEvent.keyboard("/");
        await expect(canvas.getByRole("combobox", { name: "Find a block" })).toHaveFocus();
        await expect(canvas.getByRole("radio", { name: "Edit" })).toBeChecked();
    },
};

export const SpaceHeightIsAPositiveNumber: Story = {
    play: async ({ canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: /^Space · 48 px/ }));
        const height = canvas.getByRole("textbox", { name: "Height" });
        await userEvent.clear(height);
        await userEvent.type(height, "abc");
        await userEvent.tab();
        await expect(height).toHaveValue("");

        await userEvent.type(height, "0");
        await userEvent.click(canvas.getByRole("tab", { name: /^Blocks/ }));
        await expect(height).toHaveValue("1");
        await expect(canvas.getByRole("group", { name: "Space · 1 px" })).toBeVisible();
    },
};

export const InvalidStructuredDataStopsSaving: Story = {
    play: async ({ canvas, canvasElement }) => {
        await userEvent.click(canvas.getByRole("button", { name: /^Apply now/ }));
        await userEvent.type(canvas.getByRole("textbox", { name: "Link" }), "/apply");
        await userEvent.click(canvas.getByRole("tab", { name: "SEO" }));
        await userEvent.type(canvas.getByRole("textbox", { name: "JSON-LD" }), "invalid");
        await userEvent.click(canvas.getByRole("tab", { name: "Settings" }));

        const save = canvas.getByRole("button", { name: "Save" });
        await userEvent.click(save);
        await expect(within(canvasElement.ownerDocument.body).getByText(/not valid JSON · nothing saved/)).toBeVisible();
        await expect(canvas.getByRole("textbox", { name: "JSON-LD" })).toBeVisible();
        await expect(save).toBeEnabled();
    },
};
