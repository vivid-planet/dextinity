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
import { type ControlAriaProps, useGroupControl } from "../field/ControlFrame";
import styles from "./Slider.module.scss";

type ControlElement = JSXElementConstructor<ComponentPropsWithRef<typeof BaseSlider.Control>>;
type TrackElement = JSXElementConstructor<ComponentPropsWithRef<typeof BaseSlider.Track>>;
type IndicatorElement = JSXElementConstructor<ComponentPropsWithRef<typeof BaseSlider.Indicator>>;
type ThumbElement = JSXElementConstructor<ComponentPropsWithRef<typeof BaseSlider.Thumb>>;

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
    Control extends ControlElement,
    Track extends TrackElement,
    Indicator extends IndicatorElement,
    Thumb extends ThumbElement,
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
    Control extends ControlElement = typeof BaseSlider.Control,
    Track extends TrackElement = typeof BaseSlider.Track,
    Indicator extends IndicatorElement = typeof BaseSlider.Indicator,
    Thumb extends ThumbElement = typeof BaseSlider.Thumb,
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
    /** Props for the `thumb` slot. */
    thumb?: SlotPropsValue<SliderOwnerState, Thumb>;
}

export interface SliderProps<
    StartIcon extends ElementType = "span",
    EndIcon extends ElementType = "span",
    Control extends ControlElement = typeof BaseSlider.Control,
    Track extends TrackElement = typeof BaseSlider.Track,
    Indicator extends IndicatorElement = typeof BaseSlider.Indicator,
    Thumb extends ThumbElement = typeof BaseSlider.Thumb,
>
    extends
        ControlAriaProps,
        Omit<
            ComponentPropsWithoutRef<typeof BaseSlider.Root>,
            "className" | "children" | "value" | "defaultValue" | "onValueChange" | "onChange" | keyof ControlAriaProps
        > {
    /** The current value. */
    value: number;
    /** Called with the new value while the thumb moves. */
    onChange: (value: number) => void;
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
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: SliderSlots<StartIcon, EndIcon, Control, Track, Indicator, Thumb>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: SliderSlotProps<StartIcon, EndIcon, Control, Track, Indicator, Thumb>;
}

/**
 * Picks a value in a range, e.g. the size of thumbnails. For a visible label, description, or a validation message, put it in a `Field`
 * with `layout="group"`; on its own, name it with `aria-label`.
 */
export const Slider: <
    StartIcon extends ElementType = "span",
    EndIcon extends ElementType = "span",
    Control extends ControlElement = typeof BaseSlider.Control,
    Track extends TrackElement = typeof BaseSlider.Track,
    Indicator extends IndicatorElement = typeof BaseSlider.Indicator,
    Thumb extends ThumbElement = typeof BaseSlider.Thumb,
>(
    props: SliderProps<StartIcon, EndIcon, Control, Track, Indicator, Thumb> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function Slider<
    StartIcon extends ElementType = "span",
    EndIcon extends ElementType = "span",
    Control extends ControlElement = typeof BaseSlider.Control,
    Track extends TrackElement = typeof BaseSlider.Track,
    Indicator extends IndicatorElement = typeof BaseSlider.Indicator,
    Thumb extends ThumbElement = typeof BaseSlider.Thumb,
>(
    {
        value,
        onChange,
        min = 0,
        max = 100,
        step = 1,
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledBy,
        "aria-describedby": ariaDescribedBy,
        "aria-invalid": ariaInvalid,
        startIcon,
        endIcon,
        disabled,
        readOnly,
        className,
        slots,
        slotProps,
        ...restProps
    }: SliderProps<StartIcon, EndIcon, Control, Track, Indicator, Thumb>,
    ref: ForwardedRef<HTMLDivElement>,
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
    const ownerState: SliderOwnerState = { disabled: control.disabled, readOnly: control.readOnly, invalid: control["aria-invalid"] === true };
    const { invalid, readOnly: isReadOnly } = ownerState;
    // The thumb passes neither aria-invalid nor aria-readonly to its input, so they are set on the input directly
    const inputRef = useCallback(
        (input: HTMLInputElement | null) => {
            for (const [attribute, isSet] of [
                ["aria-invalid", invalid],
                ["aria-readonly", isReadOnly],
            ] as const) {
                if (isSet) {
                    input?.setAttribute(attribute, "true");
                } else {
                    input?.removeAttribute(attribute);
                }
            }
        },
        [invalid, isReadOnly],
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
    const thumbProps = resolveSlotProps<SliderOwnerState, Thumb, typeof BaseSlider.Thumb>({
        ownProps: {
            className: styles.thumb,
            "aria-label": control["aria-label"],
            "aria-labelledby": control["aria-labelledby"],
            "aria-describedby": control["aria-describedby"],
            inputRef,
        },
        slotProps: slotProps?.thumb,
        ownerState,
    });

    return (
        <BaseSlider.Root
            {...restProps}
            ref={ref}
            value={value}
            onValueChange={(nextValue: number) => {
                if (!isReadOnly) {
                    onChange(nextValue);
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
            className={clsx(styles.root, className)}
        >
            {startIcon != null && <StartIconSlot {...startIconProps}>{startIcon}</StartIconSlot>}
            <ControlSlot {...controlProps}>
                <TrackSlot {...trackProps}>
                    <IndicatorSlot {...indicatorProps} />
                    <ThumbSlot {...thumbProps} />
                </TrackSlot>
            </ControlSlot>
            {endIcon != null && <EndIconSlot {...endIconProps}>{endIcon}</EndIconSlot>}
        </BaseSlider.Root>
    );
});
