import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { clsx } from "clsx";
import {
    type ComponentPropsWithRef,
    type ElementType,
    type ForwardedRef,
    forwardRef,
    type ForwardRefExoticComponent,
    type HTMLAttributes,
    type JSXElementConstructor,
    type ReactNode,
    type RefAttributes,
    useId,
    useLayoutEffect,
    useRef,
    useState,
} from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { useMergedRef } from "../../utils/useMergedRef";
import { type ControlAriaProps, useGroupControl } from "../field/ControlFrame";
import { Icon } from "../icon/Icon";
import { Menu } from "../menu/Menu";
import { MenuRadioGroup } from "../menu/MenuRadioGroup";
import { MenuRadioItem } from "../menu/MenuRadioItem";
import { Tooltip } from "../tooltip/Tooltip";
import styles from "./SegmentedControl.module.scss";

type SegmentedControlSize = "default" | "small";

type DefaultGroup = ForwardRefExoticComponent<Omit<RadioGroup.Props, "value" | "defaultValue" | "onValueChange"> & RefAttributes<HTMLDivElement>>;

type DefaultOption = ForwardRefExoticComponent<Omit<Radio.Root.Props, "value"> & RefAttributes<HTMLSpanElement>>;

type GroupElement = JSXElementConstructor<ComponentPropsWithRef<typeof RadioGroup>>;

type RadioElement = JSXElementConstructor<ComponentPropsWithRef<typeof Radio.Root>>;

type MenuTriggerElement = ElementType<{ type?: "button"; disabled?: boolean }>;

type SegmentedControlOverflow = "menu" | "wrap";

/** One option of `SegmentedControl`. */
export interface SegmentedControlOption<Value extends string = string> {
    /** Identifies the option; `value` and `onChange` use it. */
    value: Value;
    /** The visible text. Leave it out for an icon-only option and set `aria-label` instead. */
    label?: ReactNode;
    /** An icon before the label, or the whole content of an icon-only option. */
    icon?: ReactNode;
    /** The accessible name of an icon-only option, also shown as its tooltip. */
    "aria-label"?: string;
    /** The option as plain text, for the menu shown when the options don't fit. Required when `label` isn't a string and there's no `aria-label`. */
    textValue?: string;
    /** Prevents choosing this option. */
    disabled?: boolean;
}

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type SegmentedControlOwnerState = {
    size: SegmentedControlSize;
    disabled: boolean;
    readOnly: boolean;
    invalid: boolean;
    /** Whether the options don't fit and a menu shows them instead. */
    collapsed: boolean;
};

export interface SegmentedControlSlots<
    Group extends GroupElement,
    OptionElement extends RadioElement,
    OptionIcon extends ElementType,
    MenuTrigger extends MenuTriggerElement,
> {
    /**
     * Element for the `group` slot.
     *
     * @defaultValue base-ui `RadioGroup`
     */
    group?: Group;
    /**
     * Element for the `option` slot.
     *
     * @defaultValue base-ui `Radio.Root`
     */
    option?: OptionElement;
    /**
     * Element for the `optionIcon` slot.
     *
     * @defaultValue `span`
     */
    optionIcon?: OptionIcon;
    /**
     * Element for the `menuTrigger` slot.
     *
     * @defaultValue `button`
     */
    menuTrigger?: MenuTrigger;
}

export interface SegmentedControlSlotProps<
    Group extends GroupElement = DefaultGroup,
    OptionElement extends RadioElement = DefaultOption,
    OptionIcon extends ElementType = "span",
    MenuTrigger extends MenuTriggerElement = "button",
> {
    /** Props for the `group` slot, the track that holds the options and the radio group's role. */
    group?: SlotPropsValue<SegmentedControlOwnerState, Group>;
    /** Props for the `option` slot, each option's radio. */
    option?: SlotPropsValue<SegmentedControlOwnerState, OptionElement>;
    /** Props for the `optionIcon` slot. */
    optionIcon?: SlotPropsValue<SegmentedControlOwnerState, OptionIcon>;
    /** Props for the `menuTrigger` slot, the button that opens the menu of options when they don't fit. */
    menuTrigger?: SlotPropsValue<SegmentedControlOwnerState, MenuTrigger>;
}

export interface SegmentedControlProps<
    Value extends string = string,
    Group extends GroupElement = DefaultGroup,
    OptionElement extends RadioElement = DefaultOption,
    OptionIcon extends ElementType = "span",
    MenuTrigger extends MenuTriggerElement = "button",
>
    extends ControlAriaProps, Omit<HTMLAttributes<HTMLDivElement>, "className" | "children" | "onChange" | "defaultValue" | keyof ControlAriaProps> {
    /** Two to four mutually exclusive options. For more, use a `Select`. */
    options: ReadonlyArray<SegmentedControlOption<Value>>;
    /** The chosen option's value. */
    value: Value;
    /** Called with the newly chosen option's value. */
    onChange: (value: Value) => void;
    /**
     * `small` for toolbars, e.g. a device switch above a preview.
     *
     * @defaultValue `"default"`
     */
    size?: SegmentedControlSize;
    /**
     * What happens when the options don't fit in one row: `menu` shows the chosen option with a menu of all options, `wrap` wraps the options
     * onto more rows.
     *
     * @defaultValue `"menu"`
     */
    overflow?: SegmentedControlOverflow;
    /**
     * Prevents interaction with the whole group. Ignored inside a `Field`, which takes it from its own `disabled`.
     *
     * @defaultValue `false`
     */
    disabled?: boolean;
    /**
     * Shows the chosen option without letting the user change it. Ignored inside a `Field`, which takes it from its own `readOnly`.
     *
     * @defaultValue `false`
     */
    readOnly?: boolean;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: SegmentedControlSlots<Group, OptionElement, OptionIcon, MenuTrigger>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: SegmentedControlSlotProps<Group, OptionElement, OptionIcon, MenuTrigger>;
}

function optionText(option: SegmentedControlOption<string>): string {
    if (typeof option.label === "string" || typeof option.label === "number") {
        return String(option.label);
    }
    return option.textValue ?? option["aria-label"] ?? "";
}

/**
 * Tells whether the options are wider than the space the control may take, also while the menu replaces them.
 */
function useOptionsOverflow(enabled: boolean) {
    const [overflows, setOverflows] = useState(false);
    const rootRef = useRef<HTMLDivElement | null>(null);
    const groupRef = useRef<HTMLDivElement | null>(null);

    useLayoutEffect(() => {
        const root = rootRef.current;
        const group = groupRef.current;
        if (!enabled || root == null || group == null) {
            setOverflows(false);
            return;
        }
        const measure = () => setOverflows(group.offsetWidth > root.clientWidth + 1);
        measure();
        if (typeof ResizeObserver === "undefined") {
            return;
        }
        const observer = new ResizeObserver(measure);
        observer.observe(root);
        observer.observe(group);
        return () => observer.disconnect();
    }, [enabled]);

    return { overflows, rootRef, groupRef };
}

/**
 * Chooses one of two to four mutually exclusive options, e.g. a view or a device. When the options don't fit, a menu shows them instead.
 * On its own, e.g. in a toolbar, name it with `aria-label`; in a form, put it in a `Field` with `layout="group"`, whose label names it.
 */
export const SegmentedControl = forwardRef(function SegmentedControl<
    Value extends string = string,
    Group extends GroupElement = DefaultGroup,
    OptionElement extends RadioElement = DefaultOption,
    OptionIcon extends ElementType = "span",
    MenuTrigger extends MenuTriggerElement = "button",
>(
    {
        options,
        value,
        onChange,
        size = "default",
        overflow = "menu",
        disabled,
        readOnly,
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledBy,
        "aria-describedby": ariaDescribedBy,
        "aria-invalid": ariaInvalid,
        className,
        slots,
        slotProps,
        ...restProps
    }: SegmentedControlProps<Value, Group, OptionElement, OptionIcon, MenuTrigger>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const { overflows, rootRef, groupRef } = useOptionsOverflow(overflow === "menu");
    const { control, nameId, hiddenLabel } = useGroupControl({
        controlName: "SegmentedControl",
        disabled,
        readOnly,
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledBy,
        "aria-describedby": ariaDescribedBy,
        "aria-invalid": ariaInvalid,
    });
    const ownerState: SegmentedControlOwnerState = {
        size,
        disabled: control.disabled,
        readOnly: control.readOnly,
        invalid: control["aria-invalid"] === true,
        collapsed: overflows,
    };
    const [menuOpen, setMenuOpen] = useState(false);
    const valueId = `${useId()}value`;

    const setRootRef = useMergedRef(rootRef, ref);

    const GroupSlot: ElementType = slots?.group ?? RadioGroup;
    const OptionSlot: ElementType = slots?.option ?? Radio.Root;
    const OptionIconSlot: ElementType = slots?.optionIcon ?? "span";
    const MenuTriggerSlot: ElementType = slots?.menuTrigger ?? "button";

    const groupProps = resolveSlotProps<SegmentedControlOwnerState, Group, DefaultGroup>({
        ownProps: {
            className: styles.group,
            "aria-label": control["aria-label"],
            "aria-labelledby": control["aria-labelledby"],
            "aria-describedby": control["aria-describedby"],
            "aria-invalid": control["aria-invalid"],
            "aria-required": control["aria-required"],
        },
        slotProps: slotProps?.group,
        ownerState,
    });
    const iconProps = resolveSlotProps<SegmentedControlOwnerState, OptionIcon, "span">({
        ownProps: { className: styles.optionIcon },
        slotProps: slotProps?.optionIcon,
        ownerState,
    });
    const menuTriggerProps = resolveSlotProps<SegmentedControlOwnerState, MenuTrigger, "button">({
        ownProps: {
            type: "button",
            className: styles.menuTrigger,
            disabled: ownerState.disabled,
            "aria-labelledby": clsx(nameId, valueId),
            "aria-describedby": control["aria-describedby"],
            "aria-invalid": control["aria-invalid"],
        },
        slotProps: slotProps?.menuTrigger,
        ownerState,
    });

    const chosenOption = options.find((option) => option.value === value);

    return (
        <div
            {...restProps}
            ref={setRootRef}
            data-size={ownerState.size}
            data-disabled={ownerState.disabled ? "" : undefined}
            data-readonly={ownerState.readOnly ? "" : undefined}
            data-invalid={ownerState.invalid ? "" : undefined}
            data-collapsed={ownerState.collapsed ? "" : undefined}
            data-overflow={overflow}
            className={clsx(styles.root, className)}
        >
            {ownerState.collapsed && (
                <>
                    {hiddenLabel}
                    <Menu
                        open={menuOpen}
                        onOpenChange={setMenuOpen}
                        disabled={ownerState.disabled}
                        trigger={
                            <MenuTriggerSlot {...menuTriggerProps}>
                                <span id={valueId} className={styles.menuTriggerValue}>
                                    {chosenOption?.icon != null && <OptionIconSlot {...iconProps}>{chosenOption.icon}</OptionIconSlot>}
                                    {chosenOption != null && (chosenOption.label ?? chosenOption["aria-label"])}
                                </span>
                                <Icon name="chevron-down" className={styles.menuTriggerChevron} />
                            </MenuTriggerSlot>
                        }
                    >
                        <MenuRadioGroup value={value} onChange={(next) => !ownerState.readOnly && next !== value && onChange(next as Value)}>
                            {options.map((option) => (
                                <MenuRadioItem
                                    key={option.value}
                                    value={option.value}
                                    label={optionText(option)}
                                    icon={option.icon}
                                    disabled={option.disabled}
                                />
                            ))}
                        </MenuRadioGroup>
                    </Menu>
                </>
            )}
            <GroupSlot
                {...groupProps}
                ref={groupRef}
                value={value}
                onValueChange={(next: Value) => {
                    if (next !== value) {
                        onChange(next);
                    }
                }}
                disabled={ownerState.disabled}
                readOnly={ownerState.readOnly}
                aria-hidden={ownerState.collapsed ? true : undefined}
            >
                {options.map((option) => {
                    const isIconOnly = option.label == null;
                    const optionProps = resolveSlotProps<SegmentedControlOwnerState, OptionElement, DefaultOption>({
                        ownProps: {
                            className: styles.option,
                            disabled: option.disabled,
                            "aria-label": option["aria-label"],
                        },
                        slotProps: slotProps?.option,
                        ownerState,
                    });
                    const radio = (
                        <OptionSlot key={option.value} {...optionProps} value={option.value}>
                            {option.icon != null && <OptionIconSlot {...iconProps}>{option.icon}</OptionIconSlot>}
                            {option.label}
                        </OptionSlot>
                    );
                    return isIconOnly && option["aria-label"] != null ? (
                        <Tooltip key={option.value} content={option["aria-label"]}>
                            {radio}
                        </Tooltip>
                    ) : (
                        radio
                    );
                })}
            </GroupSlot>
        </div>
    );
}) as <
    Value extends string = string,
    Group extends GroupElement = DefaultGroup,
    OptionElement extends RadioElement = DefaultOption,
    OptionIcon extends ElementType = "span",
    MenuTrigger extends MenuTriggerElement = "button",
>(
    props: SegmentedControlProps<Value, Group, OptionElement, OptionIcon, MenuTrigger> & RefAttributes<HTMLDivElement>,
) => ReactNode;
