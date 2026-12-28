import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";

import { themeDecorator } from "../../../storybook/themeDecorator";
import { Field } from "../../field/Field";
import { TimeRangePicker, type TimeRangePickerProps } from "../TimeRangePicker";
import styles from "./DatePicker.stories.module.scss";

function StatefulTimeRangePicker(props: TimeRangePickerProps) {
    const [value, setValue] = useState(props.value);
    return (
        <div className={styles.narrow}>
            <Field label="Opening hours">
                <TimeRangePicker
                    {...props}
                    value={value}
                    onChange={(next) => {
                        props.onChange(next);
                        setValue(next);
                    }}
                />
            </Field>
        </div>
    );
}

const meta = {
    component: TimeRangePicker,
    title: "Building blocks/Form fields/TimeRangePicker",
    tags: ["development", "!autodocs", "!manifest"],
    decorators: [themeDecorator],
    render: (args) => <StatefulTimeRangePicker {...args} />,
    args: { name: "openingHours", value: { start: "09:00", end: "17:00" }, locale: "en-GB", onChange: fn() },
    argTypes: { value: { control: false } },
} satisfies Meta<typeof TimeRangePicker>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * A click on the button of the other list opens that list and moves focus into it, so the arrow keys work in it.
 */
export const SwitchBetweenTheLists: Story = {
    play: async ({ canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Choose start time" }));
        const startList = await screen.findByRole("listbox", { name: "Opening hours Start" });
        await waitFor(() => expect(within(startList).getByRole("option", { name: "09:00" })).toHaveFocus());

        await userEvent.click(canvas.getByRole("button", { name: "Choose end time" }));
        await waitFor(() => expect(startList).not.toBeInTheDocument());
        const endList = await screen.findByRole("listbox", { name: "Opening hours End" });
        await waitFor(() => expect(within(endList).getByRole("option", { name: "17:00" })).toHaveFocus());
    },
};
