import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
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
import { type ControlAriaProps, isAriaInvalid, useSingleChoiceFieldWarning } from "../field/ControlFrame";
import { useFieldContext } from "../field/fieldContext";
import { Icon } from "../icon/Icon";
import styles from "./Checkbox.module.scss";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type CheckboxOwnerState = {
    checked: boolean;
    indeterminate: boolean;
    disabled: boolean;
    readOnly: boolean;
    required: boolean;
    invalid: boolean;
};

type CheckboxControlElement = JSXElementConstructor<ComponentPropsWithRef<typeof BaseCheckbox.Root>>;
type CheckboxIndicatorElement = JSXElementConstructor<ComponentPropsWithRef<typeof BaseCheckbox.Indicator>>;

export interface CheckboxSlots<
    Row extends ElementType = "label",
    Control extends CheckboxControlElement = typeof BaseCheckbox.Root,
    Indicator extends CheckboxIndicatorElement = typeof BaseCheckbox.Indicator,
    Label extends ElementType = "span",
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
     * @defaultValue base-ui `Checkbox.Root`
     */
    control?: Control;
    /**
     * Element for the `indicator` slot.
     *
     * @defaultValue base-ui `Checkbox.Indicator`
     */
    indicator?: Indicator;
    /**
     * Element for the `label` slot.
     *
     * @defaultValue `span`
     */
    label?: Label;
}

export interface CheckboxSlotProps<
    Row extends ElementType = "label",
    Control extends CheckboxControlElement = typeof BaseCheckbox.Root,
    Indicator extends CheckboxIndicatorElement = typeof BaseCheckbox.Indicator,
    Label extends ElementType = "span",
> {
    /** Props for the `row` slot, the clickable row of the box and the label. */
    row?: SlotPropsValue<CheckboxOwnerState, Row>;
    /** Props for the `control` slot, the box that holds the checkbox's role and focus. */
    control?: SlotPropsValue<CheckboxOwnerState, Control>;
    /** Props for the `indicator` slot, the check mark or dash inside the box. */
    indicator?: SlotPropsValue<CheckboxOwnerState, Indicator>;
    /** Props for the `label` slot. */
    label?: SlotPropsValue<CheckboxOwnerState, Label>;
}

export interface CheckboxProps<
    Row extends ElementType = "label",
    Control extends CheckboxControlElement = typeof BaseCheckbox.Root,
    Indicator extends CheckboxIndicatorElement = typeof BaseCheckbox.Indicator,
    Label extends ElementType = "span",
>
    extends ControlAriaProps, Omit<HTMLAttributes<HTMLDivElement>, "className" | "children" | "onChange" | keyof ControlAriaProps> {
    /** Whether the checkbox is checked. */
    checked: boolean;
    /** Called with the new state when the checkbox is toggled. */
    onChange: (checked: boolean) => void;
    /**
     * Shows a dash for a partial selection, e.g. on a "Select all" checkbox when only some items are selected. Takes precedence over
     * `checked` visually; toggling still calls `onChange` with the negated `checked`.
     *
     * @defaultValue `false`
     */
    indeterminate?: boolean;
    /**
     * Prevents interaction with the checkbox. Ignored inside a `Field`, which takes it from its own `disabled`.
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
    /** Identifies the field when a form is submitted. */
    name?: string;
    /** The value submitted with the form while the checkbox is checked. */
    value?: string;
    /** The label, which names the checkbox even inside a `Field`. Without a visible label, set `aria-label`. */
    children?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: CheckboxSlots<Row, Control, Indicator, Label>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: CheckboxSlotProps<Row, Control, Indicator, Label>;
}

/**
 * Selects an item, for multiple selection in lists, the page tree, and assets. For a validation message, e.g. on a consent checkbox, put it
 * in a `Field` with `layout="group"` and without `label`: the checkbox takes the field's message, state, `required`, `disabled`, and
 * `readOnly`, and its own text names it.
 */
export const Checkbox: <
    Row extends ElementType = "label",
    Control extends CheckboxControlElement = typeof BaseCheckbox.Root,
    Indicator extends CheckboxIndicatorElement = typeof BaseCheckbox.Indicator,
    Label extends ElementType = "span",
>(
    props: CheckboxProps<Row, Control, Indicator, Label> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function Checkbox<
    Row extends ElementType = "label",
    Control extends CheckboxControlElement = typeof BaseCheckbox.Root,
    Indicator extends CheckboxIndicatorElement = typeof BaseCheckbox.Indicator,
    Label extends ElementType = "span",
>(
    {
        children,
        checked,
        onChange,
        indeterminate = false,
        disabled = false,
        readOnly = false,
        name,
        value,
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledBy,
        "aria-describedby": ariaDescribedBy,
        "aria-invalid": ariaInvalid,
        className,
        slots,
        slotProps,
        ...restProps
    }: CheckboxProps<Row, Control, Indicator, Label>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const fieldControl = useFieldContext()?.control;
    useSingleChoiceFieldWarning("Checkbox", children != null);
    const ownerState: CheckboxOwnerState = {
        checked,
        indeterminate,
        disabled: fieldControl != null ? fieldControl.disabled : disabled,
        readOnly: fieldControl != null ? fieldControl.readOnly : readOnly,
        required: fieldControl?.required === true,
        invalid: isAriaInvalid(ariaInvalid) || fieldControl?.["aria-invalid"] === true,
    };
    // The checkbox's own text names it; the field's label names it only without text
    const labelledBy = ariaLabelledBy ?? (children == null ? fieldControl?.["aria-labelledby"] : undefined);

    const RowSlot: ElementType = slots?.row ?? "label";
    const ControlSlot: ElementType = slots?.control ?? BaseCheckbox.Root;
    const IndicatorSlot: ElementType = slots?.indicator ?? BaseCheckbox.Indicator;
    const LabelSlot: ElementType = slots?.label ?? "span";

    const controlProps = resolveSlotProps<CheckboxOwnerState, Control, typeof BaseCheckbox.Root>({
        ownProps: {
            className: styles.control,
            id: fieldControl?.id,
            checked,
            indeterminate,
            disabled: ownerState.disabled,
            readOnly: ownerState.readOnly,
            required: ownerState.required,
            name,
            value,
            onCheckedChange: (nextChecked: boolean) => onChange(nextChecked),
            "aria-label": ariaLabel,
            "aria-labelledby": labelledBy,
            "aria-invalid": ownerState.invalid ? true : undefined,
            "aria-describedby": clsx(fieldControl?.["aria-describedby"], ariaDescribedBy) || undefined,
        },
        slotProps: slotProps?.control,
        ownerState,
    });
    const indicatorProps = resolveSlotProps<CheckboxOwnerState, Indicator, typeof BaseCheckbox.Indicator>({
        ownProps: { className: styles.indicator },
        slotProps: slotProps?.indicator,
        ownerState,
    });
    const rowProps = resolveSlotProps<CheckboxOwnerState, Row, "label">({
        ownProps: { className: styles.row },
        slotProps: slotProps?.row,
        ownerState,
    });
    const labelProps = resolveSlotProps<CheckboxOwnerState, Label, "span">({
        ownProps: { className: styles.label },
        slotProps: slotProps?.label,
        ownerState,
    });

    return (
        <div
            {...restProps}
            ref={ref}
            data-checked={ownerState.checked ? "" : undefined}
            data-indeterminate={ownerState.indeterminate ? "" : undefined}
            data-disabled={ownerState.disabled ? "" : undefined}
            data-readonly={ownerState.readOnly ? "" : undefined}
            data-required={ownerState.required ? "" : undefined}
            data-invalid={ownerState.invalid ? "" : undefined}
            className={clsx(styles.root, className)}
        >
            <RowSlot {...rowProps}>
                <ControlSlot {...controlProps}>
                    <IndicatorSlot {...indicatorProps}>
                        {ownerState.indeterminate ? <span className={styles.indeterminateMark} /> : <Icon name="check" />}
                    </IndicatorSlot>
                </ControlSlot>
                {children != null && (
                    <LabelSlot {...labelProps}>
                        {children}
                        {ownerState.required && fieldControl?.["aria-labelledby"] == null && <span className={styles.required} aria-hidden />}
                    </LabelSlot>
                )}
            </RowSlot>
        </div>
    );
});
