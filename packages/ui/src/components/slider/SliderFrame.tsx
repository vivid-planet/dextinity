"use client";

import { Slider as BaseSlider } from "@base-ui/react/slider";
import { clsx } from "clsx";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode, useCallback } from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import type { FrameControlProps } from "../field/ControlFrame";
import styles from "./Slider.module.scss";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type SliderOwnerState = {
    disabled: boolean;
    readOnly: boolean;
    invalid: boolean;
};

export interface SliderSlotProps {
    /** Props for the `startIcon` slot. */
    startIcon?: SlotPropsValue<SliderOwnerState, "span">;
    /** Props for the `endIcon` slot. */
    endIcon?: SlotPropsValue<SliderOwnerState, "span">;
    /** Props for the `control` slot, the area that responds to pointer input. */
    control?: SlotPropsValue<SliderOwnerState, typeof BaseSlider.Control>;
    /** Props for the `track` slot. */
    track?: SlotPropsValue<SliderOwnerState, typeof BaseSlider.Track>;
    /** Props for the `indicator` slot, the filled part of the track. */
    indicator?: SlotPropsValue<SliderOwnerState, typeof BaseSlider.Indicator>;
    /** Props for the `thumb` slot, every thumb of the slider. */
    thumb?: SlotPropsValue<SliderOwnerState, typeof BaseSlider.Thumb>;
}

/**
 * The props that `Slider` and `RangeSlider` share.
 */
export interface SliderBaseProps extends Omit<
    ComponentPropsWithoutRef<typeof BaseSlider.Root>,
    "className" | "children" | "value" | "defaultValue" | "onValueChange" | "onChange" | "aria-label" | "aria-labelledby"
> {
    /**
     * The lowest value.
     *
     * @defaultValue `0`
     */
    min?: number;
    /**
     * The highest value.
     *
     * @defaultValue `100`
     */
    max?: number;
    /**
     * The amount the value changes by, e.g. with the arrow keys.
     *
     * @defaultValue `1`
     */
    step?: number;
    /** An icon before the track for the low end, e.g. a small image for a size. */
    startIcon?: ReactNode;
    /** An icon after the track for the high end, e.g. a large image for a size. */
    endIcon?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: SliderSlotProps;
}

interface SliderThumbName {
    "aria-label"?: string;
    "aria-labelledby"?: string;
}

interface SliderFrameProps extends Omit<SliderBaseProps, "aria-describedby" | "aria-invalid"> {
    control: FrameControlProps;
    values: ReadonlyArray<number>;
    onValuesChange: (values: number[]) => void;
    /** The name of each thumb, one per value. */
    thumbNames: ReadonlyArray<SliderThumbName>;
    /** The root class of a component built on the slider, added to the slider's own. */
    rootClassName?: string;
    /** Hidden texts the thumb names refer to. */
    hiddenLabels?: ReactNode;
}

/**
 * The track and thumbs of `Slider` and `RangeSlider`, connected to the field through the `control` of `useGroupControl`.
 */
export const SliderFrame = forwardRef<HTMLDivElement, SliderFrameProps>(function SliderFrame(
    {
        control,
        values,
        onValuesChange,
        thumbNames,
        rootClassName,
        hiddenLabels,
        min = 0,
        max = 100,
        step = 1,
        startIcon,
        endIcon,
        className,
        slotProps,
        ...restProps
    },
    ref,
) {
    const ownerState: SliderOwnerState = { disabled: control.disabled, readOnly: control.readOnly, invalid: control["aria-invalid"] === true };
    const { invalid, readOnly } = ownerState;
    // The thumb passes neither aria-invalid nor aria-readonly to its input, so they are set on the input directly
    const inputRef = useCallback(
        (input: HTMLInputElement | null) => {
            for (const [attribute, isSet] of [
                ["aria-invalid", invalid],
                ["aria-readonly", readOnly],
            ] as const) {
                if (isSet) {
                    input?.setAttribute(attribute, "true");
                } else {
                    input?.removeAttribute(attribute);
                }
            }
        },
        [invalid, readOnly],
    );

    const startIconProps = resolveSlotProps<SliderOwnerState, "span", "span">({
        ownProps: { className: styles.startIcon, "aria-hidden": true },
        slotProps: slotProps?.startIcon,
        ownerState,
    });
    const endIconProps = resolveSlotProps<SliderOwnerState, "span", "span">({
        ownProps: { className: styles.endIcon, "aria-hidden": true },
        slotProps: slotProps?.endIcon,
        ownerState,
    });
    const controlProps = resolveSlotProps<SliderOwnerState, typeof BaseSlider.Control, typeof BaseSlider.Control>({
        ownProps: { className: styles.control },
        slotProps: slotProps?.control,
        ownerState,
    });
    const trackProps = resolveSlotProps<SliderOwnerState, typeof BaseSlider.Track, typeof BaseSlider.Track>({
        ownProps: { className: styles.track },
        slotProps: slotProps?.track,
        ownerState,
    });
    const indicatorProps = resolveSlotProps<SliderOwnerState, typeof BaseSlider.Indicator, typeof BaseSlider.Indicator>({
        ownProps: { className: styles.indicator },
        slotProps: slotProps?.indicator,
        ownerState,
    });

    return (
        <BaseSlider.Root
            {...restProps}
            ref={ref}
            value={values.length === 1 ? values[0] : values}
            onValueChange={(nextValue: number | readonly number[]) => {
                if (!readOnly) {
                    onValuesChange(typeof nextValue === "number" ? [nextValue] : [...nextValue]);
                }
            }}
            min={min}
            max={max}
            step={step}
            disabled={ownerState.disabled}
            aria-label={control["aria-label"]}
            aria-labelledby={control["aria-labelledby"]}
            data-readonly={ownerState.readOnly ? "" : undefined}
            data-invalid={ownerState.invalid ? "" : undefined}
            className={clsx(styles.root, rootClassName, className)}
        >
            {hiddenLabels}
            {startIcon != null && <span {...startIconProps}>{startIcon}</span>}
            <BaseSlider.Control {...controlProps}>
                <BaseSlider.Track {...trackProps}>
                    <BaseSlider.Indicator {...indicatorProps} />
                    {thumbNames.map((thumbName, index) => (
                        <BaseSlider.Thumb
                            key={index}
                            {...resolveSlotProps<SliderOwnerState, typeof BaseSlider.Thumb, typeof BaseSlider.Thumb>({
                                ownProps: {
                                    className: styles.thumb,
                                    index: thumbNames.length > 1 ? index : undefined,
                                    ...thumbName,
                                    "aria-describedby": control["aria-describedby"],
                                    inputRef,
                                },
                                slotProps: slotProps?.thumb,
                                ownerState,
                            })}
                        />
                    ))}
                </BaseSlider.Track>
            </BaseSlider.Control>
            {endIcon != null && <span {...endIconProps}>{endIcon}</span>}
        </BaseSlider.Root>
    );
});
