"use client";

import { clsx } from "clsx";
import { forwardRef, useId } from "react";

import { type ControlAriaProps, useGroupControl } from "../field/ControlFrame";
import styles from "./RangeSlider.module.scss";
import { type SliderBaseProps, SliderFrame, type SliderOwnerState, type SliderSlotProps } from "./SliderFrame";

/**
 * A range between two numbers, both ends inclusive.
 */
export interface SliderRange {
    start: number;
    end: number;
}

/**
 * Texts of the range slider, for translation.
 */
export interface RangeSliderLabels {
    /**
     * Accessible name of the thumb for the start, read after the slider's name.
     *
     * @defaultValue `"From"`
     */
    start: string;
    /**
     * Accessible name of the thumb for the end, read after the slider's name.
     *
     * @defaultValue `"To"`
     */
    end: string;
}

const defaultLabels: RangeSliderLabels = { start: "From", end: "To" };

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type RangeSliderOwnerState = SliderOwnerState;

export type RangeSliderSlotProps = SliderSlotProps;

export interface RangeSliderProps extends ControlAriaProps, Omit<SliderBaseProps, keyof ControlAriaProps> {
    /** The current range. */
    value: SliderRange;
    /** Called with the new range while a thumb moves. The start never passes the end. */
    onChange: (value: SliderRange) => void;
    /**
     * Prevents interaction with the slider. Ignored inside a `Field`, which takes it from its own `disabled`.
     *
     * @defaultValue `false`
     */
    disabled?: boolean;
    /**
     * Shows the range without letting the user change it; the thumbs stay focusable. Ignored inside a `Field`, which takes it from its
     * own `readOnly`.
     *
     * @defaultValue `false`
     */
    readOnly?: boolean;
    /** Accessible names of the thumbs, in English by default. */
    labels?: Partial<RangeSliderLabels>;
}

/**
 * Picks a range between two values with two thumbs, e.g. a price range in a filter. For a visible label, description, or a validation
 * message, put it in a `Field` with `layout="group"`; on its own, name it with `aria-label`. To type the ends, use `RangeInput`.
 */
export const RangeSlider = forwardRef<HTMLDivElement, RangeSliderProps>(function RangeSlider(
    {
        value,
        onChange,
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledBy,
        "aria-describedby": ariaDescribedBy,
        "aria-invalid": ariaInvalid,
        disabled,
        readOnly,
        labels: labelsProp,
        ...restProps
    },
    ref,
) {
    const labels = { ...defaultLabels, ...labelsProp };
    const generatedId = useId();
    const startLabelId = `${generatedId}start`;
    const endLabelId = `${generatedId}end`;
    const { control, nameId, hiddenLabel } = useGroupControl({
        controlName: "RangeSlider",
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
            values={[value.start, value.end]}
            onValuesChange={([start, end]) => onChange({ start, end })}
            thumbNames={[{ "aria-labelledby": clsx(nameId, startLabelId) }, { "aria-labelledby": clsx(nameId, endLabelId) }]}
            rootClassName={styles.root}
            hiddenLabels={
                <>
                    {hiddenLabel}
                    <span id={startLabelId} hidden>
                        {labels.start}
                    </span>
                    <span id={endLabelId} hidden>
                        {labels.end}
                    </span>
                </>
            }
        />
    );
});
