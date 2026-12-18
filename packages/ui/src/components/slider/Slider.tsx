"use client";

import { forwardRef } from "react";

import { type ControlAriaProps, useGroupControl } from "../field/ControlFrame";
import { type SliderBaseProps, SliderFrame } from "./SliderFrame";

export type { SliderOwnerState, SliderSlotProps } from "./SliderFrame";

export interface SliderProps extends ControlAriaProps, Omit<SliderBaseProps, keyof ControlAriaProps> {
    /** The current value. */
    value: number;
    /** Called with the new value while the thumb moves. */
    onChange: (value: number) => void;
    /**
     * Prevents interaction with the slider. Ignored inside a `Field`, which takes it from its own `disabled`.
     *
     * @defaultValue `false`
     */
    disabled?: boolean;
    /**
     * Shows the value without letting the user change it; the thumb stays focusable. Ignored inside a `Field`, which takes it from its
     * own `readOnly`.
     *
     * @defaultValue `false`
     */
    readOnly?: boolean;
}

/**
 * Picks a value in a range, e.g. the size of thumbnails. For a visible label, description, or a validation message, put it in a `Field`
 * with `layout="group"`; on its own, name it with `aria-label`. For a range with a start and an end, use `RangeSlider`.
 */
export const Slider = forwardRef<HTMLDivElement, SliderProps>(function Slider(
    {
        value,
        onChange,
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledBy,
        "aria-describedby": ariaDescribedBy,
        "aria-invalid": ariaInvalid,
        disabled,
        readOnly,
        ...restProps
    },
    ref,
) {
    const { control } = useGroupControl({
        controlName: "Slider",
        describeRequired: true,
        disabled,
        readOnly,
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledBy,
        "aria-describedby": ariaDescribedBy,
        "aria-invalid": ariaInvalid,
    });

    return (
        <SliderFrame
            {...restProps}
            ref={ref}
            control={control}
            values={[value]}
            onValuesChange={([nextValue]) => onChange(nextValue)}
            thumbNames={[{ "aria-label": control["aria-label"], "aria-labelledby": control["aria-labelledby"] }]}
        />
    );
});
