import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";

import { fieldArgTypes, type FieldStoryArgs, splitFieldArgs, StoryField } from "../../../storybook/fieldStoryArgs";
import { useControlledArg } from "../../../storybook/storyArgs";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { TimePicker, type TimePickerProps } from "../TimePicker";
import styles from "./DatePicker.stories.module.scss";

type TimePickerStoryArgs = TimePickerProps & FieldStoryArgs;

/** Binds the value to its story arg, so the Controls panel drives it and a change on the canvas updates the arg. */
function ControlledTimePicker({ storyId, ...args }: TimePickerStoryArgs & { storyId: string }) {
    const { field, control } = splitFieldArgs(args);
    const [value, setValue] = useControlledArg(control, "value", { id: storyId });
    return (
        <div className={styles.narrow}>
            <StoryField field={field}>
                <TimePicker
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
    component: TimePicker,
    title: "Building blocks/Form fields/TimePicker",
    decorators: [themeDecorator],
    render: (args, context) => <ControlledTimePicker {...args} storyId={context.id} />,
    args: {
        name: "opensAt",
        label: "Opens at",
        value: "08:30",
        onChange: fn(),
    },
    argTypes: {
        ...fieldArgTypes,
        locale: { control: "select", options: ["en-GB", "en-US", "de-AT", "fr-FR", "ja-JP"] },
        isTimeDisabled: { control: false },
        labels: { control: false },
        className: { control: false },
    },
} satisfies Meta<TimePickerStoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * **Rules**
 * - Always controlled: `value` + `onChange`. The value is a time of day as `HH:mm`, without a day or time zone – such as opening hours
 *   or a daily schedule.
 * - For a point in time, such as a publication date and time, use `DateTimePicker`.
 */
export const Default: Story = {
    args: { locale: "en-GB" },
    play: async ({ args, canvas }) => {
        const input = canvas.getByRole("textbox", { name: "Opens at" });
        await expect(input).toHaveValue("08:30");
        await userEvent.click(canvas.getByRole("button", { name: "Choose time" }));
        const list = await screen.findByRole("listbox", { name: "Opens at" });
        const chosen = within(list).getByRole("option", { name: "08:30" });
        await expect(chosen).toHaveAttribute("aria-selected", "true");
        await waitFor(() => expect(chosen).toHaveFocus());
        await userEvent.keyboard("{ArrowDown}{PageDown}");
        await waitFor(() => expect(within(list).getByRole("option", { name: "09:45" })).toHaveFocus());
        await userEvent.keyboard("{Enter}");
        await waitFor(() => expect(args.onChange).toHaveBeenCalledWith("09:45"));
        await waitFor(() => expect(input).toHaveFocus());
        await expect(input).toHaveValue("09:45");

        await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
        await userEvent.click(await screen.findByRole("option", { name: "13:00" }));
        await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith("13:00"));
        await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
    },
};

/**
 * The time is typed with or without separator, in 24 hours or with am/pm: `14:45`, `1445`, `2:45 pm`. It is shown in the locale's
 * clock. Text that isn't a time stays in the input with an error until it is corrected.
 */
export const Typing: Story = {
    args: { locale: "en-US" },
    play: async ({ args, canvas }) => {
        const input = canvas.getByRole("textbox", { name: "Opens at" });
        await expect(input).toHaveValue("08:30 AM");
        await userEvent.clear(input);
        await userEvent.type(input, "1445");
        await userEvent.tab();
        await waitFor(() => expect(args.onChange).toHaveBeenCalledWith("14:45"));
        await expect(input).toHaveValue("02:45 PM");

        await userEvent.clear(input);
        await userEvent.type(input, "noon{Enter}");
        await expect(input).toHaveValue("noon");
        await expect(input).toHaveAccessibleDescription("Enter a time like 02:30 PM.");
        await expect(args.onChange).toHaveBeenCalledTimes(1);
    },
};

/**
 * `timeStep` sets the minutes between two times in the list.
 */
export const TimeStep: Story = {
    args: { locale: "en-GB", timeStep: 30 },
    play: async ({ canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Choose time" }));
        const list = await screen.findByRole("listbox");
        await expect(within(list).getAllByRole("option")).toHaveLength(48);
        await userEvent.keyboard("{Escape}");
    },
};

export const Empty: Story = {
    args: { value: null, locale: "de-AT", placeholder: "hh:mm" },
};

export const Clearable: Story = {
    args: { clearable: true },
    play: async ({ args, canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Clear" }));
        await waitFor(() => expect(args.onChange).toHaveBeenCalledWith(null));
        await expect(canvas.getByRole("textbox", { name: "Opens at" })).toHaveValue("");
        await expect(canvas.queryByRole("button", { name: "Clear" })).not.toBeInTheDocument();
    },
};

/**
 * `min` and `max` limit the list of times to a span of the day, e.g. office hours. A typed time outside them shows an error.
 */
export const MinAndMax: Story = {
    args: { locale: "en-GB", min: "08:00", max: "18:00", description: "From 08:00 to 18:00" },
    play: async ({ args, canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Choose time" }));
        const list = await screen.findByRole("listbox");
        const options = within(list).getAllByRole("option");
        await expect(options).toHaveLength(41);
        await expect(options[0]).toHaveAccessibleName("08:00");
        await expect(options.at(-1)).toHaveAccessibleName("18:00");
        await userEvent.keyboard("{Escape}");

        const input = canvas.getByRole("textbox", { name: "Opens at" });
        await userEvent.clear(input);
        await userEvent.type(input, "19:00");
        await userEvent.tab();
        await expect(input).toHaveAccessibleDescription("Choose a time from 08:00 to 18:00.");
        await expect(args.onChange).not.toHaveBeenCalled();
    },
};

/**
 * `isTimeDisabled` disables times in addition to `min` and `max`, such as a lunch break. Disabled times can't be chosen in the list, and
 * a typed one shows an error.
 */
export const DisabledTimes: Story = {
    args: {
        locale: "en-GB",
        isTimeDisabled: (time: string) => time >= "12:00" && time < "13:00",
        description: "Not during the lunch break",
    },
    play: async ({ args, canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Choose time" }));
        const list = await screen.findByRole("listbox", { name: "Opens at" });
        const lunch = within(list).getByRole("option", { name: "12:15" });
        await expect(lunch).toHaveAttribute("aria-disabled", "true");
        await userEvent.click(lunch);
        await expect(args.onChange).not.toHaveBeenCalled();
        await expect(within(list).getByRole("option", { name: "13:00" })).not.toHaveAttribute("aria-disabled");
        await userEvent.keyboard("{Escape}");

        const input = canvas.getByRole("textbox", { name: "Opens at" });
        await userEvent.clear(input);
        await userEvent.type(input, "12:30");
        await userEvent.tab();
        await expect(input).toHaveAccessibleDescription("12:30 can't be chosen.");
        await expect(args.onChange).not.toHaveBeenCalled();
    },
};

export const Error: Story = {
    args: {
        value: null,
        required: true,
        state: "error",
        validationMessage: "Choose when the shop opens.",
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
