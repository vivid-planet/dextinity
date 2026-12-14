import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";

import { fieldArgTypes, type FieldStoryArgs, hasFieldArgs, splitFieldArgs, StoryField } from "../../../storybook/fieldStoryArgs";
import { useControlledArg } from "../../../storybook/storyArgs";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { Icon } from "../../icon/Icon";
import { RangeSlider, type RangeSliderProps } from "../RangeSlider";

const iconOptions = {
    Image: <Icon name="image" />,
    Gallery: <Icon name="images" />,
};

type RangeSliderStoryArgs = RangeSliderProps & Pick<FieldStoryArgs, "label" | "description" | "validationMessage" | "state">;

/**
 * Binds the value to its story arg, so the Controls panel drives it and a change on the canvas updates the arg. With a field arg, it
 * puts the slider in a `Field` with `layout="group"`.
 */
function ControlledRangeSlider({ storyId, ...args }: RangeSliderStoryArgs & { storyId: string }) {
    const { field, control } = splitFieldArgs(args);
    const [value, setValue] = useControlledArg(control, "value", { id: storyId });
    const slider = (
        <RangeSlider
            {...control}
            value={value}
            onChange={(next) => {
                control.onChange(next);
                setValue(next);
            }}
        />
    );
    return hasFieldArgs(field) ? (
        <StoryField field={field} layout="group">
            {slider}
        </StoryField>
    ) : (
        slider
    );
}

const meta = {
    component: RangeSlider,
    title: "Building blocks/Form fields/RangeSlider",
    decorators: [themeDecorator],
    tags: ["forced-colors"],
    args: {
        "aria-label": "Price",
        value: { start: 20, end: 60 },
        onChange: fn(),
    },
    argTypes: {
        label: fieldArgTypes.label,
        description: fieldArgTypes.description,
        validationMessage: fieldArgTypes.validationMessage,
        state: fieldArgTypes.state,
        startIcon: { control: "select", options: Object.keys(iconOptions), mapping: iconOptions },
        endIcon: { control: "select", options: Object.keys(iconOptions), mapping: iconOptions },
        className: { control: false },
        slotProps: { control: false },
    },
    render: (args, context) => <ControlledRangeSlider {...args} storyId={context.id} />,
} satisfies Meta<RangeSliderStoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * **Rules**
 *
 * - Always controlled: `value` + `onChange`, with a `start` and an `end`.
 * - On its own, name the slider with `aria-label`; in a form, put it in a `Field` with `layout="group"`, whose label names it.
 * - To let users type exact numbers, use `RangeInput` with `slider`.
 */
export const Default: Story = {};

/**
 * Each thumb is a stop in the tab order. Arrow keys move the focused thumb by `step`, Home and End to the ends; a thumb pushes the other
 * one along instead of passing it.
 */
export const Keyboard: Story = {
    play: async ({ args, canvas }) => {
        await userEvent.tab();
        const startThumb = canvas.getByRole("slider", { name: "Price From" });
        await expect(startThumb).toHaveFocus();
        await userEvent.keyboard("{ArrowRight}");
        await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith({ start: 21, end: 60 }));

        await userEvent.tab();
        const endThumb = canvas.getByRole("slider", { name: "Price To" });
        await expect(endThumb).toHaveFocus();
        await userEvent.keyboard("{End}");
        await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith({ start: 21, end: 100 }));

        await userEvent.keyboard("{Home}");
        await waitFor(() => {
            const [{ start, end }] = args.onChange.mock.lastCall ?? [];
            expect(start).toBeLessThanOrEqual(end);
        });
    },
};

export const WithIcons: Story = {
    args: { startIcon: <Icon name="image" />, endIcon: <Icon name="images" /> },
};

/**
 * A visible label above the slider, e.g. in a form: `<Field label="Price" layout="group"><RangeSlider … /></Field>`.
 */
export const WithLabel: Story = {
    args: { "aria-label": undefined, label: "Price" },
    play: async ({ canvas }) => {
        await expect(canvas.getByRole("group", { name: "Price" })).toBeInTheDocument();
        await expect(canvas.getByRole("slider", { name: "Price From" })).toBeInTheDocument();
        await expect(canvas.getByRole("slider", { name: "Price To" })).toBeInTheDocument();
    },
};

export const Disabled: Story = {
    args: { disabled: true },
};

/**
 * **Rules**
 * - Say what is missing and how to fix it.
 */
export const Error: Story = {
    args: {
        "aria-label": undefined,
        label: "Price",
        value: { start: 0, end: 100 },
        state: "error",
        validationMessage: "Narrow the range to find fewer products.",
    },
    play: async ({ canvas }) => {
        for (const thumb of canvas.getAllByRole("slider")) {
            await expect(thumb).toBeInvalid();
            await expect(thumb).toHaveAccessibleDescription("Narrow the range to find fewer products.");
        }
    },
};
