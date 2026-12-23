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
import { Button, type ButtonProps } from "../button/Button";
import { Icon } from "../icon/Icon";
import { Menu, type MenuPlacement, type MenuProps } from "../menu/Menu";
import { MenuItem } from "../menu/MenuItem";
import styles from "./SplitButton.module.scss";

type SplitButtonVariant = "contained" | "outlined";
type SplitButtonColor = "primary" | "secondary" | "error" | "success";
type SplitButtonSize = "default" | "small";
type SplitButtonButtonElement = ElementType<
    Pick<ButtonProps, "variant" | "color" | "size" | "loading" | "disabled" | "startIcon" | "onClick" | "children">
>;
type SplitButtonMenuElement = ElementType<Pick<MenuProps, "trigger" | "open" | "onOpenChange" | "placement" | "disabled" | "children">>;

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type SplitButtonOwnerState = {
    variant: SplitButtonVariant;
    color: SplitButtonColor;
    size: SplitButtonSize;
    disabled: boolean;
    loading: boolean;
    open: boolean;
};

/**
 * An action of a `SplitButton`, e.g. "Save and close".
 */
export interface SplitButtonAction {
    /** Identifies the action in `mainActionId` and `onMainActionChange`. */
    id: string;
    /** The action, as a verb, e.g. "Save and close". */
    label: string;
    /** Runs the action, from the main button or from the menu. */
    onClick: () => void;
    /** An icon before the label, e.g. `<Icon name="check" />`. */
    icon?: ReactNode;
    /** Prevents running the action. */
    disabled?: boolean;
    /** Why the action is disabled, e.g. "Fill in the required fields first". Shown while the action is in the menu. */
    disabledReason?: string;
}

export interface SplitButtonLabels {
    /** The accessible name of the button that opens the menu with the other actions. */
    menuTrigger: string;
}

export const defaultSplitButtonLabels: SplitButtonLabels = {
    menuTrigger: "More actions",
};

export interface SplitButtonSlots<
    MainButton extends SplitButtonButtonElement = JSXElementConstructor<ButtonProps>,
    MenuTrigger extends SplitButtonButtonElement = JSXElementConstructor<ButtonProps>,
    MenuElement extends SplitButtonMenuElement = JSXElementConstructor<MenuProps>,
> {
    /**
     * Element for the `mainButton` slot.
     *
     * @defaultValue `Button`
     */
    mainButton?: MainButton;
    /**
     * Element for the `menuTrigger` slot.
     *
     * @defaultValue `Button`
     */
    menuTrigger?: MenuTrigger;
    /**
     * Element for the `menu` slot.
     *
     * @defaultValue `Menu`
     */
    menu?: MenuElement;
}

export interface SplitButtonSlotProps<
    MainButton extends SplitButtonButtonElement = JSXElementConstructor<ButtonProps>,
    MenuTrigger extends SplitButtonButtonElement = JSXElementConstructor<ButtonProps>,
    MenuElement extends SplitButtonMenuElement = JSXElementConstructor<MenuProps>,
> {
    /** Props for the `mainButton` slot, the button that runs the main action. */
    mainButton?: SlotPropsValue<SplitButtonOwnerState, MainButton>;
    /** Props for the `menuTrigger` slot, the button that opens the menu. */
    menuTrigger?: SlotPropsValue<SplitButtonOwnerState, MenuTrigger>;
    /** Props for the menu, e.g. its `className`. */
    menu?: Partial<Omit<ComponentPropsWithRef<MenuElement>, "trigger" | "children" | "open" | "onOpenChange" | "placement" | "disabled">>;
}

export interface SplitButtonProps<
    MainButton extends SplitButtonButtonElement = JSXElementConstructor<ButtonProps>,
    MenuTrigger extends SplitButtonButtonElement = JSXElementConstructor<ButtonProps>,
    MenuElement extends SplitButtonMenuElement = JSXElementConstructor<MenuProps>,
> extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children"> {
    /** The actions. The main action is on the button, the others are in the menu. */
    actions: SplitButtonAction[];
    /**
     * The `id` of the action on the button. To let people choose it, e.g. to remember "Save and close" for the next time, pass it
     * together with `onMainActionChange` and store it where it should last, e.g. in `localStorage`. Without it, the first action
     * stays on the button.
     *
     * @defaultValue the `id` of the first action
     */
    mainActionId?: string;
    /** Called with the `id` of an action chosen from the menu, before the action runs. */
    onMainActionChange?: (actionId: string) => void;
    /** Whether the menu is open. */
    open: boolean;
    /** Called when the trigger, an item, Escape, or a click outside requests to open or close the menu. */
    onOpenChange: (open: boolean) => void;
    /**
     * Visual emphasis: `contained` for the main action of an area, `outlined` for less important ones.
     *
     * @defaultValue `"contained"`
     */
    variant?: SplitButtonVariant;
    /**
     * Use `error` for destructive actions and `success` for confirming ones.
     *
     * @defaultValue `"primary"`
     */
    color?: SplitButtonColor;
    /**
     * `small` in toolbars, table rows, and dense panels.
     *
     * @defaultValue `"default"`
     */
    size?: SplitButtonSize;
    /**
     * Prevents running any action and opening the menu.
     *
     * @defaultValue `false`
     */
    disabled?: boolean;
    /**
     * Shows a spinner on the main button while its action runs, and ignores clicks on both buttons.
     *
     * @defaultValue `false`
     */
    loading?: boolean;
    /**
     * The preferred position of the menu next to the buttons. The menu flips when there isn't enough room.
     *
     * @defaultValue `"bottom-end"`
     */
    placement?: MenuPlacement;
    /** Texts for translation; missing keys fall back to `defaultSplitButtonLabels`. */
    labels?: Partial<SplitButtonLabels>;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: SplitButtonSlots<MainButton, MenuTrigger, MenuElement>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: SplitButtonSlotProps<MainButton, MenuTrigger, MenuElement>;
}

/**
 * A button for a main action with a menu of alternative actions next to it, e.g. "Save" with "Save and close".
 */
export const SplitButton: <
    MainButton extends SplitButtonButtonElement = JSXElementConstructor<ButtonProps>,
    MenuTrigger extends SplitButtonButtonElement = JSXElementConstructor<ButtonProps>,
    MenuElement extends SplitButtonMenuElement = JSXElementConstructor<MenuProps>,
>(
    props: SplitButtonProps<MainButton, MenuTrigger, MenuElement> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function SplitButton<
    MainButton extends SplitButtonButtonElement = JSXElementConstructor<ButtonProps>,
    MenuTrigger extends SplitButtonButtonElement = JSXElementConstructor<ButtonProps>,
    MenuElement extends SplitButtonMenuElement = JSXElementConstructor<MenuProps>,
>(
    {
        actions,
        mainActionId,
        onMainActionChange,
        open,
        onOpenChange,
        variant = "contained",
        color = "primary",
        size = "default",
        disabled = false,
        loading = false,
        placement = "bottom-end",
        labels: labelsProp,
        className,
        slots,
        slotProps,
        ...restProps
    }: SplitButtonProps<MainButton, MenuTrigger, MenuElement>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const labels = { ...defaultSplitButtonLabels, ...labelsProp };
    const mainAction = actions.find((action) => action.id === mainActionId) ?? actions[0];
    const otherActions = actions.filter((action) => action !== mainAction);
    const menuDisabled = disabled || loading;
    const ownerState: SplitButtonOwnerState = { variant, color, size, disabled, loading, open: open && !menuDisabled };

    const MainButtonSlot: ElementType = slots?.mainButton ?? Button;
    const MenuTriggerSlot: ElementType = slots?.menuTrigger ?? Button;
    const MenuSlot: ElementType = slots?.menu ?? Menu;

    const mainButtonProps = resolveSlotProps<SplitButtonOwnerState, MainButton, typeof Button>({
        ownProps: {
            className: styles.mainButton,
            variant,
            color,
            size,
            loading,
            disabled: disabled || mainAction?.disabled === true,
            startIcon: mainAction?.icon,
            onClick: () => mainAction?.onClick(),
        },
        slotProps: slotProps?.mainButton,
        ownerState,
    });
    const menuTriggerProps = resolveSlotProps<SplitButtonOwnerState, MenuTrigger, typeof Button>({
        ownProps: {
            className: styles.menuTrigger,
            variant,
            color,
            size,
            disabled: menuDisabled,
            "aria-label": labels.menuTrigger,
            startIcon: <Icon name="chevron-down" />,
        },
        slotProps: slotProps?.menuTrigger,
        ownerState,
    });

    if (mainAction == null) {
        return null;
    }

    return (
        <div
            role="group"
            {...restProps}
            ref={ref}
            data-variant={ownerState.variant}
            data-color={ownerState.color}
            data-size={ownerState.size}
            data-disabled={ownerState.disabled ? "" : undefined}
            data-loading={ownerState.loading ? "" : undefined}
            data-open={ownerState.open ? "" : undefined}
            className={clsx(styles.root, className)}
        >
            <MainButtonSlot {...mainButtonProps}>{mainAction.label}</MainButtonSlot>
            {otherActions.length > 0 && (
                <MenuSlot
                    {...slotProps?.menu}
                    open={ownerState.open}
                    onOpenChange={(nextOpen: boolean) => onOpenChange(nextOpen && !menuDisabled)}
                    placement={placement}
                    disabled={menuDisabled}
                    trigger={<MenuTriggerSlot {...menuTriggerProps} />}
                >
                    {otherActions.map((action) => (
                        <MenuItem
                            key={action.id}
                            label={action.label}
                            icon={action.icon}
                            disabled={action.disabled}
                            disabledReason={action.disabledReason}
                            onClick={() => {
                                onMainActionChange?.(action.id);
                                action.onClick();
                            }}
                        />
                    ))}
                </MenuSlot>
            )}
        </div>
    );
});
