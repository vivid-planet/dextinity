import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";

import { fieldArgTypes, type FieldStoryArgs, splitFieldArgs, StoryField } from "../../../storybook/fieldStoryArgs";
import { useControlledArg } from "../../../storybook/storyArgs";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { DateTimeRangePicker, type DateTimeRangePickerProps } from "../DateTimeRangePicker";
import styles from "./DateTimeRangePicker.stories.module.scss";

type DateTimeRangePickerStoryArgs = DateTimeRangePickerProps & FieldStoryArgs;

/** Binds the value to its story arg, so the Controls panel drives it and a change on the canvas updates the arg. */
function ControlledDateTimeRangePicker({ storyId, ...args }: DateTimeRangePickerStoryArgs & { storyId: string }) {
    const { field, control } = splitFieldArgs(args);
    const [value, setValue] = useControlledArg(control, "value", { id: storyId });
    return (
        <div className={styles.extraWide}>
            <StoryField field={field}>
                <DateTimeRangePicker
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

const localInstant = (year: number, monthIndex: number, day: number, hours: number, minutes: number) =>
    new Date(year, monthIndex, day, hours, minutes).toISOString();

const meta = {
    component: DateTimeRangePicker,
    title: "Building blocks/Form fields/DateTimeRangePicker",
    decorators: [themeDecorator],
    render: (args, context) => <ControlledDateTimeRangePicker {...args} storyId={context.id} />,
    args: {
        name: "availability",
        label: "Availability",
        value: { start: localInstant(2026, 10, 6, 9, 0), end: localInstant(2026, 10, 12, 17, 30) },
        onChange: fn(),
    },
    argTypes: {
        ...fieldArgTypes,
        months: { control: "radio", options: [1, 2] },
        locale: { control: "select", options: ["en-GB", "en-US", "de-AT", "fr-FR", "ja-JP"] },
        weekStartsOn: { control: "select", options: [0, 1, 2, 3, 4, 5, 6] },
        isDateDisabled: { control: false },
        labels: { control: false },
        className: { control: false },
    },
} satisfies Meta<DateTimeRangePickerStoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * **Rules**
 * - Always controlled: `value` + `onChange`. Both ends are instants as ISO 8601 date-times, shown and edited in the user's time zone –
 *   the format of GraphQL's `DateTime`; `null` means no range.
 * - For whole days without time, such as a holiday, use `DateRangePicker`.
 * - The first click in the calendar chooses the start day, the second the end day. Each end keeps its time.
 */
export const Default: Story = {
    args: { locale: "en-GB" },
    play: async ({ args, canvas }) => {
        await expect(canvas.getByRole("textbox", { name: "Availability Start Time" })).toHaveValue("09:00");
        await expect(canvas.getByRole("textbox", { name: "Availability End Time" })).toHaveValue("17:30");
        await userEvent.click(canvas.getByRole("button", { name: "Choose dates" }));
        const grid = await screen.findByRole("grid", { name: "November 2026" });
        await userEvent.click(within(grid).getByRole("button", { name: "Tuesday, 17 November 2026" }));
        await expect(args.onChange).not.toHaveBeenCalled();
        await userEvent.click(within(grid).getByRole("button", { name: "Monday, 9 November 2026" }));
        await waitFor(() =>
            expect(args.onChange).toHaveBeenCalledWith({ start: localInstant(2026, 10, 9, 9, 0), end: localInstant(2026, 10, 17, 17, 30) }),
        );
        await expect(canvas.getByRole("textbox", { name: "Availability Start" })).toHaveValue("09/11/2026");
        await expect(canvas.getByRole("textbox", { name: "Availability End" })).toHaveValue("17/11/2026");
    },
};

/**
 * A range never ends before it starts. On the start's day, the list of end times disables the times before the start, and a typed end
 * before the start shows an error until either end is corrected. Choosing the same day for both ends in the calendar moves an earlier
 * end time to the start's time.
 */
export const EndBeforeStart: Story = {
    args: { locale: "en-GB", value: { start: localInstant(2026, 10, 6, 9, 0), end: localInstant(2026, 10, 6, 17, 0) } },
    play: async ({ args, canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Choose end time" }));
        const list = await screen.findByRole("listbox", { name: "Availability End Time" });
        const early = within(list).getByRole("option", { name: "08:45" });
        await expect(early).toHaveAttribute("aria-disabled", "true");
        await userEvent.click(early);
        await expect(args.onChange).not.toHaveBeenCalled();
        await expect(within(list).getByRole("option", { name: "09:00" })).not.toHaveAttribute("aria-disabled");
        await userEvent.keyboard("{Escape}");

        const endTime = canvas.getByRole("textbox", { name: "Availability End Time" });
        await userEvent.clear(endTime);
        await userEvent.type(endTime, "8:00");
        await userEvent.tab();
        await expect(endTime).toHaveAccessibleDescription("The end is before the start.");
        await expect(args.onChange).not.toHaveBeenCalled();

        const startTime = canvas.getByRole("textbox", { name: "Availability Start Time" });
        await userEvent.clear(startTime);
        await userEvent.type(startTime, "7:30");
        await userEvent.tab();
        await waitFor(() =>
            expect(args.onChange).toHaveBeenLastCalledWith({ start: localInstant(2026, 10, 6, 7, 30), end: localInstant(2026, 10, 6, 8, 0) }),
        );
        await expect(endTime).toHaveValue("08:00");
    },
};

/**
 * Each day and time can be typed. A time typed before its day is kept for the day typed or chosen next; without a time, it is midnight.
 */
export const Typing: Story = {
    args: { locale: "de-AT", value: null, placeholder: "TT.MM.JJJJ", timePlaceholder: "hh:mm" },
    play: async ({ args, canvas }) => {
        await userEvent.type(canvas.getByRole("textbox", { name: "Availability Start Time" }), "8:15");
        await userEvent.type(canvas.getByRole("textbox", { name: "Availability Start" }), "20.11.2026");
        await userEvent.tab();
        await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith({ start: localInstant(2026, 10, 20, 8, 15), end: null }));

        const end = canvas.getByRole("textbox", { name: "Availability End" });
        await userEvent.type(end, "2.11.2026");
        await userEvent.tab();
        await expect(end).toHaveAccessibleDescription("The end is before the start.");
        await expect(args.onChange).toHaveBeenCalledTimes(1);
        await userEvent.clear(end);
        await userEvent.type(end, "22.11.2026");
        await userEvent.tab();
        await waitFor(() =>
            expect(args.onChange).toHaveBeenLastCalledWith({ start: localInstant(2026, 10, 20, 8, 15), end: localInstant(2026, 10, 22, 0, 0) }),
        );

        const endTime = canvas.getByRole("textbox", { name: "Availability End Time" });
        await userEvent.clear(endTime);
        await userEvent.type(endTime, "noon{Enter}");
        await expect(endTime).toHaveAccessibleDescription("Enter a time like 14:30.");
        await userEvent.clear(endTime);
        await userEvent.type(endTime, "1830{Enter}");
        await waitFor(() =>
            expect(args.onChange).toHaveBeenLastCalledWith({ start: localInstant(2026, 10, 20, 8, 15), end: localInstant(2026, 10, 22, 18, 30) }),
        );
    },
};

/**
 * The clock buttons open a list of times every `timeStep` minutes for their end. Alt + Arrow Down opens the list from a time input.
 */
export const TimeList: Story = {
    args: { locale: "en-GB", timeStep: 30 },
    play: async ({ args, canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Choose start time" }));
        const list = await screen.findByRole("listbox", { name: "Availability Start Time" });
        await expect(within(list).getAllByRole("option")).toHaveLength(48);
        await waitFor(() => expect(within(list).getByRole("option", { name: "09:00" })).toHaveFocus());
        await userEvent.keyboard("{ArrowDown}{Enter}");
        await waitFor(() =>
            expect(args.onChange).toHaveBeenCalledWith({ start: localInstant(2026, 10, 6, 9, 30), end: localInstant(2026, 10, 12, 17, 30) }),
        );
        await waitFor(() => expect(canvas.getByRole("textbox", { name: "Availability Start Time" })).toHaveFocus());

        await userEvent.click(canvas.getByRole("textbox", { name: "Availability End Time" }));
        await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
        await userEvent.click(await screen.findByRole("option", { name: "18:00" }));
        await waitFor(() =>
            expect(args.onChange).toHaveBeenLastCalledWith({ start: localInstant(2026, 10, 6, 9, 30), end: localInstant(2026, 10, 12, 18, 0) }),
        );
        await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
    },
};

export const OneMonth: Story = {
    args: { months: 1 },
};

export const Clearable: Story = {
    args: { clearable: true },
};

export const MinAndMax: Story = {
    args: { min: "2026-11-02", max: "2027-01-31", description: "Until the end of January" },
};

/**
 * `isDateDisabled` disables more days, such as weekends, and gets where a day would lie in the range, as in `DateRangePicker`. A rule
 * that ignores the position also applies to the days between the ends.
 */
export const DisabledDates: Story = {
    args: {
        locale: "en-GB",
        value: { start: localInstant(2027, 7, 2, 9, 0), end: localInstant(2027, 7, 6, 17, 0) },
        isDateDisabled: (date: string) => [0, 6].includes(new Date(date).getUTCDay()),
        description: "Weekdays only, not over a weekend",
    },
    play: async ({ args, canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Choose dates" }));
        const grid = await screen.findByRole("grid", { name: "August 2027" });
        await expect(within(grid).getByRole("button", { name: "Saturday, 7 August 2027" })).toHaveAttribute("aria-disabled", "true");
        await userEvent.keyboard("{Escape}");
        const start = canvas.getByRole("textbox", { name: "Availability Start" });
        await waitFor(() => expect(start).toHaveFocus());

        const end = canvas.getByRole("textbox", { name: "Availability End" });
        await userEvent.clear(end);
        await userEvent.type(end, "10/08/2027");
        await userEvent.tab();
        await expect(end).toHaveAccessibleDescription("The range can't include 07/08/2027.");
        await expect(args.onChange).not.toHaveBeenCalled();
        await userEvent.click(end);
        await userEvent.keyboard("{Escape}");
        await expect(end).toHaveValue("06/08/2027");

        await userEvent.clear(start);
        await userEvent.type(start, "09/08/2027");
        await userEvent.tab();
        await expect(start).toHaveAccessibleDescription("The end is before the start.");
        await userEvent.clear(end);
        await userEvent.type(end, "13/08/2027");
        await userEvent.tab();
        await waitFor(() =>
            expect(args.onChange).toHaveBeenCalledWith({ start: localInstant(2027, 7, 9, 9, 0), end: localInstant(2027, 7, 13, 17, 0) }),
        );
        await expect(args.onChange).toHaveBeenCalledOnce();
        await expect(start).toHaveAccessibleDescription("Weekdays only, not over a weekend");
    },
};

export const Error: Story = {
    args: {
        value: { start: localInstant(2026, 10, 6, 9, 0), end: null },
        required: true,
        state: "error",
        validationMessage: "Choose when the offer ends.",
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
