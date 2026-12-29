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
import { Icon } from "../icon/Icon";
import { IconButton, type IconButtonProps } from "../iconButton/IconButton";
import styles from "./CopyField.module.scss";
import { useCopyToClipboard } from "./useCopyToClipboard";

type CopyButtonElement = ElementType<Pick<IconButtonProps, "variant" | "color" | "size" | "aria-label">>;

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type CopyFieldOwnerState = {
    copied: boolean;
};

interface CopyFieldSlots<Value extends ElementType, Button extends CopyButtonElement, Status extends ElementType> {
    /**
     * Element for the `value` slot.
     *
     * @defaultValue `span`
     */
    value?: Value;
    /**
     * Element for the `button` slot.
     *
     * @defaultValue `IconButton`
     */
    button?: Button;
    /**
     * Element for the `status` slot.
     *
     * @defaultValue `span`
     */
    status?: Status;
}

export interface CopyFieldSlotProps<
    Value extends ElementType = "span",
    Button extends CopyButtonElement = JSXElementConstructor<IconButtonProps>,
    Status extends ElementType = "span",
> {
    /** Props for the `value` slot, the text that is copied. */
    value?: SlotPropsValue<CopyFieldOwnerState, Value>;
    /** Props for the copy button, e.g. its `size`. */
    button?: Partial<Omit<ComponentPropsWithRef<Button>, "children" | "aria-label" | "onClick" | "className">> & { className?: string };
    /** Props for the `status` slot, the visually hidden text announced after copying. */
    status?: SlotPropsValue<CopyFieldOwnerState, Status>;
}

export interface CopyFieldLabels {
    /** The accessible name and tooltip of the button, e.g. "Copy path". */
    copy: string;
    /** The tooltip and announcement after copying. */
    copied: string;
}

const defaultLabels: CopyFieldLabels = {
    copy: "Copy",
    copied: "Copied",
};

export interface CopyFieldProps<
    Value extends ElementType = "span",
    Button extends CopyButtonElement = JSXElementConstructor<IconButtonProps>,
    Status extends ElementType = "span",
> extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children" | "onCopy"> {
    /** The text shown and copied, e.g. the URL of a page. */
    value: string;
    /** Called after the value was copied to the clipboard. */
    onCopy?: (value: string) => void;
    /**
     * How long the button shows that the value was copied, in milliseconds.
     *
     * @defaultValue `1600`
     */
    copiedDuration?: number;
    /** The button's texts. Name what is copied in `copy`, e.g. "Copy path". */
    labels?: Partial<CopyFieldLabels>;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: CopyFieldSlots<Value, Button, Status>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: CopyFieldSlotProps<Value, Button, Status>;
}

/**
 * A read-only value in mono with a button that copies it, e.g. the URL of a page. The button confirms the copy in place.
 */
export const CopyField: <
    Value extends ElementType = "span",
    Button extends CopyButtonElement = JSXElementConstructor<IconButtonProps>,
    Status extends ElementType = "span",
>(
    props: CopyFieldProps<Value, Button, Status> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function CopyField<
    Value extends ElementType = "span",
    Button extends CopyButtonElement = JSXElementConstructor<IconButtonProps>,
    Status extends ElementType = "span",
>(
    { value, onCopy, copiedDuration, labels: labelsProp, className, slots, slotProps, ...restProps }: CopyFieldProps<Value, Button, Status>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const { copied, copy } = useCopyToClipboard({ onCopy, copiedDuration });
    const ownerState: CopyFieldOwnerState = { copied };
    const labels = { ...defaultLabels, ...labelsProp };

    const ValueSlot: ElementType = slots?.value ?? "span";
    const ButtonSlot: ElementType = slots?.button ?? IconButton;
    const StatusSlot: ElementType = slots?.status ?? "span";

    const valueProps = resolveSlotProps<CopyFieldOwnerState, Value, "span">({
        ownProps: { className: styles.value, title: value },
        slotProps: slotProps?.value,
        ownerState,
    });
    const statusProps = resolveSlotProps<CopyFieldOwnerState, Status, "span">({
        ownProps: { className: styles.status, role: "status" },
        slotProps: slotProps?.status,
        ownerState,
    });

    return (
        <div {...restProps} ref={ref} data-copied={ownerState.copied ? "" : undefined} className={clsx(styles.root, className)}>
            <ValueSlot {...valueProps}>{value}</ValueSlot>
            <ButtonSlot
                variant="text"
                color="secondary"
                size="small"
                {...slotProps?.button}
                className={clsx(styles.button, slotProps?.button?.className)}
                aria-label={copied ? labels.copied : labels.copy}
                onClick={() => void copy(value)}
            >
                <Icon name={copied ? "check" : "copy"} />
            </ButtonSlot>
            <StatusSlot {...statusProps}>{copied ? labels.copied : null}</StatusSlot>
        </div>
    );
});
