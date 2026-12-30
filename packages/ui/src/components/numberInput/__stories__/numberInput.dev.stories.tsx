import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";

import { fieldArgTypes, type FieldStoryArgs, splitFieldArgs, StoryField } from "../../../storybook/fieldStoryArgs";
import { useControlledArg } from "../../../storybook/storyArgs";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { NumberInput, type NumberInputProps } from "../NumberInput";

const meta = {
    component: NumberInput,
    title: "Building blocks/Form fields/NumberInput",
    tags: ["development", "!autodocs", "!manifest"],
    decorators: [themeDecorator],
    render: (args, context) => {
        const { field, control } = splitFieldArgs(args);
        const [value, setValue] = useControlledArg(control, "value", context);
        return (
            <StoryField field={field}>
                <NumberInput
                    {...control}
                    value={value}
                    onChange={(next) => {
                        control.onChange(next);
                        setValue(next);
                    }}
                />
            </StoryField>
        );
    },
    args: { label: "Price", value: 1234, decimals: 2, locale: "en-US", onChange: fn() },
    argTypes: { ...fieldArgTypes, className: { control: false } },
} satisfies Meta<NumberInputProps & FieldStoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const DecimalSignOfAnotherLocaleTyped: Story = {
    play: async ({ args, canvas }) => {
        const input = canvas.getByRole("textbox", { name: "Price" });
        await userEvent.clear(input);
        await userEvent.type(input, "8,20");
        await expect(args.onChange).toHaveBeenLastCalledWith(8.2);
        await userEvent.tab();
        await expect(input).toHaveValue("8.20");
    },
};

export const DecimalSignOfAnotherLocalePasted: Story = {
    play: async ({ args, canvas }) => {
        const input = canvas.getByRole("textbox", { name: "Price" });
        await userEvent.clear(input);
        await userEvent.click(input);
        await userEvent.paste("8,20");
        await expect(args.onChange).toHaveBeenLastCalledWith(8.2);
        await userEvent.tab();
        await expect(input).toHaveValue("8.20");
    },
};

export const DecimalSignOfAnotherLocaleAfterGroupSeparator: Story = {
    args: { decimals: undefined },
    play: async ({ args, canvas }) => {
        const input = canvas.getByRole("textbox", { name: "Price" });
        await expect(input).toHaveValue("1,234");
        await userEvent.type(input, ",50");
        await expect(args.onChange).toHaveBeenLastCalledWith(1234.5);
    },
};

export const ThirdDecimalPlaceTypedAndDeleted: Story = {
    play: async ({ args, canvas }) => {
        const input = canvas.getByRole("textbox", { name: "Price" });
        await userEvent.clear(input);
        await userEvent.type(input, "8,200{Backspace}");
        await expect(args.onChange).toHaveBeenLastCalledWith(8.2);
    },
};

export const GroupSeparatorTyped: Story = {
    play: async ({ args, canvas }) => {
        const input = canvas.getByRole("textbox", { name: "Price" });
        await userEvent.clear(input);
        await userEvent.type(input, "1,234,567");
        await expect(args.onChange).toHaveBeenLastCalledWith(1234567);
        await userEvent.tab();
        await expect(input).toHaveValue("1,234,567.00");
    },
};

export const DigitDeletedAfterGroupSeparator: Story = {
    args: { decimals: 0 },
    play: async ({ args, canvas }) => {
        const input = canvas.getByRole("textbox", { name: "Price" });
        await userEvent.type(input, "{Backspace}");
        await expect(args.onChange).toHaveBeenLastCalledWith(123);
        await userEvent.tab();
        await expect(input).toHaveValue("123");
    },
};
