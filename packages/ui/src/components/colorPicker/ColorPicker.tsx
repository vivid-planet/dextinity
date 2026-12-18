"use client";

import { forwardRef, type KeyboardEvent, useRef, useState } from "react";

import { useMergedRef } from "../../utils/useMergedRef";
import { useFormReset } from "../datePicker/useFormReset";
import { useTextDraft } from "../datePicker/useTextDraft";
import { ControlFrame, type PureControlProps, useControlState } from "../field/ControlFrame";
import type { FieldOwnerState } from "../field/Field";
import styles from "./ColorPicker.module.scss";
import { ColorPickerPopover } from "./ColorPickerPopover";
import { type HsvColor, normalizeHexColor } from "./colorValues";

/**
 * Texts of the color picker, for translation.
 */
export interface ColorPickerLabels {
    /** Accessible name of the swatch button that opens the picker. */
    openPicker: string;
    /** Accessible name of the area that sets saturation and brightness. */
    colorArea: string;
    /** Reads the saturation and brightness of the area to screen readers. */
    colorAreaValueText: (color: HsvColor) => string;
    /** Accessible name of the hue slider. */
    hue: string;
    /** Reads the hue to screen readers. */
    hueValueText: (hue: number) => string;
    /** Accessible name of the group of preset colors. */
    presets: string;
    /** Accessible name of the button that removes the color. */
    noColor: string;
    /** The error for typed text that is no hex color. */
    invalidColor: string;
}

const defaultColorPickerLabels: ColorPickerLabels = {
    openPicker: "Choose color",
    colorArea: "Saturation and brightness",
    colorAreaValueText: ({ saturation, brightness }) => `Saturation ${Math.round(saturation)} %, brightness ${Math.round(brightness)} %`,
    hue: "Hue",
    hueValueText: (hue) => `${Math.round(hue)} degrees`,
    presets: "Colors",
    noColor: "No color",
    invalidColor: "Enter a hex color like #1a2b3c.",
};

/**
 * A color offered for one click in the picker.
 */
export interface ColorPickerPreset {
    /** The color as a hex code, e.g. `#0d9488`. */
    value: string;
    /** The color's name, e.g. "Brand teal". Without it, the hex code names the color. */
    label?: string;
}

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type ColorPickerOwnerState = FieldOwnerState & {
    clearable: boolean;
};

export interface ColorPickerProps extends PureControlProps {
    /** Field name. Describes the data, not the UI. */
    name: string;
    /** The color as `#rrggbb`, or `null` for no color. Always controlled. */
    value: string | null;
    /** Called with the color as `#rrggbb` in lowercase, or `null` when the color is removed; set `value` from it. */
    onChange: (value: string | null) => void;
    /** Colors offered for one click below the picker, e.g. the brand colors. A hex code or a color with a name. */
    presets?: ReadonlyArray<string | ColorPickerPreset>;
    /**
     * Allows no color: the picker offers a "No color" option, and emptying the text removes the color. Without it, emptied text brings
     * the value back.
     *
     * @defaultValue `false`
     */
    clearable?: boolean;
    /** Shown while there is no color, e.g. `#rrggbb`. */
    placeholder?: string;
    /** Texts of the buttons, sliders, and errors, for translation. */
    labels?: Partial<ColorPickerLabels>;
}

/**
 * A color, typed as a hex code or chosen with a saturation and brightness area, a hue slider, and optional preset colors. Typed text is
 * read on blur or Enter, in three or six digits, with or without `#`; text that is no hex color stays in the field with an error and
 * leaves the value unchanged until it is corrected. Escape brings the value's text back.
 */
export const ColorPicker = forwardRef<HTMLInputElement, ColorPickerProps>(function ColorPicker(
    {
        disabled: disabledProp,
        readOnly: readOnlyProp,
        name,
        value,
        onChange,
        presets,
        clearable = false,
        placeholder,
        labels: labelsProp,
        id,
        className,
        style,
        ...ariaProps
    },
    ref,
) {
    const labels = { ...defaultColorPickerLabels, ...labelsProp };
    const [open, setOpen] = useState(false);
    const inputRef = useRef<HTMLInputElement | null>(null);
    const setInputRef = useMergedRef(inputRef, ref);

    const color = value == null ? null : normalizeHexColor(value);
    const draft = useTextDraft(color ?? "", (text) => {
        if (text.trim() === "") {
            return { apply: () => clearable && color != null && onChange(null) };
        }
        const typed = normalizeHexColor(text);
        if (typed == null) {
            return { error: labels.invalidColor };
        }
        return { apply: () => typed !== color && onChange(typed) };
    });
    useFormReset(inputRef, draft.reset);
    const { disabled, readOnly } = useControlState(disabledProp, readOnlyProp);
    const editable = !disabled && !readOnly;
    if (open && !editable) {
        setOpen(false);
    }

    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "Enter") {
            draft.commit();
        } else if (event.key === "Escape" && draft.hasDraft) {
            event.stopPropagation();
            draft.reset();
        } else if (event.key === "ArrowDown" && event.altKey && editable) {
            event.preventDefault();
            draft.commit();
            setOpen(true);
        }
    };

    return (
        <ControlFrame
            controlName="ColorPicker"
            {...ariaProps}
            id={id}
            disabled={disabledProp}
            readOnly={readOnlyProp}
            error={draft.error}
            errorInput={inputRef}
            className={className}
            style={style}
        >
            {(control, { nameId }) => (
                <>
                    <ColorPickerPopover
                        open={open && editable}
                        onOpenChange={(nextOpen) => {
                            draft.commit();
                            setOpen(nextOpen);
                        }}
                        disabled={!editable}
                        finalFocus={inputRef}
                        labelledBy={nameId}
                        color={color}
                        onColorChange={(next) => {
                            if (!editable) {
                                return;
                            }
                            draft.reset();
                            onChange(next);
                        }}
                        onPick={(next) => {
                            if (!editable) {
                                return;
                            }
                            draft.reset();
                            if (next !== color) {
                                onChange(next);
                            }
                            setOpen(false);
                        }}
                        presets={presets}
                        clearable={clearable}
                        labels={labels}
                    />
                    <input
                        {...control}
                        ref={setInputRef}
                        type="text"
                        autoComplete="off"
                        spellCheck={false}
                        className={styles.input}
                        value={draft.text}
                        placeholder={placeholder}
                        onChange={draft.onChange}
                        onBlur={draft.commit}
                        onKeyDown={onKeyDown}
                    />
                    <input type="hidden" name={name} value={color ?? ""} disabled={disabled} />
                </>
            )}
        </ControlFrame>
    );
});
