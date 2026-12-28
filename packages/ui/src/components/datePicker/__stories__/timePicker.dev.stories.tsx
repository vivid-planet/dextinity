import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";

import { updateStoryArgs } from "../../../storybook/storyArgs";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { Field } from "../../field/Field";
import { TimePicker } from "../TimePicker";
import styles from "./DatePicker.stories.module.scss";

const meta = {
    component: TimePicker,
    title: "Building blocks/Form fields/TimePicker",
    tags: ["development", "!autodocs", "!manifest"],
    decorators: [themeDecorator],
    render: (args) => (
        <div className={styles.narrow}>
            <Field label="Opens at">
                <TimePicker {...args} />
            </Field>
        </div>
    ),
    args: { name: "opensAt", value: null, locale: "en-GB", onChange: fn() },
} satisfies Meta<typeof TimePicker>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * A `min` between two steps starts the list, and the steps count from it.
 */
export const ListStartsAtAMinBetweenSteps: Story = {
    args: { min: "08:10", max: "08:40" },
    play: async ({ canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Choose time" }));
        const list = await screen.findByRole("listbox");
        const options = within(list).getAllByRole("option");
        await expect(options.map((option) => option.textContent)).toEqual(["08:10", "08:25", "08:40"]);
    },
};

/**
 * A `min` that changes while the list is open keeps the focused time, so Enter chooses it. When the change removes the focused time, the
 * closest time gets the focus.
 */
export const MinChangesWhileTheListIsOpen: Story = {
    args: { value: "12:00", min: "08:00" },
    play: async ({ args, canvas, id }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Choose time" }));
        await waitFor(() => expect(screen.getByRole("option", { name: "12:00" })).toHaveFocus());

        updateStoryArgs(id, { min: "09:00" });
        await waitFor(() => expect(screen.queryByRole("option", { name: "08:00" })).not.toBeInTheDocument());
        await expect(screen.getByRole("option", { name: "12:00" })).toHaveFocus();
        await userEvent.keyboard("{Enter}");
        await expect(args.onChange).toHaveBeenLastCalledWith("12:00");

        await userEvent.click(canvas.getByRole("button", { name: "Choose time" }));
        await waitFor(() => expect(screen.getByRole("option", { name: "12:00" })).toHaveFocus());
        updateStoryArgs(id, { min: "13:00" });
        await waitFor(() => expect(screen.getByRole("option", { name: "13:00" })).toHaveFocus());
        await userEvent.keyboard("{ArrowDown}{Enter}");
        await expect(args.onChange).toHaveBeenLastCalledWith("13:15");
    },
};
