import { clsx } from "clsx";
import {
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
import styles from "./DialogFormActions.module.scss";

type ActionButtonElement = ElementType<Pick<ButtonProps, "variant" | "color" | "disabled" | "loading" | "type" | "form" | "onClick">>;

export interface DialogFormActionsLabels {
    /** The button that closes the dialog without submitting. */
    cancel: string;
}

const defaultLabels: DialogFormActionsLabels = {
    cancel: "Cancel",
};

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type DialogFormActionsOwnerState = {
    submitting: boolean;
};

interface DialogFormActionsSlots<CancelButton extends ActionButtonElement, SubmitButton extends ActionButtonElement> {
    /**
     * Element for the `cancelButton` slot.
     *
     * @defaultValue `Button`
     */
    cancelButton?: CancelButton;
    /**
     * Element for the `submitButton` slot.
     *
     * @defaultValue `Button`
     */
    submitButton?: SubmitButton;
}

export interface DialogFormActionsSlotProps<
    CancelButton extends ActionButtonElement = JSXElementConstructor<ButtonProps>,
    SubmitButton extends ActionButtonElement = JSXElementConstructor<ButtonProps>,
> {
    /** Props for the `cancelButton` slot. */
    cancelButton?: SlotPropsValue<DialogFormActionsOwnerState, CancelButton>;
    /** Props for the `submitButton` slot. */
    submitButton?: SlotPropsValue<DialogFormActionsOwnerState, SubmitButton>;
}

export interface DialogFormActionsProps<
    CancelButton extends ActionButtonElement = JSXElementConstructor<ButtonProps>,
    SubmitButton extends ActionButtonElement = JSXElementConstructor<ButtonProps>,
> extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children"> {
    /** The `id` of the dialog's `form`; the submit button submits it from the footer, outside the form element. */
    formId: string;
    /** The submitting action, as a verb, e.g. "Create" or "Save". */
    submitLabel: string;
    /** Called when Cancel is clicked; close the dialog there. Without it, there is no Cancel button. */
    onCancel?: () => void;
    /**
     * Shows a spinner in the submit button and disables both buttons while the form is submitted. Pair it with `dismissible={false}`
     * on the `Dialog`.
     *
     * @defaultValue `false`
     */
    submitting?: boolean;
    /**
     * Prevents submitting, e.g. until something was changed.
     *
     * @defaultValue `false`
     */
    submitDisabled?: boolean;
    /** Further actions at the start of the footer, e.g. a destructive "Delete". */
    secondaryActions?: ReactNode;
    /** The built-in texts. */
    labels?: Partial<DialogFormActionsLabels>;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: DialogFormActionsSlots<CancelButton, SubmitButton>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: DialogFormActionsSlotProps<CancelButton, SubmitButton>;
}

/**
 * The footer of a `Dialog` that holds a form: Cancel and a submit button wired to the form by its `id`, so the form element stays in the
 * dialog's content and the form library keeps handling the submit.
 */
export const DialogFormActions: <
    CancelButton extends ActionButtonElement = JSXElementConstructor<ButtonProps>,
    SubmitButton extends ActionButtonElement = JSXElementConstructor<ButtonProps>,
>(
    props: DialogFormActionsProps<CancelButton, SubmitButton> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function DialogFormActions<
    CancelButton extends ActionButtonElement = JSXElementConstructor<ButtonProps>,
    SubmitButton extends ActionButtonElement = JSXElementConstructor<ButtonProps>,
>(
    {
        formId,
        submitLabel,
        onCancel,
        submitting = false,
        submitDisabled = false,
        secondaryActions,
        labels: labelsProp,
        className,
        slots,
        slotProps,
        ...restProps
    }: DialogFormActionsProps<CancelButton, SubmitButton>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const labels = { ...defaultLabels, ...labelsProp };
    const ownerState: DialogFormActionsOwnerState = { submitting };

    const CancelButtonSlot: ElementType = slots?.cancelButton ?? Button;
    const SubmitButtonSlot: ElementType = slots?.submitButton ?? Button;

    const cancelButtonProps = resolveSlotProps<DialogFormActionsOwnerState, CancelButton, typeof Button>({
        ownProps: { variant: "text", color: "secondary", disabled: ownerState.submitting },
        slotProps: slotProps?.cancelButton,
        ownerState,
    });
    const submitButtonProps = resolveSlotProps<DialogFormActionsOwnerState, SubmitButton, typeof Button>({
        ownProps: { disabled: submitDisabled, loading: ownerState.submitting },
        slotProps: slotProps?.submitButton,
        ownerState,
    });

    return (
        <div {...restProps} ref={ref} data-submitting={ownerState.submitting ? "" : undefined} className={clsx(styles.root, className)}>
            {secondaryActions != null && <div className={styles.secondaryActions}>{secondaryActions}</div>}
            {onCancel != null && (
                <CancelButtonSlot {...cancelButtonProps} onClick={onCancel}>
                    {labels.cancel}
                </CancelButtonSlot>
            )}
            <SubmitButtonSlot {...submitButtonProps} type="submit" form={formId}>
                {submitLabel}
            </SubmitButtonSlot>
        </div>
    );
});
