"use client";

import { clsx } from "clsx";
import { type CSSProperties, forwardRef, type ReactNode, useId } from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { type ControlAriaProps, useGroupControl } from "../field/ControlFrame";
import { Field } from "../field/Field";
import { useFieldContext } from "../field/fieldContext";
import { NumberInput, type NumberInputProps } from "../numberInput/NumberInput";
import { RangeSlider, type RangeSliderProps } from "../slider/RangeSlider";
import styles from "./RangeInput.module.scss";

/**
 * A range between two numbers, both ends inclusive. An end is `null` while it isn't set.
 */
export interface NumberRange {
    start: number | null;
    end: number | null;
}

/**
 * Texts of the range input, for translation.
 */
export interface RangeInputLabels {
    /**
     * Label of the start input and accessible name of the slider's start thumb.
     *
     * @defaultValue `"From"`
     */
    start: string;
    /**
     * Label of the end input and accessible name of the slider's end thumb.
     *
     * @defaultValue `"To"`
     */
    end: string;
}

const defaultLabels: RangeInputLabels = { start: "From", end: "To" };

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type RangeInputOwnerState = {
    disabled: boolean;
    readOnly: boolean;
    invalid: boolean;
    slider: boolean;
};

export interface RangeInputSlotProps {
    /** Props for the `startInput` slot, the `NumberInput` of the start. */
    startInput?: SlotPropsValue<RangeInputOwnerState, typeof NumberInput>;
    /** Props for the `endInput` slot, the `NumberInput` of the end. */
    endInput?: SlotPropsValue<RangeInputOwnerState, typeof NumberInput>;
    /** Props for the `slider` slot, the `RangeSlider` below the inputs. */
    slider?: SlotPropsValue<RangeInputOwnerState, typeof RangeSlider>;
}

export interface RangeInputProps extends ControlAriaProps, Pick<NumberInputProps, "step" | "largeStep" | "decimals" | "format" | "locale"> {
    /** Identifies the field when a form is submitted: the ends are submitted as `<name>.start` and `<name>.end`. */
    name?: string;
    /** The range, or `null` for none. Always controlled. */
    value: NumberRange | null;
    /**
     * Called with the new range, or `null` when both ends are removed; set `value` from it. When an input loses focus, a start above the
     * end is lowered to the end, and an end below the start is raised to the start.
     */
    onChange: (value: NumberRange | null) => void;
    /** The smallest allowed value. With `slider`, the low end of the slider. */
    min?: number;
    /** The largest allowed value. With `slider`, the high end of the slider. */
    max?: number;
    /**
     * Shows a slider with two thumbs below the inputs, from `min` to `max`. Without a `min` or `max`, the slider runs from `0` to `100`.
     *
     * @defaultValue `false`
     */
    slider?: boolean;
    /** Icon or text before each input, e.g. a currency. */
    prefix?: ReactNode;
    /** Icon or unit after each input, e.g. "kg". */
    suffix?: ReactNode;
    /**
     * Prevents interaction with the inputs and the slider. Ignored inside a `Field`, which takes it from its own `disabled`.
     *
     * @defaultValue `false`
     */
    disabled?: boolean;
    /**
     * Shows the range without letting the user change it. Ignored inside a `Field`, which takes it from its own `readOnly`.
     *
     * @defaultValue `false`
     */
    readOnly?: boolean;
    /** Labels of the inputs, for translation. */
    labels?: Partial<RangeInputLabels>;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Inline styles for the root. */
    style?: CSSProperties;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: RangeInputSlotProps;
}

function clamp(value: number, lower: number, upper: number) {
    return Math.min(upper, Math.max(lower, value));
}

function tighterBound(bound: number | undefined, endpoint: number | null, pick: (a: number, b: number) => number) {
    if (endpoint == null) {
        return bound;
    }
    return bound == null ? endpoint : pick(bound, endpoint);
}

/**
 * A range of numbers, typed in a "From" and a "To" input, e.g. a price range in a filter, and optionally picked with a slider below
 * them. For a visible label, description, or a validation message, put it in a `Field` with `layout="group"`, whose label names the
 * group; on its own, name it with `aria-label`.
 */
export const RangeInput = forwardRef<HTMLDivElement, RangeInputProps>(function RangeInput(
    {
        name,
        value,
        onChange,
        min,
        max,
        step,
        largeStep,
        decimals,
        format,
        locale,
        slider = false,
        prefix,
        suffix,
        disabled,
        readOnly,
        labels: labelsProp,
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledBy,
        "aria-describedby": ariaDescribedBy,
        "aria-invalid": ariaInvalid,
        className,
        style,
        slotProps,
    },
    ref,
) {
    const labels = { ...defaultLabels, ...labelsProp };
    const generatedId = useId();
    const startLabelId = `${generatedId}start`;
    const endLabelId = `${generatedId}end`;
    const fieldSize = useFieldContext()?.ownerState.size;
    const { control, nameId, hiddenLabel } = useGroupControl({
        controlName: "RangeInput",
        describeRequired: true,
        disabled,
        readOnly,
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledBy,
        "aria-describedby": ariaDescribedBy,
        "aria-invalid": ariaInvalid,
    });
    const ownerState: RangeInputOwnerState = {
        disabled: control.disabled,
        readOnly: control.readOnly,
        invalid: control["aria-invalid"] === true,
        slider,
    };
    const start = value?.start ?? null;
    const end = value?.end ?? null;

    const change = (next: NumberRange) => {
        onChange(next.start == null && next.end == null ? null : next);
    };

    const sharedInputProps = { step, largeStep, decimals, format, locale, "aria-describedby": control["aria-describedby"] };
    const startInputProps = resolveSlotProps<RangeInputOwnerState, typeof NumberInput, typeof NumberInput>({
        ownProps: {
            ...sharedInputProps,
            name: name == null ? undefined : `${name}.start`,
            value: start,
            onChange: (nextStart) => change({ start: nextStart, end }),
            min,
            max: tighterBound(max, end, Math.min),
            "aria-labelledby": clsx(nameId, startLabelId),
        },
        slotProps: slotProps?.startInput,
        ownerState,
    });
    const endInputProps = resolveSlotProps<RangeInputOwnerState, typeof NumberInput, typeof NumberInput>({
        ownProps: {
            ...sharedInputProps,
            name: name == null ? undefined : `${name}.end`,
            value: end,
            onChange: (nextEnd) => change({ start, end: nextEnd }),
            min: tighterBound(min, start, Math.max),
            max,
            "aria-labelledby": clsx(nameId, endLabelId),
        },
        slotProps: slotProps?.endInput,
        ownerState,
    });

    const sliderMin = min ?? 0;
    const sliderMax = max ?? 100;
    const sliderStart = clamp(start ?? sliderMin, sliderMin, sliderMax);
    const sliderProps = resolveSlotProps<RangeInputOwnerState, typeof RangeSlider, typeof RangeSlider>({
        ownProps: {
            className: styles.slider,
            value: { start: sliderStart, end: clamp(end ?? sliderMax, sliderStart, sliderMax) },
            onChange: (next) => change(next),
            min: sliderMin,
            max: sliderMax,
            step,
            largeStep,
            disabled: control.disabled,
            readOnly: control.readOnly,
            "aria-labelledby": nameId,
            "aria-describedby": ariaDescribedBy,
            "aria-invalid": ariaInvalid,
            labels: { start: labels.start, end: labels.end },
        },
        slotProps: slotProps?.slider,
        ownerState,
    }) as RangeSliderProps;

    const innerFieldProps = {
        size: fieldSize,
        prefix,
        suffix,
        disabled: control.disabled,
        readOnly: control.readOnly,
        state: ownerState.invalid ? ("error" as const) : ("default" as const),
    };

    return (
        <div
            ref={ref}
            role="group"
            aria-label={control["aria-label"]}
            aria-labelledby={control["aria-labelledby"]}
            className={clsx(styles.root, className)}
            style={style}
            data-disabled={ownerState.disabled ? "" : undefined}
            data-readonly={ownerState.readOnly ? "" : undefined}
            data-invalid={ownerState.invalid ? "" : undefined}
            data-slider={ownerState.slider ? "" : undefined}
        >
            {hiddenLabel}
            <div className={styles.inputs}>
                <Field {...innerFieldProps} label={labels.start} slotProps={{ label: { id: startLabelId } }}>
                    <NumberInput {...startInputProps} />
                </Field>
                <Field {...innerFieldProps} label={labels.end} slotProps={{ label: { id: endLabelId } }}>
                    <NumberInput {...endInputProps} />
                </Field>
            </div>
            {slider && <RangeSlider {...sliderProps} />}
        </div>
    );
});
