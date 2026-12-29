import { clsx } from "clsx";
import { type ElementType, type ForwardedRef, forwardRef, Fragment, type HTMLAttributes, type ReactNode, type RefAttributes } from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import styles from "./KeyValueList.module.scss";

type KeyValueListLayout = "columns" | "stacked";

export interface KeyValueListItem {
    /** The name of the property, e.g. "Template". Unique within the list. */
    key: string;
    /** The value, e.g. text, a `StatusIndicator`, or a `Link`. */
    value: ReactNode;
}

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type KeyValueListOwnerState = {
    layout: KeyValueListLayout;
};

export interface KeyValueListSlots<Key extends ElementType = "dt", Value extends ElementType = "dd"> {
    /**
     * Element for the `key` slot.
     *
     * @defaultValue `dt`
     */
    key?: Key;
    /**
     * Element for the `value` slot.
     *
     * @defaultValue `dd`
     */
    value?: Value;
}

export interface KeyValueListSlotProps<Key extends ElementType = "dt", Value extends ElementType = "dd"> {
    /** Props for each `key` slot. */
    key?: SlotPropsValue<KeyValueListOwnerState, Key>;
    /** Props for each `value` slot. */
    value?: SlotPropsValue<KeyValueListOwnerState, Value>;
}

export interface KeyValueListProps<Key extends ElementType = "dt", Value extends ElementType = "dd"> extends Omit<
    HTMLAttributes<HTMLDListElement>,
    "className" | "children"
> {
    /** The pairs, in reading order. */
    items: readonly KeyValueListItem[];
    /**
     * `columns` puts keys and values side by side, `stacked` puts each key above its value, for narrow panels.
     *
     * @defaultValue `"columns"`
     */
    layout?: KeyValueListLayout;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: KeyValueListSlots<Key, Value>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: KeyValueListSlotProps<Key, Value>;
}

/**
 * Properties as pairs, e.g. status, template, and last change of a page.
 */
export const KeyValueList: <Key extends ElementType = "dt", Value extends ElementType = "dd">(
    props: KeyValueListProps<Key, Value> & RefAttributes<HTMLDListElement>,
) => ReactNode = forwardRef(function KeyValueList<Key extends ElementType = "dt", Value extends ElementType = "dd">(
    { items, layout = "columns", className, slots, slotProps, ...restProps }: KeyValueListProps<Key, Value>,
    ref: ForwardedRef<HTMLDListElement>,
) {
    const ownerState: KeyValueListOwnerState = { layout };

    const KeySlot: ElementType = slots?.key ?? "dt";
    const ValueSlot: ElementType = slots?.value ?? "dd";

    const keyProps = resolveSlotProps<KeyValueListOwnerState, Key, "dt">({
        ownProps: { className: styles.key },
        slotProps: slotProps?.key,
        ownerState,
    });
    const valueProps = resolveSlotProps<KeyValueListOwnerState, Value, "dd">({
        ownProps: { className: styles.value },
        slotProps: slotProps?.value,
        ownerState,
    });

    return (
        <dl {...restProps} ref={ref} data-layout={ownerState.layout} className={clsx(styles.root, className)}>
            {items.map((item) => (
                <Fragment key={item.key}>
                    <KeySlot {...keyProps}>{item.key}</KeySlot>
                    <ValueSlot {...valueProps}>{item.value}</ValueSlot>
                </Fragment>
            ))}
        </dl>
    );
});
