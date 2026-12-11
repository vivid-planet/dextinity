import { Switch as BaseSwitch } from "@base-ui/react/switch";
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
    useId,
} from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { type ControlAriaProps, isAriaInvalid, useSingleChoiceFieldWarning } from "../field/ControlFrame";
import { useFieldContext } from "../field/fieldContext";
import styles from "./Switch.module.scss";

type SwitchSize = "default" | "small";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type SwitchOwnerState = {
    size: SwitchSize;
    checked: boolean;
    disabled: boolean;
    readOnly: boolean;
    required: boolean;
    invalid: boolean;
};

type SwitchControlElement = JSXElementConstructor<ComponentPropsWithRef<typeof BaseSwitch.Root>>;
type SwitchThumbElement = JSXElementConstructor<ComponentPropsWithRef<typeof BaseSwitch.Thumb>>;

export interface SwitchSlots<
    Row extends ElementType = "label",
    Control extends SwitchControlElement = typeof BaseSwitch.Root,
    Thumb extends SwitchThumbElement = typeof BaseSwitch.Thumb,
    Text extends ElementType = "span",
    Label extends ElementType = "span",
    Description extends ElementType = "span",
> {
    /**
     * Element for the `row` slot.
     *
     * @defaultValue `label`
     */
    row?: Row;
    /**
     * Element for the `control` slot.
     *
     * @defaultValue base-ui `Switch.Root`
     */
    control?: Control;
    /**
     * Element for the `thumb` slot.
     *
     * @defaultValue base-ui `Switch.Thumb`
     */
    thumb?: Thumb;
    /**
     * Element for the `text` slot.
     *
     * @defaultValue `span`
     */
    text?: Text;
    /**
     * Element for the `label` slot.
     *
     * @defaultValue `span`
     */
    label?: Label;
    /**
     * Element for the `description` slot.
     *
     * @defaultValue `span`
     */
    description?: Description;
}

export interface SwitchSlotProps<
    Row extends ElementType = "label",
    Control extends SwitchControlElement = typeof BaseSwitch.Root,
    Thumb extends SwitchThumbElement = typeof BaseSwitch.Thumb,
    Text extends ElementType = "span",
    Label extends ElementType = "span",
    Description extends ElementType = "span",
> {
    /** Props for the `row` slot, the clickable row of the text and the track. */
    row?: SlotPropsValue<SwitchOwnerState, Row>;
    /** Props for the `control` slot, the track that holds the switch's role and focus. */
    control?: SlotPropsValue<SwitchOwnerState, Control>;
    /** Props for the `thumb` slot. */
    thumb?: SlotPropsValue<SwitchOwnerState, Thumb>;
    /** Props for the `text` slot, which holds the label and the description. */
    text?: SlotPropsValue<SwitchOwnerState, Text>;
    /** Props for the `label` slot. */
    label?: SlotPropsValue<SwitchOwnerState, Label>;
    /** Props for the `description` slot. */
    description?: SlotPropsValue<SwitchOwnerState, Description>;
}

export interface SwitchProps<
    Row extends ElementType = "label",
    Control extends SwitchControlElement = typeof BaseSwitch.Root,
    Thumb extends SwitchThumbElement = typeof BaseSwitch.Thumb,
    Text extends ElementType = "span",
    Label extends ElementType = "span",
    Description extends ElementType = "span",
>
    extends ControlAriaProps, Omit<HTMLAttributes<HTMLDivElement>, "className" | "children" | "onChange" | keyof ControlAriaProps> {
    /**
     * A second line under the label, e.g. what the setting does or why it is disabled. It stays when the `Field` around the switch shows
     * a validation message, which replaces only the field's own `description`.
     */
    description?: ReactNode;
    /** Whether the switch is on. */
    checked: boolean;
    /** Called with the new state when the switch is toggled. */
    onChange: (checked: boolean) => void;
    /**
     * Prevents interaction with the switch. Say why in `description`. Ignored inside a `Field`, which takes it from its own `disabled`.
     *
     * @defaultValue `false`
     */
    disabled?: boolean;
    /**
     * Shows the state without letting the user change it. Ignored inside a `Field`, which takes it from its own `readOnly`.
     *
     * @defaultValue `false`
     */
    readOnly?: boolean;
    /**
     * `small` in table rows and dense panels.
     *
     * @defaultValue `"default"`
     */
    size?: SwitchSize;
    /** Identifies the field when a form is submitted. */
    name?: string;
    /** The label, which names the switch even inside a `Field`. Without a visible label, set `aria-label`. */
    children?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: SwitchSlots<Row, Control, Thumb, Text, Label, Description>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: SwitchSlotProps<Row, Control, Thumb, Text, Label, Description>;
}

/**
 * Turns a setting on or off, for settings that take effect immediately or on save. For a validation message, e.g. on a switch that must
 * be on, put it in a `Field` with `layout="group"` and without `label`: the switch takes the field's message, state, `required`,
 * `disabled`, and `readOnly`, and its own text names it.
 */
export const Switch: <
    Row extends ElementType = "label",
    Control extends SwitchControlElement = typeof BaseSwitch.Root,
    Thumb extends SwitchThumbElement = typeof BaseSwitch.Thumb,
    Text extends ElementType = "span",
    Label extends ElementType = "span",
    Description extends ElementType = "span",
>(
    props: SwitchProps<Row, Control, Thumb, Text, Label, Description> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function Switch<
    Row extends ElementType = "label",
    Control extends SwitchControlElement = typeof BaseSwitch.Root,
    Thumb extends SwitchThumbElement = typeof BaseSwitch.Thumb,
    Text extends ElementType = "span",
    Label extends ElementType = "span",
    Description extends ElementType = "span",
>(
    {
        children,
        description,
        checked,
        onChange,
        disabled = false,
        readOnly = false,
        size = "default",
        name,
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledBy,
        "aria-describedby": ariaDescribedBy,
        "aria-invalid": ariaInvalid,
        className,
        slots,
        slotProps,
        ...restProps
    }: SwitchProps<Row, Control, Thumb, Text, Label, Description>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const fieldControl = useFieldContext()?.control;
    useSingleChoiceFieldWarning("Switch", children != null);
    const ownerState: SwitchOwnerState = {
        size,
        checked,
        disabled: fieldControl != null ? fieldControl.disabled : disabled,
        readOnly: fieldControl != null ? fieldControl.readOnly : readOnly,
        required: fieldControl?.required === true,
        invalid: isAriaInvalid(ariaInvalid) || fieldControl?.["aria-invalid"] === true,
    };
    const labelId = useId();
    const descriptionId = useId();
    const hasLabel = children != null;
    const hasDescription = description != null;
    // The switch's own text names it; the field's label names it only without text
    const labelledBy = ariaLabelledBy ?? (hasLabel ? labelId : fieldControl?.["aria-labelledby"]);

    const RowSlot: ElementType = slots?.row ?? "label";
    const ControlSlot: ElementType = slots?.control ?? BaseSwitch.Root;
    const ThumbSlot: ElementType = slots?.thumb ?? BaseSwitch.Thumb;
    const TextSlot: ElementType = slots?.text ?? "span";
    const LabelSlot: ElementType = slots?.label ?? "span";
    const DescriptionSlot: ElementType = slots?.description ?? "span";

    const controlProps = resolveSlotProps<SwitchOwnerState, Control, typeof BaseSwitch.Root>({
        ownProps: {
            className: styles.control,
            id: fieldControl?.id,
            checked,
            disabled: ownerState.disabled,
            readOnly: ownerState.readOnly,
            required: ownerState.required,
            name,
            onCheckedChange: (nextChecked: boolean) => onChange(nextChecked),
            "aria-label": ariaLabel,
            "aria-labelledby": labelledBy,
            "aria-describedby": clsx(hasDescription && descriptionId, fieldControl?.["aria-describedby"], ariaDescribedBy) || undefined,
            "aria-invalid": ownerState.invalid ? true : undefined,
        },
        slotProps: slotProps?.control,
        ownerState,
    });
    const rowProps = resolveSlotProps<SwitchOwnerState, Row, "label">({
        ownProps: { className: styles.row },
        slotProps: slotProps?.row,
        ownerState,
    });
    const thumbProps = resolveSlotProps<SwitchOwnerState, Thumb, typeof BaseSwitch.Thumb>({
        ownProps: { className: styles.thumb },
        slotProps: slotProps?.thumb,
        ownerState,
    });
    const textProps = resolveSlotProps<SwitchOwnerState, Text, "span">({
        ownProps: { className: styles.text },
        slotProps: slotProps?.text,
        ownerState,
    });
    const labelProps = resolveSlotProps<SwitchOwnerState, Label, "span">({
        ownProps: { id: labelId, className: styles.label },
        slotProps: slotProps?.label,
        ownerState,
    });
    const descriptionProps = resolveSlotProps<SwitchOwnerState, Description, "span">({
        ownProps: { id: descriptionId, className: styles.description },
        slotProps: slotProps?.description,
        ownerState,
    });

    return (
        <div
            {...restProps}
            ref={ref}
            data-size={ownerState.size}
            data-checked={ownerState.checked ? "" : undefined}
            data-disabled={ownerState.disabled ? "" : undefined}
            data-readonly={ownerState.readOnly ? "" : undefined}
            data-required={ownerState.required ? "" : undefined}
            data-invalid={ownerState.invalid ? "" : undefined}
            className={clsx(styles.root, className)}
        >
            <RowSlot {...rowProps}>
                {(hasLabel || hasDescription) && (
                    <TextSlot {...textProps}>
                        {hasLabel && (
                            <LabelSlot {...labelProps}>
                                {children}
                                {ownerState.required && fieldControl?.["aria-labelledby"] == null && <span className={styles.required} aria-hidden />}
                            </LabelSlot>
                        )}
                        {hasDescription && <DescriptionSlot {...descriptionProps}>{description}</DescriptionSlot>}
                    </TextSlot>
                )}
                <ControlSlot {...controlProps}>
                    <ThumbSlot {...thumbProps} />
                </ControlSlot>
            </RowSlot>
        </div>
    );
});
