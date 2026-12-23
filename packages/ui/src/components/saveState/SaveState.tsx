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
    useState,
} from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { Tooltip, type TooltipProps } from "../tooltip/Tooltip";
import styles from "./SaveState.module.scss";

export type SaveStateValue = "saved" | "dirty" | "saving" | "error";
type TooltipElement = ElementType<Pick<TooltipProps, "content" | "open" | "onOpenChange" | "children">>;

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type SaveStateOwnerState = {
    state: SaveStateValue;
};

export interface SaveStateSlots<Dot extends ElementType, Label extends ElementType, TooltipSlot extends TooltipElement> {
    /**
     * Element for the `dot` slot.
     *
     * @defaultValue `span`
     */
    dot?: Dot;
    /**
     * Element for the `label` slot.
     *
     * @defaultValue `span`
     */
    label?: Label;
    /**
     * Element for the `tooltip` slot.
     *
     * @defaultValue `Tooltip`
     */
    tooltip?: TooltipSlot;
}

export interface SaveStateSlotProps<
    Dot extends ElementType = "span",
    Label extends ElementType = "span",
    TooltipSlot extends TooltipElement = JSXElementConstructor<TooltipProps>,
> {
    /** Props for the `dot` slot. */
    dot?: SlotPropsValue<SaveStateOwnerState, Dot>;
    /** Props for the `label` slot. */
    label?: SlotPropsValue<SaveStateOwnerState, Label>;
    /** Props for the tooltip that shows when the content was saved. */
    tooltip?: Partial<Omit<ComponentPropsWithRef<TooltipSlot>, "children" | "content" | "open" | "onOpenChange">>;
}

export interface SaveStateLabels {
    /** Shown when everything is saved. */
    saved: string;
    /** Shown when there are unsaved changes. */
    dirty: string;
    /** Shown while saving is in progress. */
    saving: string;
    /** Shown when saving failed. */
    error: string;
    /** The tooltip with the time of the last save. `{time}` is replaced with the relative time, e.g. "2 minutes ago". */
    savedAt: string;
}

const defaultLabels: SaveStateLabels = {
    saved: "All changes saved",
    dirty: "Unsaved changes",
    saving: "Saving …",
    error: "Not saved",
    savedAt: "Saved {time}",
};

export interface SaveStateProps<
    Dot extends ElementType = "span",
    Label extends ElementType = "span",
    TooltipSlot extends TooltipElement = JSXElementConstructor<TooltipProps>,
> extends Omit<HTMLAttributes<HTMLSpanElement>, "className" | "children"> {
    /** Whether everything is saved, there are unsaved changes, saving is in progress, or saving failed. */
    state: SaveStateValue;
    /** The time of the last save, shown as "Saved 2 minutes ago" in the tooltip. */
    savedAt?: Date;
    /**
     * The locale of the relative time in the tooltip.
     *
     * @defaultValue `"en"`
     */
    locale?: string;
    /** The texts of the states and the tooltip. */
    labels?: Partial<SaveStateLabels>;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: SaveStateSlots<Dot, Label, TooltipSlot>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: SaveStateSlotProps<Dot, Label, TooltipSlot>;
}

const relativeTimeUnits: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
];

function formatRelativeTime(date: Date, locale: string) {
    const seconds = Math.round((date.getTime() - Date.now()) / 1000);
    const format = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
    for (const [unit, unitSeconds] of relativeTimeUnits) {
        if (Math.abs(seconds) >= unitSeconds) {
            return format.format(Math.round(seconds / unitSeconds), unit);
        }
    }
    return format.format(0, "second");
}

/**
 * Shows in the page header of an edit page whether everything is saved. Quiet while saved, it stands out with unsaved changes and errors.
 */
export const SaveState: <
    Dot extends ElementType = "span",
    Label extends ElementType = "span",
    TooltipSlot extends TooltipElement = JSXElementConstructor<TooltipProps>,
>(
    props: SaveStateProps<Dot, Label, TooltipSlot> & RefAttributes<HTMLSpanElement>,
) => ReactNode = forwardRef(function SaveState<
    Dot extends ElementType = "span",
    Label extends ElementType = "span",
    TooltipSlot extends TooltipElement = JSXElementConstructor<TooltipProps>,
>(
    { state, savedAt, locale = "en", labels: labelsProp, className, slots, slotProps, ...restProps }: SaveStateProps<Dot, Label, TooltipSlot>,
    ref: ForwardedRef<HTMLSpanElement>,
) {
    const [tooltipOpen, setTooltipOpen] = useState(false);
    const ownerState: SaveStateOwnerState = { state };
    const labels = { ...defaultLabels, ...labelsProp };

    const DotSlot: ElementType = slots?.dot ?? "span";
    const LabelSlot: ElementType = slots?.label ?? "span";
    const TooltipSlotElement: ElementType = slots?.tooltip ?? Tooltip;

    const dotProps = resolveSlotProps<SaveStateOwnerState, Dot, "span">({
        ownProps: { className: styles.dot, "aria-hidden": true },
        slotProps: slotProps?.dot,
        ownerState,
    });
    const labelProps = resolveSlotProps<SaveStateOwnerState, Label, "span">({
        ownProps: { className: styles.label },
        slotProps: slotProps?.label,
        ownerState,
    });

    const root = (
        <span
            role="status"
            tabIndex={savedAt != null ? 0 : undefined}
            {...restProps}
            ref={ref}
            data-state={ownerState.state}
            className={clsx(styles.root, className)}
        >
            <DotSlot {...dotProps} />
            <LabelSlot {...labelProps}>{labels[ownerState.state]}</LabelSlot>
        </span>
    );

    if (savedAt == null) {
        return root;
    }

    return (
        <TooltipSlotElement
            {...slotProps?.tooltip}
            open={tooltipOpen}
            onOpenChange={setTooltipOpen}
            content={labels.savedAt.replace("{time}", formatRelativeTime(savedAt, locale))}
        >
            {root}
        </TooltipSlotElement>
    );
});
