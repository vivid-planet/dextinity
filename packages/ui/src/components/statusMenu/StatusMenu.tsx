import { clsx } from "clsx";
import { type ButtonHTMLAttributes, forwardRef } from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { Icon } from "../icon/Icon";
import { Menu, type MenuPlacement } from "../menu/Menu";
import { MenuGroup } from "../menu/MenuGroup";
import { MenuRadioGroup } from "../menu/MenuRadioGroup";
import { MenuRadioItem } from "../menu/MenuRadioItem";
import { defaultStatusIndicatorLabels, StatusIndicator, type StatusIndicatorStatus } from "../statusIndicator/StatusIndicator";
import styles from "./StatusMenu.module.scss";

/** A status people can pick in a `StatusMenu`. */
export interface StatusMenuOption {
    /** The status. */
    value: StatusIndicatorStatus;
    /** The text, e.g. translated or "Active" for redirects. Without it, the status's English system word is shown. */
    label?: string;
    /**
     * Keeps the status from being picked, e.g. "Archived" for the home page.
     *
     * @defaultValue `false`
     */
    disabled?: boolean;
}

export interface StatusMenuLabels {
    /** The heading of the menu. */
    menu: string;
    /** The accessible name of the button, from the text of the current status, e.g. "Status: Published". */
    trigger: (status: string) => string;
}

export const defaultStatusMenuLabels: StatusMenuLabels = {
    menu: "Status",
    trigger: (status) => `Status: ${status}`,
};

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type StatusMenuOwnerState = {
    status: StatusIndicatorStatus;
    disabled: boolean;
};

export interface StatusMenuSlotProps {
    /** Props for the `indicator` slot, the current status on the button. */
    indicator?: SlotPropsValue<StatusMenuOwnerState, typeof StatusIndicator>;
    /** Props for the `expandIcon` slot, the chevron that shows on hover and focus. */
    expandIcon?: SlotPropsValue<StatusMenuOwnerState, typeof Icon>;
    /** Props for the `menu` slot, the list of statuses. */
    menu?: SlotPropsValue<StatusMenuOwnerState, typeof Menu>;
}

export interface StatusMenuProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children" | "onChange" | "value"> {
    /** The current status. */
    value: StatusIndicatorStatus;
    /** Called with the status the user picks. */
    onChange: (value: StatusIndicatorStatus) => void;
    /** The statuses to pick from, in this order. */
    options: StatusMenuOption[];
    /** Whether the menu is open. */
    open: boolean;
    /** Called when the button, a status, Escape, or a click outside requests to open or close the menu. */
    onOpenChange: (open: boolean) => void;
    /**
     * The preferred position of the menu next to the button.
     *
     * @defaultValue `"bottom-start"`
     */
    placement?: MenuPlacement;
    /**
     * Shows the status without a way to change it, e.g. for people who may only view.
     *
     * @defaultValue `false`
     */
    disabled?: boolean;
    /** Texts for translation; missing keys fall back to `defaultStatusMenuLabels`. */
    labels?: Partial<StatusMenuLabels>;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: StatusMenuSlotProps;
}

/**
 * Shows a status and changes it in place, e.g. in a row of a list, a table, or a tree. The button shows the status like
 * `StatusIndicator`; it opens a menu with the statuses to pick from.
 */
export const StatusMenu = forwardRef<HTMLButtonElement, StatusMenuProps>(function StatusMenu(
    {
        value,
        onChange,
        options,
        open,
        onOpenChange,
        placement = "bottom-start",
        disabled = false,
        labels: labelsProp,
        className,
        slotProps,
        ...restProps
    },
    ref,
) {
    const labels = { ...defaultStatusMenuLabels, ...labelsProp };
    const ownerState: StatusMenuOwnerState = { status: value, disabled };
    const textOf = (status: StatusIndicatorStatus) =>
        options.find((option) => option.value === status)?.label ?? defaultStatusIndicatorLabels[status];

    const indicatorProps = resolveSlotProps<StatusMenuOwnerState, typeof StatusIndicator, typeof StatusIndicator>({
        ownProps: { status: value, className: styles.indicator, children: <span className={styles.label}>{textOf(value)}</span> },
        slotProps: slotProps?.indicator,
        ownerState,
    });
    const expandIconProps = resolveSlotProps<StatusMenuOwnerState, typeof Icon, typeof Icon>({
        ownProps: { name: "chevron-down", className: styles.expandIcon },
        slotProps: slotProps?.expandIcon,
        ownerState,
    });
    const menuProps = resolveSlotProps<StatusMenuOwnerState, typeof Menu, typeof Menu>({
        ownProps: {
            open,
            onOpenChange,
            placement,
            disabled: ownerState.disabled,
            trigger: (
                <button
                    type="button"
                    aria-label={labels.trigger(textOf(value))}
                    {...restProps}
                    ref={ref}
                    data-status={ownerState.status}
                    data-disabled={ownerState.disabled ? "" : undefined}
                    className={clsx(styles.root, className)}
                >
                    <StatusIndicator {...indicatorProps} />
                    <Icon {...expandIconProps} />
                </button>
            ),
            children: (
                <MenuGroup label={labels.menu}>
                    <MenuRadioGroup
                        value={value}
                        onChange={(nextValue) => {
                            const option = options.find((candidate) => candidate.value === nextValue);
                            if (option != null) {
                                onChange(option.value);
                            }
                        }}
                    >
                        {options.map((option) => (
                            <MenuRadioItem
                                key={option.value}
                                value={option.value}
                                label={textOf(option.value)}
                                disabled={option.disabled}
                                icon={<StatusIndicator status={option.value} decorative />}
                            />
                        ))}
                    </MenuRadioGroup>
                </MenuGroup>
            ),
        },
        slotProps: slotProps?.menu,
        ownerState,
    });

    return <Menu {...menuProps} />;
});
