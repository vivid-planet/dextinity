import { Slider as BaseSlider } from "@base-ui/react/slider";
import { clsx } from "clsx";
import {
    type ComponentPropsWithoutRef,
    type ComponentPropsWithRef,
    type ElementType,
    type ForwardedRef,
    forwardRef,
    type JSXElementConstructor,
    type ReactNode,
    type RefAttributes,
    useCallback,
} from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import type { FrameControlProps } from "../field/ControlFrame";
import styles from "./Slider.module.scss";

export type SliderControlElement = JSXElementConstructor<ComponentPropsWithRef<typeof BaseSlider.Control>>;
export type SliderTrackElement = JSXElementConstructor<ComponentPropsWithRef<typeof BaseSlider.Track>>;
export type SliderIndicatorElement = JSXElementConstructor<ComponentPropsWithRef<typeof BaseSlider.Indicator>>;
export type SliderThumbElement = JSXElementConstructor<ComponentPropsWithRef<typeof BaseSlider.Thumb>>;

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type SliderOwnerState = {
    disabled: boolean;
    readOnly: boolean;
    invalid: boolean;
};

export interface SliderSlots<
    StartIcon extends ElementType,
    EndIcon extends ElementType,
    Control extends SliderControlElement,
    Track extends SliderTrackElement,
    Indicator extends SliderIndicatorElement,
    Thumb extends SliderThumbElement,
> {
    /**
     * Element for the `startIcon` slot.
     *
     * @defaultValue `span`
     */
    startIcon?: StartIcon;
    /**
     * Element for the `endIcon` slot.
     *
     * @defaultValue `span`
     */
    endIcon?: EndIcon;
    /**
     * Element for the `control` slot.
     *
     * @defaultValue base-ui `Slider.Control`
     */
    control?: Control;
    /**
     * Element for the `track` slot.
     *
     * @defaultValue base-ui `Slider.Track`
     */
    track?: Track;
    /**
     * Element for the `indicator` slot.
     *
     * @defaultValue base-ui `Slider.Indicator`
     */
    indicator?: Indicator;
    /**
     * Element for the `thumb` slot.
     *
     * @defaultValue base-ui `Slider.Thumb`
     */
    thumb?: Thumb;
}

export interface SliderSlotProps<
    StartIcon extends ElementType = "span",
    EndIcon extends ElementType = "span",
    Control extends SliderControlElement = typeof BaseSlider.Control,
    Track extends SliderTrackElement = typeof BaseSlider.Track,
    Indicator extends SliderIndicatorElement = typeof BaseSlider.Indicator,
    Thumb extends SliderThumbElement = typeof BaseSlider.Thumb,
> {
    /** Props for the `startIcon` slot. */
    startIcon?: SlotPropsValue<SliderOwnerState, StartIcon>;
    /** Props for the `endIcon` slot. */
    endIcon?: SlotPropsValue<SliderOwnerState, EndIcon>;
    /** Props for the `control` slot, the area that responds to pointer input. */
    control?: SlotPropsValue<SliderOwnerState, Control>;
    /** Props for the `track` slot. */
    track?: SlotPropsValue<SliderOwnerState, Track>;
    /** Props for the `indicator` slot, the filled part of the track. */
    indicator?: SlotPropsValue<SliderOwnerState, Indicator>;
    /** Props for the `thumb` slot, every thumb of the slider. */
    thumb?: SlotPropsValue<SliderOwnerState, Thumb>;
}

/**
 * The props that `Slider` and `RangeSlider` share.
 */
export interface SliderBaseProps<
    StartIcon extends ElementType = "span",
    EndIcon extends ElementType = "span",
    Control extends SliderControlElement = typeof BaseSlider.Control,
    Track extends SliderTrackElement = typeof BaseSlider.Track,
    Indicator extends SliderIndicatorElement = typeof BaseSlider.Indicator,
    Thumb extends SliderThumbElement = typeof BaseSlider.Thumb,
> extends Omit<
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
    /** Sets which element a named inner part renders as. */
    slots?: SliderSlots<StartIcon, EndIcon, Control, Track, Indicator, Thumb>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: SliderSlotProps<StartIcon, EndIcon, Control, Track, Indicator, Thumb>;
}

interface SliderThumbName {
    "aria-label"?: string;
    "aria-labelledby"?: string;
}

interface SliderFrameProps<
    StartIcon extends ElementType = "span",
    EndIcon extends ElementType = "span",
    Control extends SliderControlElement = typeof BaseSlider.Control,
    Track extends SliderTrackElement = typeof BaseSlider.Track,
    Indicator extends SliderIndicatorElement = typeof BaseSlider.Indicator,
    Thumb extends SliderThumbElement = typeof BaseSlider.Thumb,
> extends Omit<SliderBaseProps<StartIcon, EndIcon, Control, Track, Indicator, Thumb>, "aria-describedby" | "aria-invalid"> {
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
export const SliderFrame: <
    StartIcon extends ElementType = "span",
    EndIcon extends ElementType = "span",
    Control extends SliderControlElement = typeof BaseSlider.Control,
    Track extends SliderTrackElement = typeof BaseSlider.Track,
    Indicator extends SliderIndicatorElement = typeof BaseSlider.Indicator,
    Thumb extends SliderThumbElement = typeof BaseSlider.Thumb,
>(
    props: SliderFrameProps<StartIcon, EndIcon, Control, Track, Indicator, Thumb> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function SliderFrame<
    StartIcon extends ElementType = "span",
    EndIcon extends ElementType = "span",
    Control extends SliderControlElement = typeof BaseSlider.Control,
    Track extends SliderTrackElement = typeof BaseSlider.Track,
    Indicator extends SliderIndicatorElement = typeof BaseSlider.Indicator,
    Thumb extends SliderThumbElement = typeof BaseSlider.Thumb,
>(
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
        slots,
        slotProps,
        ...restProps
    }: SliderFrameProps<StartIcon, EndIcon, Control, Track, Indicator, Thumb>,
    ref: ForwardedRef<HTMLDivElement>,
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

    const StartIconSlot: ElementType = slots?.startIcon ?? "span";
    const EndIconSlot: ElementType = slots?.endIcon ?? "span";
    const ControlSlot: ElementType = slots?.control ?? BaseSlider.Control;
    const TrackSlot: ElementType = slots?.track ?? BaseSlider.Track;
    const IndicatorSlot: ElementType = slots?.indicator ?? BaseSlider.Indicator;
    const ThumbSlot: ElementType = slots?.thumb ?? BaseSlider.Thumb;

    const startIconProps = resolveSlotProps<SliderOwnerState, StartIcon, "span">({
        ownProps: { className: styles.startIcon, "aria-hidden": true },
        slotProps: slotProps?.startIcon,
        ownerState,
    });
    const endIconProps = resolveSlotProps<SliderOwnerState, EndIcon, "span">({
        ownProps: { className: styles.endIcon, "aria-hidden": true },
        slotProps: slotProps?.endIcon,
        ownerState,
    });
    const controlProps = resolveSlotProps<SliderOwnerState, Control, typeof BaseSlider.Control>({
        ownProps: { className: styles.control },
        slotProps: slotProps?.control,
        ownerState,
    });
    const trackProps = resolveSlotProps<SliderOwnerState, Track, typeof BaseSlider.Track>({
        ownProps: { className: styles.track },
        slotProps: slotProps?.track,
        ownerState,
    });
    const indicatorProps = resolveSlotProps<SliderOwnerState, Indicator, typeof BaseSlider.Indicator>({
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
            {startIcon != null && <StartIconSlot {...startIconProps}>{startIcon}</StartIconSlot>}
            <ControlSlot {...controlProps}>
                <TrackSlot {...trackProps}>
                    <IndicatorSlot {...indicatorProps} />
                    {thumbNames.map((thumbName, index) => (
                        <ThumbSlot
                            key={index}
                            {...resolveSlotProps<SliderOwnerState, Thumb, typeof BaseSlider.Thumb>({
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
                </TrackSlot>
            </ControlSlot>
            {endIcon != null && <EndIconSlot {...endIconProps}>{endIcon}</EndIconSlot>}
        </BaseSlider.Root>
    );
});
