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
 * A new `min` or `max` while the list is open keeps the focused time, so Enter chooses the time that has the focus.
 */
export const LimitsChangeWhileTheListIsOpen: Story = {
    args: { value: "12:00", min: "08:00" },
    play: async ({ args, canvas, id }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Choose time" }));
        const list = await screen.findByRole("listbox");
        await waitFor(() => expect(within(list).getByRole("option", { name: "12:00" })).toHaveFocus());
        updateStoryArgs(id, { min: "09:00" });
        await waitFor(() => expect(within(list).queryByRole("option", { name: "08:00" })).not.toBeInTheDocument());
        await userEvent.keyboard("{Enter}");
        await waitFor(() => expect(args.onChange).toHaveBeenCalledWith("12:00"));
    },
};
