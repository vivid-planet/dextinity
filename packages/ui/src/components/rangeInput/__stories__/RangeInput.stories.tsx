import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";

import { type FieldStoryArgs, groupFieldArgTypes, splitFieldArgs, StoryField } from "../../../storybook/fieldStoryArgs";
import { useControlledArg } from "../../../storybook/storyArgs";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { RangeInput, type RangeInputProps } from "../RangeInput";

type RangeInputStoryArgs = RangeInputProps & FieldStoryArgs;

/** Binds the value to its story arg, so the Controls panel drives it and a change on the canvas updates the arg. */
function ControlledRangeInput({ storyId, ...args }: RangeInputStoryArgs & { storyId: string }) {
    const { field, control } = splitFieldArgs(args, ["prefix", "suffix"]);
    const [value, setValue] = useControlledArg(control, "value", { id: storyId });
    return (
        <StoryField field={field} layout="group">
            <RangeInput
                {...control}
                value={value}
                onChange={(next) => {
                    control.onChange(next);
                    setValue(next);
                }}
            />
        </StoryField>
    );
}

const meta = {
    component: RangeInput,
    title: "Building blocks/Form fields/RangeInput",
    decorators: [themeDecorator],
    tags: ["forced-colors"],
    render: (args, context) => <ControlledRangeInput {...args} storyId={context.id} />,
    args: {
        name: "price",
        label: "Price",
        value: { start: 20, end: 60 },
        locale: "en-US",
        onChange: fn(),
    },
    argTypes: {
        ...groupFieldArgTypes,
        prefix: { control: "text" },
        suffix: { control: "text" },
        className: { control: false },
        style: { control: false },
        slotProps: { control: false },
    },
} satisfies Meta<RangeInputStoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * Put it in a `Field` with `layout="group"` for the label, description, and validation message:
 * `<Field label="Price" layout="group"><RangeInput … /></Field>`.
 *
 * **Rules**
 * - Always controlled: `value` + `onChange`, `null` while both ends are empty; an end is `null` while its input is empty.
 * - Put the unit in `suffix`, not in the label.
 */
export const Default: Story = {
    play: async ({ args, canvas }) => {
        await expect(canvas.getByRole("group", { name: "Price" })).toBeInTheDocument();
        const startInput = canvas.getByRole("textbox", { name: "Price From" });
        await userEvent.clear(startInput);
        await userEvent.type(startInput, "30");
        await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith({ start: 30, end: 60 }));

        const endInput = canvas.getByRole("textbox", { name: "Price To" });
        await userEvent.clear(endInput);
        await userEvent.type(endInput, "80");
        await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith({ start: 30, end: 80 }));
    },
};

/**
 * Either end can stay empty, e.g. for "at least" or "at most". Clearing both sets the value to `null`.
 */
export const OpenEnded: Story = {
    args: { value: null },
    play: async ({ args, canvas }) => {
        const endInput = canvas.getByRole("textbox", { name: "Price To" });
        await userEvent.type(endInput, "50");
        await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith({ start: null, end: 50 }));
        await userEvent.clear(endInput);
        await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith(null));
    },
};

/**
 * The start never ends up above the end: when an input loses focus, a start above the end is lowered to the end, and an end below the
 * start is raised to the start.
 */
export const KeepsOrder: Story = {
    play: async ({ args, canvas }) => {
        const startInput = canvas.getByRole("textbox", { name: "Price From" });
        await userEvent.clear(startInput);
        await userEvent.type(startInput, "90");
        await userEvent.tab();
        await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith({ start: 60, end: 60 }));
        await expect(startInput).toHaveValue("60");
    },
};

/**
 * A slider below the inputs picks the range from `min` to `max` by dragging or with the keyboard: each thumb is a stop in the tab order,
 * arrow keys move it by `step`, Home and End to the ends.
 */
export const WithSlider: Story = {
    args: { slider: true, min: 0, max: 200, step: 5, prefix: "€" },
    play: async ({ args, canvas }) => {
        const startThumb = canvas.getByRole("slider", { name: "Price From" });
        await userEvent.click(canvas.getByRole("textbox", { name: "Price To" }));
        await userEvent.tab();
        await expect(startThumb).toHaveFocus();
        await userEvent.keyboard("{ArrowRight}");
        await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith({ start: 25, end: 60 }));
        await expect(canvas.getByRole("textbox", { name: "Price From" })).toHaveValue("25");

        await userEvent.tab();
        await expect(canvas.getByRole("slider", { name: "Price To" })).toHaveFocus();
        await userEvent.keyboard("{End}");
        await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith({ start: 25, end: 200 }));
        await expect(canvas.getByRole("textbox", { name: "Price To" })).toHaveValue("200");
    },
};

/**
 * A unit after each input.
 */
export const WithUnit: Story = {
    args: { label: "Weight", name: "weight", value: { start: 1.5, end: 4 }, decimals: 1, step: 0.5, min: 0, suffix: "kg" },
};

export const Disabled: Story = {
    args: { disabled: true, slider: true },
};

export const ReadOnly: Story = {
    args: { readOnly: true, slider: true },
};

/**
 * **Rules**
 * - Say what is missing and how to fix it.
 */
export const Error: Story = {
    args: { value: { start: 0, end: 5 }, state: "error", validationMessage: "Enter a range of at least 10 €." },
    play: async ({ canvas }) => {
        for (const input of canvas.getAllByRole("textbox")) {
            await expect(input).toBeInvalid();
            await expect(input).toHaveAccessibleDescription("Enter a range of at least 10 €.");
        }
    },
};
