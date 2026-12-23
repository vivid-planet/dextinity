import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, spyOn, userEvent, waitFor, within } from "storybook/test";

import { fieldArgTypes, type FieldStoryArgs, splitFieldArgs, StoryField } from "../../../storybook/fieldStoryArgs";
import { useControlledArg } from "../../../storybook/storyArgs";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { ColorPicker, type ColorPickerProps } from "../ColorPicker";
import styles from "./ColorPicker.stories.module.scss";

type ColorPickerStoryArgs = ColorPickerProps & FieldStoryArgs;

/** Binds the value to its story arg, so the Controls panel drives it and a change on the canvas updates the arg. */
function ControlledColorPicker({ storyId, ...args }: ColorPickerStoryArgs & { storyId: string }) {
    const { field, control } = splitFieldArgs(args);
    const [value, setValue] = useControlledArg(control, "value", { id: storyId });
    return (
        <div className={styles.narrow}>
            <StoryField field={field}>
                <ColorPicker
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

const brandPresets = [
    { value: "#0d9488", label: "Teal" },
    { value: "#2563eb", label: "Blue" },
    { value: "#7c3aed", label: "Violet" },
    { value: "#db2777", label: "Pink" },
    { value: "#ea580c", label: "Orange" },
    { value: "#ca8a04", label: "Yellow" },
    { value: "#16a34a", label: "Green" },
    { value: "#1f2937", label: "Ink" },
];

const meta = {
    component: ColorPicker,
    title: "Building blocks/Form fields/ColorPicker",
    decorators: [themeDecorator],
    tags: ["forced-colors"],
    render: (args, context) => <ControlledColorPicker {...args} storyId={context.id} />,
    args: {
        name: "accentColor",
        label: "Accent color",
        value: "#0d9488",
        onChange: fn(),
    },
    argTypes: {
        ...fieldArgTypes,
        value: { control: "color" },
        presets: { control: false },
        labels: { control: false },
        className: { control: false },
    },
} satisfies Meta<ColorPickerStoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * Put it in a `Field` for the label, description, and validation message: `<Field label="Accent color"><ColorPicker … /></Field>`.
 * The swatch opens the picker; typed text that is no hex color shows its error as the field's validation message.
 *
 * **Rules**
 * - Always controlled: `value` + `onChange`. The value is `#rrggbb` in lowercase, or `null` with `clearable`.
 * - Offer the colors of the brand or the design in `presets`, so most choices take one click.
 */
export const Default: Story = {
    play: async ({ args, canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Choose color" }));
        const area = await screen.findByRole("slider", { name: "Saturation and brightness" });
        await waitFor(() => expect(area).toHaveFocus());
        await expect(screen.getByRole("slider", { name: "Hue" })).toHaveAttribute("aria-valuenow", "175");
        await userEvent.keyboard("{Escape}");
        await waitFor(() => expect(screen.queryByRole("slider")).not.toBeInTheDocument());
        await waitFor(() => expect(canvas.getByRole("textbox", { name: "Accent color" })).toHaveFocus());
        await expect(args.onChange).not.toHaveBeenCalled();
    },
};

/**
 * A hex code is read on blur or Enter, in three or six digits, with or without `#`, and shown as `#rrggbb`. Text that is no hex color
 * stays in the field with an error, and the value stays as it was until the text is corrected; Escape brings the value's text back.
 */
export const Typing: Story = {
    play: async ({ args, canvas }) => {
        const input = canvas.getByRole("textbox", { name: "Accent color" });
        await userEvent.clear(input);
        await userEvent.type(input, "ABC");
        await userEvent.tab();
        await waitFor(() => expect(args.onChange).toHaveBeenCalledWith("#aabbcc"));
        await expect(input).toHaveValue("#aabbcc");

        await userEvent.clear(input);
        await userEvent.type(input, "#12345{Enter}");
        await expect(input).toHaveValue("#12345");
        await expect(input).toHaveAttribute("aria-invalid", "true");
        await expect(input).toHaveAccessibleDescription("Enter a hex color like #1a2b3c.");
        await expect(args.onChange).toHaveBeenCalledTimes(1);

        await userEvent.keyboard("{Escape}");
        await expect(input).toHaveValue("#aabbcc");
        await expect(input).not.toHaveAttribute("aria-invalid");

        await userEvent.clear(input);
        await userEvent.tab();
        await expect(input).toHaveValue("#aabbcc");
        await expect(args.onChange).toHaveBeenCalledTimes(1);
    },
};

/**
 * In the area, Arrow Left and Right change the saturation, Arrow Up and Down the brightness, with Shift in steps of 10; Page Up and Page
 * Down change the brightness by 10, Home and End set the saturation to none or full. On the hue slider, the arrow keys and Page Up and
 * Down change the hue; Home and End go to its ends. Alt + Arrow Down opens the picker from the input; Escape closes it.
 */
export const Keyboard: Story = {
    args: { value: "#ff0000" },
    play: async ({ args, canvas }) => {
        const input = canvas.getByRole("textbox", { name: "Accent color" });
        input.focus();
        await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
        const area = await screen.findByRole("slider", { name: "Saturation and brightness" });
        await waitFor(() => expect(area).toHaveFocus());
        await expect(area).toHaveAttribute("aria-valuetext", "Saturation 100 %, brightness 100 %");

        await userEvent.keyboard("{Home}");
        await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith("#ffffff"));
        await userEvent.keyboard("{Shift>}{ArrowDown}{/Shift}{ArrowRight}");
        await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith("#e6e3e3"));
        await expect(area).toHaveAttribute("aria-valuetext", "Saturation 1 %, brightness 90 %");

        // A gray loses its hue in hex; the picker keeps the hue, so the saturation brings back red
        await userEvent.keyboard("{End}");
        await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith("#e60000"));

        await userEvent.tab();
        const hue = screen.getByRole("slider", { name: "Hue" });
        await expect(hue).toHaveFocus();
        await userEvent.keyboard("{PageUp}{PageUp}{PageUp}{PageUp}{PageUp}{PageUp}{PageUp}{PageUp}{PageUp}{PageUp}{PageUp}{PageUp}");
        await expect(hue).toHaveAttribute("aria-valuetext", "120 degrees");
        await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith("#00e600"));

        await userEvent.keyboard("{Escape}");
        await waitFor(() => expect(input).toHaveFocus());
        await expect(input).toHaveValue("#00e600");
    },
};

/**
 * Pressing or dragging in the area or on the hue slider sets the color and focuses the slider's thumb, so the keyboard continues from
 * there. A drag beyond the edge stops at the end of the slider.
 */
export const Pointer: Story = {
    args: { value: "#ff0000" },
    play: async ({ args, canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Choose color" }));
        const hue = await screen.findByRole("slider", { name: "Hue" });
        const popup = hue.closest<HTMLElement>("[data-open]") as HTMLElement;
        // The popup scales in, so the tracks' bounding rects change until its transition ends
        await waitFor(() => expect(popup).not.toHaveAttribute("data-starting-style"));
        // In the frame of a docs page, the popup opens beside the field and moves below it once the frame has grown to fit it
        await waitFor(() => expect(popup).toHaveAttribute("data-side", "bottom"));
        await Promise.all(popup.getAnimations().map((animation) => animation.finished));
        const hueTrack = hue.parentElement as HTMLElement;
        // The browser captures only pointers it pressed itself, not those of dispatched events
        spyOn(hueTrack, "hasPointerCapture").mockReturnValue(true);
        const hueRect = hueTrack.getBoundingClientRect();
        const hueMiddle = hueRect.top + hueRect.height / 2;
        await userEvent.pointer([
            { keys: "[MouseLeft>]", target: hueTrack, coords: { clientX: hueRect.left + hueRect.width / 2, clientY: hueMiddle } },
        ]);
        await expect(hue).toHaveFocus();
        await expect(hue).toHaveAttribute("aria-valuenow", "180");
        // The popup can move while the pointer is pressed, e.g. in the docs-popups check
        const hueRectWhilePressed = hueTrack.getBoundingClientRect();
        await userEvent.pointer([
            { target: hueTrack, coords: { clientX: hueRectWhilePressed.left - 50, clientY: hueMiddle } },
            { keys: "[/MouseLeft]" },
        ]);
        await expect(hue).toHaveAttribute("aria-valuenow", "0");
        await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith("#ff0000"));

        const area = screen.getByRole("slider", { name: "Saturation and brightness" });
        const areaTrack = area.parentElement as HTMLElement;
        spyOn(areaTrack, "hasPointerCapture").mockReturnValue(true);
        const areaRect = areaTrack.getBoundingClientRect();
        await userEvent.pointer([
            {
                keys: "[MouseLeft>]",
                target: areaTrack,
                coords: { clientX: areaRect.left + areaRect.width / 2, clientY: areaRect.top + areaRect.height / 2 },
            },
        ]);
        await expect(area).toHaveFocus();
        await expect(area).toHaveAttribute("aria-valuetext", "Saturation 50 %, brightness 50 %");
        const areaRectWhilePressed = areaTrack.getBoundingClientRect();
        await userEvent.pointer([
            { target: areaTrack, coords: { clientX: areaRectWhilePressed.left - 50, clientY: areaRectWhilePressed.top - 50 } },
            { keys: "[/MouseLeft]" },
        ]);
        await expect(area).toHaveAttribute("aria-valuetext", "Saturation 0 %, brightness 100 %");
        await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith("#ffffff"));
        await expect(canvas.getByRole("textbox", { name: "Accent color" })).toHaveValue("#ffffff");
    },
};

/**
 * `presets` offers colors for one click, e.g. the brand colors. Each is a hex code, or a hex code with a name that screen readers read
 * instead of the code. Choosing one closes the picker.
 */
export const Presets: Story = {
    args: { value: "#2563eb", presets: brandPresets },
    play: async ({ args, canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Choose color" }));
        const presets = await screen.findByRole("group", { name: "Colors" });
        const current = within(presets).getByRole("button", { name: "Blue" });
        await expect(current).toHaveAttribute("aria-pressed", "true");
        if (window.matchMedia("(forced-colors: active)").matches) {
            await expect(getComputedStyle(current).outlineStyle).toBe("solid");
        }
        await userEvent.click(within(presets).getByRole("button", { name: "Violet" }));
        await waitFor(() => expect(args.onChange).toHaveBeenCalledWith("#7c3aed"));
        await waitFor(() => expect(screen.queryByRole("group", { name: "Colors" })).not.toBeInTheDocument());
        await expect(canvas.getByRole("textbox", { name: "Accent color" })).toHaveValue("#7c3aed");
    },
};

/**
 * `clearable` allows no color: the picker offers "No color", and emptying the text removes the color. The value is then `null`.
 */
export const Clearable: Story = {
    args: { clearable: true, presets: brandPresets.slice(0, 4), placeholder: "#rrggbb" },
    play: async ({ args, canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Choose color" }));
        await userEvent.click(await screen.findByRole("button", { name: "No color" }));
        await waitFor(() => expect(args.onChange).toHaveBeenCalledWith(null));
        const input = canvas.getByRole("textbox", { name: "Accent color" });
        await expect(input).toHaveValue("");

        await userEvent.type(input, "0d9488{Enter}");
        await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith("#0d9488"));
        await userEvent.clear(input);
        await userEvent.tab();
        await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith(null));
    },
};

/**
 * In a read-only field, the color stays visible and the text selectable, but the picker doesn't open.
 */
export const ReadOnly: Story = {
    args: { readOnly: true },
    play: async ({ canvas }) => {
        await expect(canvas.getByRole("button", { name: "Choose color" })).toBeDisabled();
        await expect(canvas.getByRole("textbox", { name: "Accent color" })).toHaveAttribute("readonly");
    },
};
