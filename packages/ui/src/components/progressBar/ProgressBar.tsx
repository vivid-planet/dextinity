import { Progress } from "@base-ui/react/progress";
import { clsx } from "clsx";
import {
    type ComponentPropsWithRef,
    type ElementType,
    type ForwardedRef,
    forwardRef,
    type HTMLAttributes,
    type JSXElementConstructor,
    type ReactNode,
    type RefAttributes,
} from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import styles from "./ProgressBar.module.scss";

type ProgressBarColor = "accent" | "success" | "warning" | "error";
type ProgressBarSize = "default" | "small";
type LabelElement = JSXElementConstructor<ComponentPropsWithRef<typeof Progress.Label>>;
type ValueElement = JSXElementConstructor<ComponentPropsWithRef<typeof Progress.Value>>;
type TrackElement = JSXElementConstructor<ComponentPropsWithRef<typeof Progress.Track>>;
type IndicatorElement = JSXElementConstructor<ComponentPropsWithRef<typeof Progress.Indicator>>;

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type ProgressBarOwnerState = {
    color: ProgressBarColor;
    size: ProgressBarSize;
    indeterminate: boolean;
};

export interface ProgressBarSlots<
    Label extends LabelElement,
    Value extends ValueElement,
    Track extends TrackElement,
    Indicator extends IndicatorElement,
> {
    /**
     * Element for the `label` slot.
     *
     * @defaultValue base-ui `Progress.Label`
     */
    label?: Label;
    /**
     * Element for the `value` slot.
     *
     * @defaultValue base-ui `Progress.Value`
     */
    value?: Value;
    /**
     * Element for the `track` slot.
     *
     * @defaultValue base-ui `Progress.Track`
     */
    track?: Track;
    /**
     * Element for the `indicator` slot.
     *
     * @defaultValue base-ui `Progress.Indicator`
     */
    indicator?: Indicator;
}

export interface ProgressBarSlotProps<
    Label extends LabelElement = typeof Progress.Label,
    Value extends ValueElement = typeof Progress.Value,
    Track extends TrackElement = typeof Progress.Track,
    Indicator extends IndicatorElement = typeof Progress.Indicator,
> {
    /** Props for the `label` slot. */
    label?: SlotPropsValue<ProgressBarOwnerState, Label>;
    /** Props for the `value` slot, the formatted value at the end of the label row. */
    value?: SlotPropsValue<ProgressBarOwnerState, Value>;
    /** Props for the `track` slot, the bar's background. */
    track?: SlotPropsValue<ProgressBarOwnerState, Track>;
    /** Props for the `indicator` slot, the filled part of the bar. */
    indicator?: SlotPropsValue<ProgressBarOwnerState, Indicator>;
}

export interface ProgressBarProps<
    Label extends LabelElement = typeof Progress.Label,
    Value extends ValueElement = typeof Progress.Value,
    Track extends TrackElement = typeof Progress.Track,
    Indicator extends IndicatorElement = typeof Progress.Indicator,
> extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children" | "color"> {
    /** How far the task is, between `min` and `max`. `null` while it is unknown: the bar then moves without a value. */
    value: number | null;
    /**
     * The value at the start of the bar.
     *
     * @defaultValue `0`
     */
    min?: number;
    /**
     * The value at the end of the bar.
     *
     * @defaultValue `100`
     */
    max?: number;
    /** Visible text above the bar, e.g. "Uploading 3 files". Without it, give the bar an `aria-label`. */
    label?: ReactNode;
    /** Names the bar when it has no visible `label`. */
    "aria-label"?: string;
    /**
     * Shows the value at the end of the label row, as a percentage unless `format` says otherwise.
     *
     * @defaultValue `false`
     */
    showValue?: boolean;
    /** How the value is formatted, for screen readers and with `showValue`. */
    format?: Intl.NumberFormatOptions;
    /** The locale the value is formatted in. Defaults to the browser's. */
    locale?: Intl.LocalesArgument;
    /**
     * The bar's color: `success` once a task finished, `warning` and `error` when it ran into problems.
     *
     * @defaultValue `"accent"`
     */
    color?: ProgressBarColor;
    /**
     * The bar's thickness: `small` inside rows and lists.
     *
     * @defaultValue `"default"`
     */
    size?: ProgressBarSize;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: ProgressBarSlots<Label, Value, Track, Indicator>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: ProgressBarSlotProps<Label, Value, Track, Indicator>;
}

/**
 * Shows how far a task is, e.g. an upload or an import. Without a known value, the bar moves to show that the task is running.
 */
export const ProgressBar: <
    Label extends LabelElement = typeof Progress.Label,
    Value extends ValueElement = typeof Progress.Value,
    Track extends TrackElement = typeof Progress.Track,
    Indicator extends IndicatorElement = typeof Progress.Indicator,
>(
    props: ProgressBarProps<Label, Value, Track, Indicator> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function ProgressBar<
    Label extends LabelElement = typeof Progress.Label,
    Value extends ValueElement = typeof Progress.Value,
    Track extends TrackElement = typeof Progress.Track,
    Indicator extends IndicatorElement = typeof Progress.Indicator,
>(
    {
        value,
        min = 0,
        max = 100,
        label,
        showValue = false,
        format,
        locale,
        color = "accent",
        size = "default",
        className,
        slots,
        slotProps,
        ...restProps
    }: ProgressBarProps<Label, Value, Track, Indicator>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const ownerState: ProgressBarOwnerState = { color, size, indeterminate: value === null };

    const LabelSlot: ElementType = slots?.label ?? Progress.Label;
    const ValueSlot: ElementType = slots?.value ?? Progress.Value;
    const TrackSlot: ElementType = slots?.track ?? Progress.Track;
    const IndicatorSlot: ElementType = slots?.indicator ?? Progress.Indicator;

    const labelProps = resolveSlotProps<ProgressBarOwnerState, Label, typeof Progress.Label>({
        ownProps: { className: styles.label },
        slotProps: slotProps?.label,
        ownerState,
    });
    const valueProps = resolveSlotProps<ProgressBarOwnerState, Value, typeof Progress.Value>({
        ownProps: { className: styles.value },
        slotProps: slotProps?.value,
        ownerState,
    });
    const trackProps = resolveSlotProps<ProgressBarOwnerState, Track, typeof Progress.Track>({
        ownProps: { className: styles.track },
        slotProps: slotProps?.track,
        ownerState,
    });
    const indicatorProps = resolveSlotProps<ProgressBarOwnerState, Indicator, typeof Progress.Indicator>({
        ownProps: { className: styles.indicator },
        slotProps: slotProps?.indicator,
        ownerState,
    });

    const showsValue = showValue && value !== null;

    return (
        <Progress.Root
            {...restProps}
            ref={ref}
            value={value}
            min={min}
            max={max}
            format={format}
            locale={locale}
            data-color={ownerState.color}
            data-size={ownerState.size}
            className={clsx(styles.root, className)}
        >
            {(label != null || showsValue) && (
                <div className={styles.labelRow}>
                    {label != null && <LabelSlot {...labelProps}>{label}</LabelSlot>}
                    {showsValue && <ValueSlot {...valueProps} />}
                </div>
            )}
            <TrackSlot {...trackProps}>
                <IndicatorSlot {...indicatorProps} />
            </TrackSlot>
        </Progress.Root>
    );
});
