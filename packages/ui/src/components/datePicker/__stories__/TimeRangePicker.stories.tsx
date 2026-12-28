import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";

import { fieldArgTypes, type FieldStoryArgs, splitFieldArgs, StoryField } from "../../../storybook/fieldStoryArgs";
import { useControlledArg } from "../../../storybook/storyArgs";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { TimeRangePicker, type TimeRangePickerProps, type TimeRangePosition } from "../TimeRangePicker";
import styles from "./DatePicker.stories.module.scss";

type TimeRangePickerStoryArgs = TimeRangePickerProps & FieldStoryArgs;

/** Binds the value to its story arg, so the Controls panel drives it and a change on the canvas updates the arg. */
function ControlledTimeRangePicker({ storyId, ...args }: TimeRangePickerStoryArgs & { storyId: string }) {
    const { field, control } = splitFieldArgs(args);
    const [value, setValue] = useControlledArg(control, "value", { id: storyId });
    return (
        <div className={styles.narrow}>
            <StoryField field={field}>
                <TimeRangePicker
                    {...control}
                    value={value}
                    onChange={(next) => {
                        control.onChange(next);
                        setValue(next);
                    }}
                />
            </StoryField>
        </div>
    );
}

const meta = {
    component: TimeRangePicker,
    title: "Building blocks/Form fields/TimeRangePicker",
    decorators: [themeDecorator],
    render: (args, context) => <ControlledTimeRangePicker {...args} storyId={context.id} />,
    args: {
        name: "openingHours",
        label: "Opening hours",
        value: { start: "09:00", end: "17:30" },
        onChange: fn(),
    },
    argTypes: {
        ...fieldArgTypes,
        locale: { control: "select", options: ["en-GB", "en-US", "de-AT", "fr-FR", "ja-JP"] },
        isTimeDisabled: { control: false },
        labels: { control: false },
        className: { control: false },
    },
} satisfies Meta<TimeRangePickerStoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * **Rules**
 * - Always controlled: `value` + `onChange`. The value has a `start` and an `end` as `HH:mm`; an end is `null` while it isn't set.
 * - A typed or chosen range that ends before it starts shows an error and leaves the value unchanged.
 */
export const Default: Story = {
    args: { locale: "en-GB" },
    play: async ({ args, canvas }) => {
        await expect(canvas.getByRole("textbox", { name: "Opening hours Start" })).toHaveValue("09:00");
        await expect(canvas.getByRole("textbox", { name: "Opening hours End" })).toHaveValue("17:30");

        await userEvent.click(canvas.getByRole("button", { name: "Choose end time" }));
        const list = await screen.findByRole("listbox", { name: "Opening hours End" });
        await userEvent.click(within(list).getByRole("option", { name: "18:00" }));
        await waitFor(() => expect(args.onChange).toHaveBeenCalledWith({ start: "09:00", end: "18:00" }));
        await waitFor(() => expect(canvas.getByRole("textbox", { name: "Opening hours End" })).toHaveFocus());

        await userEvent.click(canvas.getByRole("button", { name: "Choose start time" }));
        const startList = await screen.findByRole("listbox", { name: "Opening hours Start" });
        await userEvent.click(within(startList).getByRole("option", { name: "08:00" }));
        await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith({ start: "08:00", end: "18:00" }));
    },
};

/**
 * The ends can be changed in any order. To move the range to the evening, the user can choose the start first, although it is after the
 * end at that moment: it shows an error until the end is changed too.
 */
export const EndsInAnyOrder: Story = {
    args: { locale: "en-GB" },
    play: async ({ args, canvas }) => {
        const start = canvas.getByRole("textbox", { name: "Opening hours Start" });
        await userEvent.click(canvas.getByRole("button", { name: "Choose start time" }));
        const startList = await screen.findByRole("listbox", { name: "Opening hours Start" });
        await userEvent.click(within(startList).getByRole("option", { name: "18:00" }));
        await expect(start).toHaveValue("18:00");
        await expect(start).toHaveAccessibleDescription("The end is before the start.");
        await expect(args.onChange).not.toHaveBeenCalled();

        await waitFor(() => expect(start).toHaveFocus());
        await userEvent.click(canvas.getByRole("button", { name: "Choose end time" }));
        const endList = await screen.findByRole("listbox", { name: "Opening hours End" });
        await userEvent.click(within(endList).getByRole("option", { name: "22:00" }));
        await waitFor(() => expect(args.onChange).toHaveBeenCalledWith({ start: "18:00", end: "22:00" }));
        await expect(args.onChange).toHaveBeenCalledOnce();
        await expect(start).toHaveAccessibleDescription("");
    },
};

/**
 * Each end is typed like in the `TimePicker`. An end before the start stays in its input with an error, until it or the start is
 * corrected, typed or chosen in the list.
 */
export const Typing: Story = {
    args: { locale: "en-GB" },
    play: async ({ args, canvas }) => {
        const start = canvas.getByRole("textbox", { name: "Opening hours Start" });
        const end = canvas.getByRole("textbox", { name: "Opening hours End" });
        await userEvent.clear(end);
        await userEvent.type(end, "830{Enter}");
        await expect(end).toHaveValue("830");
        await expect(end).toHaveAccessibleDescription("The end is before the start.");
        await expect(args.onChange).not.toHaveBeenCalled();

        await userEvent.clear(start);
        await userEvent.type(start, "7:30");
        await userEvent.tab();
        await waitFor(() => expect(args.onChange).toHaveBeenCalledWith({ start: "07:30", end: "08:30" }));
        await expect(args.onChange).toHaveBeenCalledOnce();
        await expect(end).toHaveValue("08:30");

        await userEvent.clear(end);
        await userEvent.type(end, "7:00{Enter}");
        await expect(end).toHaveAccessibleDescription("The end is before the start.");
        await userEvent.click(canvas.getByRole("button", { name: "Choose start time" }));
        const startList = await screen.findByRole("listbox", { name: "Opening hours Start" });
        await userEvent.click(within(startList).getByRole("option", { name: "07:00" }));
        await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith({ start: "07:00", end: "07:00" }));
        await expect(end).toHaveValue("07:00");
    },
};

export const Empty: Story = {
    args: { value: null, locale: "de-AT", placeholder: "hh:mm" },
};

export const Clearable: Story = {
    args: { value: { start: "09:00", end: null }, locale: "en-GB", clearable: true },
    play: async ({ args, canvas }) => {
        const end = canvas.getByRole("textbox", { name: "Opening hours End" });
        await userEvent.type(end, "8:00{Enter}");
        await userEvent.click(canvas.getByRole("button", { name: "Clear" }));
        await waitFor(() => expect(args.onChange).toHaveBeenCalledWith(null));
        await expect(args.onChange).toHaveBeenCalledOnce();
        await expect(end).toHaveValue("");
    },
};

/**
 * `min` and `max` limit both lists to a span of the day, and `timeStep` sets the minutes between two times in them.
 */
export const MinMaxAndStep: Story = {
    args: { locale: "en-GB", min: "06:00", max: "22:00", timeStep: 30, description: "From 06:00 to 22:00" },
    play: async ({ canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Choose start time" }));
        const options = within(await screen.findByRole("listbox")).getAllByRole("option");
        await expect(options).toHaveLength(33);
        await expect(options[0]).toHaveAccessibleName("06:00");
        await userEvent.keyboard("{Escape}");
    },
};

/**
 * `isTimeDisabled` disables times in addition to `min` and `max`. It gets the end too, so a time can be allowed as the start but not as
 * the end, e.g. a shift that starts but never ends at midnight.
 */
export const DisabledTimes: Story = {
    args: {
        locale: "en-GB",
        value: { start: null, end: null },
        isTimeDisabled: (time: string, position: TimeRangePosition) => position === "end" && time === "00:00",
    },
    play: async ({ args, canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Choose end time" }));
        const list = await screen.findByRole("listbox", { name: "Opening hours End" });
        await expect(within(list).getByRole("option", { name: "00:00" })).toHaveAttribute("aria-disabled", "true");
        await userEvent.keyboard("{Escape}");

        const end = canvas.getByRole("textbox", { name: "Opening hours End" });
        await waitFor(() => expect(end).toHaveFocus());
        await userEvent.type(end, "0:00{Enter}");
        await expect(end).toHaveAccessibleDescription("00:00 can't be chosen.");
        await expect(args.onChange).not.toHaveBeenCalled();
    },
};

export const Error: Story = {
    args: {
        value: null,
        required: true,
        state: "error",
        validationMessage: "Enter the opening hours.",
    },
};

export const Disabled: Story = {
    args: { disabled: true },
};

export const ReadOnly: Story = {
    args: { readOnly: true },
};

export const Small: Story = {
    args: { size: "small" },
};
