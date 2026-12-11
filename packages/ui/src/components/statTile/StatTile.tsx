import { clsx } from "clsx";
import { type ElementType, type ForwardedRef, forwardRef, type HTMLAttributes, type ReactNode, type RefAttributes } from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { Icon } from "../icon/Icon";
import type { IconName } from "../icon/iconRegistry";
import styles from "./StatTile.module.scss";

export type StatTileTrend = "up" | "down" | "flat";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type StatTileOwnerState = {
    trend: StatTileTrend | undefined;
};

export interface StatTileSlots<
    Value extends ElementType,
    NumberElement extends ElementType,
    Unit extends ElementType,
    Trend extends ElementType,
    Label extends ElementType,
    Context extends ElementType,
> {
    /**
     * Element for the `value` slot.
     *
     * @defaultValue `div`
     */
    value?: Value;
    /**
     * Element for the `number` slot.
     *
     * @defaultValue `span`
     */
    number?: NumberElement;
    /**
     * Element for the `unit` slot.
     *
     * @defaultValue `span`
     */
    unit?: Unit;
    /**
     * Element for the `trend` slot.
     *
     * @defaultValue `span`
     */
    trend?: Trend;
    /**
     * Element for the `label` slot.
     *
     * @defaultValue `span`
     */
    label?: Label;
    /**
     * Element for the `context` slot.
     *
     * @defaultValue `div`
     */
    context?: Context;
}

export interface StatTileSlotProps<
    Value extends ElementType = "div",
    NumberElement extends ElementType = "span",
    Unit extends ElementType = "span",
    Trend extends ElementType = "span",
    Label extends ElementType = "span",
    Context extends ElementType = "div",
> {
    /** Props for the `value` slot, the row with the number, the unit, and the trend. */
    value?: SlotPropsValue<StatTileOwnerState, Value>;
    /** Props for the `number` slot. */
    number?: SlotPropsValue<StatTileOwnerState, NumberElement>;
    /** Props for the `unit` slot. */
    unit?: SlotPropsValue<StatTileOwnerState, Unit>;
    /** Props for the `trend` slot. */
    trend?: SlotPropsValue<StatTileOwnerState, Trend>;
    /** Props for the `label` slot. */
    label?: SlotPropsValue<StatTileOwnerState, Label>;
    /** Props for the `context` slot. */
    context?: SlotPropsValue<StatTileOwnerState, Context>;
}

export interface StatTileLabels {
    /** Announced for an upward trend. */
    trendUp: string;
    /** Announced for a downward trend. */
    trendDown: string;
    /** Announced for a flat trend. */
    trendFlat: string;
}

const defaultLabels: StatTileLabels = {
    trendUp: "Rising",
    trendDown: "Falling",
    trendFlat: "Steady",
};

const trendIcon: Record<StatTileTrend, IconName> = {
    up: "trend-up",
    down: "trend-down",
    flat: "arrow-right",
};

const trendLabelKey: Record<StatTileTrend, keyof StatTileLabels> = {
    up: "trendUp",
    down: "trendDown",
    flat: "trendFlat",
};

export interface StatTileProps<
    Value extends ElementType = "div",
    NumberElement extends ElementType = "span",
    Unit extends ElementType = "span",
    Trend extends ElementType = "span",
    Label extends ElementType = "span",
    Context extends ElementType = "div",
> extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children"> {
    /** The number, formatted by the application, e.g. `79` or `"1.2k"`. */
    value: number | string;
    /** What is counted, e.g. "Changes live". */
    label: string;
    /** The unit, shown small after the value, e.g. "ms" or "%". */
    unit?: string;
    /** A line below, e.g. a status or a comparison with the previous period. */
    context?: ReactNode;
    /** The direction of the change. Only show it when the direction means something. */
    trend?: StatTileTrend;
    /** Built-in text for assistive technology. */
    labels?: Partial<StatTileLabels>;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: StatTileSlots<Value, NumberElement, Unit, Trend, Label, Context>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: StatTileSlotProps<Value, NumberElement, Unit, Trend, Label, Context>;
}

/**
 * One metric with its unit and context. A number without context says nothing, so give a period or a comparison.
 */
export const StatTile: <
    Value extends ElementType = "div",
    NumberElement extends ElementType = "span",
    Unit extends ElementType = "span",
    Trend extends ElementType = "span",
    Label extends ElementType = "span",
    Context extends ElementType = "div",
>(
    props: StatTileProps<Value, NumberElement, Unit, Trend, Label, Context> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function StatTile<
    Value extends ElementType = "div",
    NumberElement extends ElementType = "span",
    Unit extends ElementType = "span",
    Trend extends ElementType = "span",
    Label extends ElementType = "span",
    Context extends ElementType = "div",
>(
    {
        value,
        label,
        unit,
        context,
        trend,
        labels: labelsProp,
        className,
        slots,
        slotProps,
        ...restProps
    }: StatTileProps<Value, NumberElement, Unit, Trend, Label, Context>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const ownerState: StatTileOwnerState = { trend };
    const labels = { ...defaultLabels, ...labelsProp };

    const ValueSlot: ElementType = slots?.value ?? "div";
    const NumberSlot: ElementType = slots?.number ?? "span";
    const UnitSlot: ElementType = slots?.unit ?? "span";
    const TrendSlot: ElementType = slots?.trend ?? "span";
    const LabelSlot: ElementType = slots?.label ?? "span";
    const ContextSlot: ElementType = slots?.context ?? "div";

    const valueProps = resolveSlotProps<StatTileOwnerState, Value, "div">({
        ownProps: { className: styles.value },
        slotProps: slotProps?.value,
        ownerState,
    });
    const numberProps = resolveSlotProps<StatTileOwnerState, NumberElement, "span">({
        ownProps: { className: styles.number },
        slotProps: slotProps?.number,
        ownerState,
    });
    const unitProps = resolveSlotProps<StatTileOwnerState, Unit, "span">({
        ownProps: { className: styles.unit },
        slotProps: slotProps?.unit,
        ownerState,
    });
    const trendProps = resolveSlotProps<StatTileOwnerState, Trend, "span">({
        ownProps: { className: styles.trend },
        slotProps: slotProps?.trend,
        ownerState,
    });
    const labelProps = resolveSlotProps<StatTileOwnerState, Label, "span">({
        ownProps: { className: styles.label },
        slotProps: slotProps?.label,
        ownerState,
    });
    const contextProps = resolveSlotProps<StatTileOwnerState, Context, "div">({
        ownProps: { className: styles.context },
        slotProps: slotProps?.context,
        ownerState,
    });

    return (
        <div {...restProps} ref={ref} data-trend={ownerState.trend} className={clsx(styles.root, className)}>
            <ValueSlot {...valueProps}>
                <NumberSlot {...numberProps}>{value}</NumberSlot>
                {unit != null && <UnitSlot {...unitProps}>{unit}</UnitSlot>}
                {trend != null && (
                    <TrendSlot {...trendProps}>
                        <Icon name={trendIcon[trend]} aria-label={labels[trendLabelKey[trend]]} />
                    </TrendSlot>
                )}
            </ValueSlot>
            <LabelSlot {...labelProps}>{label}</LabelSlot>
            {context != null && <ContextSlot {...contextProps}>{context}</ContextSlot>}
        </div>
    );
});
