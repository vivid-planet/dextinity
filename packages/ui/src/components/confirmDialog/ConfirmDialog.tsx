import { clsx } from "clsx";
import {
    type ComponentPropsWithRef,
    type ElementType,
    type ForwardedRef,
    forwardRef,
    type JSXElementConstructor,
    type ReactNode,
    type RefAttributes,
} from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { Button, type ButtonProps } from "../button/Button";
import { Dialog, type DialogProps } from "../dialog/Dialog";
import styles from "./ConfirmDialog.module.scss";

type ConfirmDialogColor = "default" | "error";

type DialogSlotElement = ElementType<
    Pick<DialogProps, "open" | "onOpenChange" | "title" | "description" | "footer" | "role" | "size" | "hideCloseButton" | "dismissible">
>;
type ActionButtonElement = ElementType<Pick<ButtonProps, "variant" | "color" | "disabled" | "loading" | "startIcon" | "onClick">>;

const defaultLabels = {
    cancel: "Cancel",
};

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type ConfirmDialogOwnerState = {
    color: ConfirmDialogColor;
};

interface ConfirmDialogSlots<
    DialogElement extends DialogSlotElement,
    CancelButton extends ActionButtonElement,
    SecondaryButton extends ActionButtonElement,
    ConfirmButton extends ActionButtonElement,
> {
    /**
     * Element for the `dialog` slot.
     *
     * @defaultValue `Dialog`
     */
    dialog?: DialogElement;
    /**
     * Element for the `cancelButton` slot.
     *
     * @defaultValue `Button`
     */
    cancelButton?: CancelButton;
    /**
     * Element for the `secondaryButton` slot.
     *
     * @defaultValue `Button`
     */
    secondaryButton?: SecondaryButton;
    /**
     * Element for the `confirmButton` slot.
     *
     * @defaultValue `Button`
     */
    confirmButton?: ConfirmButton;
}

export interface ConfirmDialogSlotProps<
    DialogElement extends DialogSlotElement = JSXElementConstructor<DialogProps>,
    CancelButton extends ActionButtonElement = JSXElementConstructor<ButtonProps>,
    SecondaryButton extends ActionButtonElement = JSXElementConstructor<ButtonProps>,
    ConfirmButton extends ActionButtonElement = JSXElementConstructor<ButtonProps>,
> {
    /** Props for the `dialog` slot, e.g. its `slotProps`. */
    dialog?: Partial<Omit<ComponentPropsWithRef<DialogElement>, "open" | "onOpenChange" | "title" | "description" | "footer" | "role">>;
    /** Props for the `cancelButton` slot. */
    cancelButton?: SlotPropsValue<ConfirmDialogOwnerState, CancelButton>;
    /** Props for the `secondaryButton` slot. */
    secondaryButton?: SlotPropsValue<ConfirmDialogOwnerState, SecondaryButton>;
    /** Props for the `confirmButton` slot. */
    confirmButton?: SlotPropsValue<ConfirmDialogOwnerState, ConfirmButton>;
}

export interface ConfirmDialogProps<
    DialogElement extends DialogSlotElement = JSXElementConstructor<DialogProps>,
    CancelButton extends ActionButtonElement = JSXElementConstructor<ButtonProps>,
    SecondaryButton extends ActionButtonElement = JSXElementConstructor<ButtonProps>,
    ConfirmButton extends ActionButtonElement = JSXElementConstructor<ButtonProps>,
> {
    /** Whether the dialog is open. */
    open: boolean;
    /** Called when Cancel or Escape requests to close the dialog. */
    onOpenChange: (open: boolean) => void;
    /** What happens, as a question, e.g. "Delete “Careers” and 3 subpages?". */
    title: string;
    /** The consequence, in one sentence. */
    description?: string;
    /** The confirming action, as a verb, e.g. "Save and continue" or "Delete". */
    confirmLabel: string;
    /** Called when the confirming action is clicked. Close the dialog through `open` once the action is done. */
    onConfirm: () => void;
    /** An icon before the confirming action's label, e.g. `<Icon name="trash" />`. */
    confirmIcon?: ReactNode;
    /** A third option between Cancel and the confirming action, e.g. "Discard". */
    secondaryLabel?: string;
    /** Called when the third option is clicked. */
    onSecondary?: () => void;
    /**
     * `error` marks the confirming action as destructive.
     *
     * @defaultValue `"default"`
     */
    color?: ConfirmDialogColor;
    /**
     * Shows a spinner in the confirming action while it runs; meanwhile, the other actions are disabled and the dialog can't be closed.
     *
     * @defaultValue `false`
     */
    loading?: boolean;
    /** Built-in texts, e.g. the cancel button's label. */
    labels?: Partial<typeof defaultLabels>;
    /** Details that help decide, between the description and the actions, e.g. what a deletion takes along. */
    children?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: ConfirmDialogSlots<DialogElement, CancelButton, SecondaryButton, ConfirmButton>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: ConfirmDialogSlotProps<DialogElement, CancelButton, SecondaryButton, ConfirmButton>;
}

/**
 * Asks before an action that loses data and can't be undone, e.g. leaving with unsaved changes or deleting for good.
 * Prefer doing the action right away and offering Undo in a `Toast`.
 */
export const ConfirmDialog: <
    DialogElement extends DialogSlotElement = JSXElementConstructor<DialogProps>,
    CancelButton extends ActionButtonElement = JSXElementConstructor<ButtonProps>,
    SecondaryButton extends ActionButtonElement = JSXElementConstructor<ButtonProps>,
    ConfirmButton extends ActionButtonElement = JSXElementConstructor<ButtonProps>,
>(
    props: ConfirmDialogProps<DialogElement, CancelButton, SecondaryButton, ConfirmButton> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function ConfirmDialog<
    DialogElement extends DialogSlotElement = JSXElementConstructor<DialogProps>,
    CancelButton extends ActionButtonElement = JSXElementConstructor<ButtonProps>,
    SecondaryButton extends ActionButtonElement = JSXElementConstructor<ButtonProps>,
    ConfirmButton extends ActionButtonElement = JSXElementConstructor<ButtonProps>,
>(
    {
        open,
        onOpenChange,
        title,
        description,
        children,
        confirmLabel,
        onConfirm,
        confirmIcon,
        secondaryLabel,
        onSecondary,
        color = "default",
        loading = false,
        labels: labelsProp,
        className,
        slots,
        slotProps,
    }: ConfirmDialogProps<DialogElement, CancelButton, SecondaryButton, ConfirmButton>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const ownerState: ConfirmDialogOwnerState = { color };
    const labels = { ...defaultLabels, ...labelsProp };
    const isDestructive = ownerState.color === "error";

    const DialogSlot: ElementType = slots?.dialog ?? Dialog;
    const CancelButtonSlot: ElementType = slots?.cancelButton ?? Button;
    const SecondaryButtonSlot: ElementType = slots?.secondaryButton ?? Button;
    const ConfirmButtonSlot: ElementType = slots?.confirmButton ?? Button;

    const cancelButtonProps = resolveSlotProps<ConfirmDialogOwnerState, CancelButton, typeof Button>({
        ownProps: { variant: "text", color: "secondary", disabled: loading },
        slotProps: slotProps?.cancelButton,
        ownerState,
    });
    const secondaryButtonProps = resolveSlotProps<ConfirmDialogOwnerState, SecondaryButton, typeof Button>({
        ownProps: { variant: "outlined", color: "secondary", disabled: loading },
        slotProps: slotProps?.secondaryButton,
        ownerState,
    });
    const confirmButtonProps = resolveSlotProps<ConfirmDialogOwnerState, ConfirmButton, typeof Button>({
        ownProps: {
            variant: isDestructive ? "outlined" : "contained",
            color: isDestructive ? "error" : "primary",
            startIcon: confirmIcon,
            loading,
        },
        slotProps: slotProps?.confirmButton,
        ownerState,
    });

    return (
        <DialogSlot
            {...slotProps?.dialog}
            ref={ref}
            open={open}
            onOpenChange={onOpenChange}
            title={title}
            description={description}
            role="alertdialog"
            size="small"
            hideCloseButton
            dismissible={!loading}
            data-color={ownerState.color}
            className={clsx(styles.root, className)}
            footer={
                <>
                    <CancelButtonSlot {...cancelButtonProps} onClick={() => onOpenChange(false)}>
                        {labels.cancel}
                    </CancelButtonSlot>
                    {secondaryLabel != null && (
                        <SecondaryButtonSlot {...secondaryButtonProps} onClick={onSecondary}>
                            {secondaryLabel}
                        </SecondaryButtonSlot>
                    )}
                    <ConfirmButtonSlot {...confirmButtonProps} onClick={onConfirm}>
                        {confirmLabel}
                    </ConfirmButtonSlot>
                </>
            }
        >
            {children}
        </DialogSlot>
    );
});
