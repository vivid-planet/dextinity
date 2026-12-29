import { clsx } from "clsx";
import {
    type ElementType,
    type ForwardedRef,
    forwardRef,
    type HTMLAttributes,
    type MouseEvent,
    type ReactNode,
    type RefAttributes,
    useCallback,
    useId,
    useState,
} from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { defaultInfoButtonLabel, InfoButton, type InfoButtonSlotElement } from "../fieldLabel/InfoButton";
import { Icon } from "../icon/Icon";
import { Spinner } from "../spinner/Spinner";
import styles from "./Field.module.scss";
import { type ControlReport, FieldContext, type FieldContextValue } from "./fieldContext";

export type FieldState = "default" | "success" | "warning" | "error";
export type FieldSize = "small" | "default" | "large";
export type FieldLayout = "inline" | "stacked" | "group";

type FieldLabelElement = ElementType<{ htmlFor?: string }>;

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type FieldOwnerState = {
    state: FieldState;
    size: FieldSize;
    required: boolean;
    disabled: boolean;
    readOnly: boolean;
    loading: boolean;
    layout: FieldLayout;
};

/**
 * Props a control inside a `Field` spreads to connect to its label, message, and state.
 */
export interface FieldControlProps {
    id: string;
    /** The id of the field's label, or `undefined` for a field without a label. */
    "aria-labelledby": string | undefined;
    "aria-describedby": string | undefined;
    "aria-invalid": true | undefined;
    "aria-required": true | undefined;
    "aria-busy": true | undefined;
    disabled: boolean;
    readOnly: boolean;
    required: boolean;
}

/**
 * Texts of the field, for translation.
 */
export interface FieldLabels {
    /** Accessible name of the info button that shows the `info`. */
    infoButton: string;
    /**
     * Read as the description of a required control whose role can't be marked as required, e.g. a `CheckboxGroup` or the button of a
     * `Picker`. Other controls are marked with `aria-required`.
     */
    required: string;
}

interface FieldSlots<
    Label extends FieldLabelElement,
    InfoButtonElement extends InfoButtonSlotElement,
    Box extends ElementType,
    Prefix extends ElementType,
    Suffix extends ElementType,
    Message extends ElementType,
> {
    /**
     * Element for the `label` slot.
     *
     * @defaultValue `label`, or `span` with `layout="group"`
     */
    label?: Label;
    /**
     * Element for the `infoButton` slot.
     *
     * @defaultValue `button`
     */
    infoButton?: InfoButtonElement;
    /**
     * Element for the `infoIcon` slot, the icon of the button that shows the `info`.
     *
     * @defaultValue `Icon` named `info`
     */
    infoIcon?: ElementType;
    /**
     * Element for the `box` slot.
     *
     * @defaultValue `div`
     */
    box?: Box;
    /**
     * Element for the `prefix` slot.
     *
     * @defaultValue `span`
     */
    prefix?: Prefix;
    /**
     * Element for the `suffix` slot.
     *
     * @defaultValue `span`
     */
    suffix?: Suffix;
    /**
     * Element for the `message` slot.
     *
     * @defaultValue `div`
     */
    message?: Message;
}

interface FieldSlotProps<
    Label extends FieldLabelElement,
    InfoButtonElement extends InfoButtonSlotElement,
    Box extends ElementType,
    Prefix extends ElementType,
    Suffix extends ElementType,
    Message extends ElementType,
> {
    /** Props for the `label` slot. */
    label?: SlotPropsValue<FieldOwnerState, Label>;
    /** Props for the `infoButton` slot, the info button after the label that shows the `info`. */
    infoButton?: SlotPropsValue<FieldOwnerState, InfoButtonElement>;
    /** Props for the `infoIcon` slot, e.g. another icon `name`. */
    infoIcon?: SlotPropsValue<FieldOwnerState, typeof Icon>;
    /** Props for the `box` slot, the bordered area around the control. */
    box?: SlotPropsValue<FieldOwnerState, Box>;
    /** Props for the `prefix` slot. */
    prefix?: SlotPropsValue<FieldOwnerState, Prefix>;
    /** Props for the `suffix` slot. */
    suffix?: SlotPropsValue<FieldOwnerState, Suffix>;
    /** Props for the `message` slot. */
    message?: SlotPropsValue<FieldOwnerState, Message>;
}

/**
 * Props shared by every field: label, info, description, validation, state, and size.
 */
export interface FieldBaseProps {
    /**
     * Visible label above the field. Never replace it with a placeholder. Leave it out only when the control names itself, e.g. a
     * `Checkbox` with its text, and the field adds just its message.
     */
    label?: ReactNode;
    /**
     * Adds a star after the label and marks the control as required.
     *
     * @defaultValue `false`
     */
    required?: boolean;
    /**
     * Extra explanation behind an info button after the label, shown in a tooltip on hover, keyboard focus, and tap, and read as the
     * control's description. Use it for background most users don't need; what everyone needs belongs in `description`.
     */
    info?: ReactNode;
    /**
     * What everyone needs to fill in the field, e.g. the expected format, shown below the field. A shown validation message takes its
     * place. Without one, it stays and takes the color of the `state`. The `description` of a `Switch` in the field always stays.
     */
    description?: ReactNode;
    /**
     * The result of validating the value, shown in place of the `description` while the `state` is `success`, `warning`, or `error`,
     * and not shown in the `default` state. An error that the control finds itself, e.g. typed text that is no date, shows in its place.
     * Say what is missing and how to fix it.
     */
    validationMessage?: ReactNode;
    /**
     * Validation state, shown by the color of the field's line and of the text below the field: the validation message, or the
     * `description` without one. A control that finds an error itself sets it to `error`.
     *
     * @defaultValue `"default"`
     */
    state?: FieldState;
    /**
     * Prevents interaction with the field.
     *
     * @defaultValue `false`
     */
    disabled?: boolean;
    /**
     * Shows the value without allowing changes. It stays focusable and selectable.
     *
     * @defaultValue `false`
     */
    readOnly?: boolean;
    /**
     * Shows a spinner in place of the suffix, e.g. while a suggestion loads.
     *
     * @defaultValue `false`
     */
    loading?: boolean;
    /**
     * Height and font size, following the density.
     *
     * @defaultValue `"default"`
     */
    size?: FieldSize;
    /** Icon or text before the control, e.g. a domain. */
    prefix?: ReactNode;
    /** Icon or unit after the control. Replaced by a spinner while `loading`. */
    suffix?: ReactNode;
    /** Actions at the label, usually `FieldActions` for translate. */
    actions?: ReactNode;
}

export interface FieldProps<
    Label extends FieldLabelElement = "label",
    InfoButtonElement extends InfoButtonSlotElement = "button",
    Box extends ElementType = "div",
    Prefix extends ElementType = "span",
    Suffix extends ElementType = "span",
    Message extends ElementType = "div",
>
    extends FieldBaseProps, Omit<HTMLAttributes<HTMLDivElement>, "className" | "children" | "prefix"> {
    /**
     * How the field holds its control: `inline` draws a box with prefix, control, and suffix in a row of the field's height; `stacked`
     * lets a multi-line control fill the box from edge to edge, e.g. `RichTextEditor` with its toolbar above the text; `group` draws no
     * box, for a control that groups several inputs or draws its own frame, e.g. `RadioGroup`, `CheckboxGroup`, `Slider`, or `Checkbox`.
     * In a group, the label names the control's group element instead of pointing to one input.
     *
     * @defaultValue `"inline"`
     */
    layout?: FieldLayout;
    /**
     * The id of the control, used to connect it with the label.
     *
     * @defaultValue generated
     */
    controlId?: string;
    /** Shown at the end of the label row, e.g. a character count. */
    counter?: ReactNode;
    /** Texts of the field, for translation. */
    labels?: Partial<FieldLabels>;
    /**
     * The control, e.g. `Input`, `Select`, or `DatePicker`, which takes the field's id, label, message, and state. A function receives
     * the props that connect a custom control to the label, message, and state.
     */
    children: ReactNode | ((control: FieldControlProps) => ReactNode);
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: FieldSlots<Label, InfoButtonElement, Box, Prefix, Suffix, Message>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: FieldSlotProps<Label, InfoButtonElement, Box, Prefix, Suffix, Message>;
}

const interactiveSelector = "input, textarea, select, button, a, [contenteditable='true'], [role='button']";

function hasContent(node: ReactNode) {
    return node != null && node !== "" && node !== false;
}

/**
 * The frame of a form field: label, required star, info, actions, the bordered box with prefix and suffix, description, and validation
 * message. Put any control in it, e.g. `<Field label="Title"><Input /></Field>`: the control takes the field's id, label, message,
 * and state. Wrap a custom control in it to get the same look and accessible connections, e.g. a third-party editor with
 * `layout="stacked"`.
 */
export const Field: <
    Label extends FieldLabelElement = "label",
    InfoButtonElement extends InfoButtonSlotElement = "button",
    Box extends ElementType = "div",
    Prefix extends ElementType = "span",
    Suffix extends ElementType = "span",
    Message extends ElementType = "div",
>(
    props: FieldProps<Label, InfoButtonElement, Box, Prefix, Suffix, Message> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function Field<
    Label extends FieldLabelElement = "label",
    InfoButtonElement extends InfoButtonSlotElement = "button",
    Box extends ElementType = "div",
    Prefix extends ElementType = "span",
    Suffix extends ElementType = "span",
    Message extends ElementType = "div",
>(
    {
        label,
        required = false,
        info,
        description,
        validationMessage,
        state: stateProp = "default",
        disabled = false,
        readOnly = false,
        loading = false,
        size = "default",
        prefix,
        suffix,
        actions,
        counter: counterProp,
        layout = "inline",
        controlId: controlIdProp,
        labels: labelsProp,
        children,
        className,
        slots,
        slotProps,
        ...restProps
    }: FieldProps<Label, InfoButtonElement, Box, Prefix, Suffix, Message>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const generatedId = useId();
    const controlId = controlIdProp ?? `${generatedId}control`;
    const labelId = `${generatedId}label`;
    const infoId = `${generatedId}info`;
    const messageId = `${generatedId}message`;
    const requiredId = `${generatedId}required`;
    const labels: FieldLabels = { infoButton: defaultInfoButtonLabel, required: "Required", ...labelsProp };

    const [actionPending, setActionPending] = useState(false);
    const [actionContent, setActionContent] = useState<ReactNode>(null);
    const [controlReport, setControlReport] = useState<ControlReport>({});

    const controlError = hasContent(controlReport.error) ? controlReport.error : undefined;
    const state = controlError != null ? "error" : stateProp;
    const counter = counterProp ?? controlReport.counter;

    const ownerState: FieldOwnerState = {
        state,
        size,
        required,
        disabled,
        readOnly,
        loading: loading || actionPending || controlReport.pending === true,
        layout,
    };

    const shownValidationMessage = controlError ?? validationMessage;
    const showsValidation = state !== "default" && hasContent(shownValidationMessage);
    const message = showsValidation ? shownValidationMessage : description;
    const hasMessage = hasContent(message);
    const hasLabel = hasContent(label);
    const hasInfo = hasContent(info);

    const control: FieldControlProps = {
        id: controlId,
        "aria-labelledby": hasLabel ? labelId : undefined,
        "aria-describedby": clsx(hasInfo && infoId, hasMessage && messageId) || undefined,
        "aria-invalid": state === "error" ? true : undefined,
        "aria-required": required ? true : undefined,
        "aria-busy": ownerState.loading ? true : undefined,
        disabled,
        readOnly,
        required,
    };

    const contextValue: FieldContextValue = {
        control,
        ownerState,
        setActionPending,
        setActionContent,
        setControlReport,
        requiredDescriptionId: required ? requiredId : undefined,
    };

    const focusControl = useCallback(
        (event: MouseEvent<HTMLDivElement>) => {
            if (disabled || (event.target instanceof Element && event.target.closest(interactiveSelector))) {
                return;
            }
            const element = event.currentTarget.ownerDocument.getElementById(controlId);
            if (element) {
                event.preventDefault();
                element.focus();
            }
        },
        [controlId, disabled],
    );

    const LabelSlot: ElementType = slots?.label ?? (layout === "group" ? "span" : "label");
    const InfoButtonSlot: ElementType = slots?.infoButton ?? "button";
    const BoxSlot: ElementType = slots?.box ?? "div";
    const PrefixSlot: ElementType = slots?.prefix ?? "span";
    const SuffixSlot: ElementType = slots?.suffix ?? "span";
    const MessageSlot: ElementType = slots?.message ?? "div";

    const labelProps = resolveSlotProps<FieldOwnerState, Label, "label">({
        ownProps: { className: styles.label, id: labelId, htmlFor: controlId },
        slotProps: slotProps?.label,
        ownerState,
    });
    const infoIconProps = resolveSlotProps<FieldOwnerState, typeof Icon, typeof Icon>({
        ownProps: { name: "info" },
        slotProps: slotProps?.infoIcon,
        ownerState,
    });
    const boxProps = resolveSlotProps<FieldOwnerState, Box, "div">({
        ownProps: { className: styles.box, onMouseDown: focusControl },
        slotProps: slotProps?.box,
        ownerState,
    });
    const prefixProps = resolveSlotProps<FieldOwnerState, Prefix, "span">({
        ownProps: { className: styles.prefix },
        slotProps: slotProps?.prefix,
        ownerState,
    });
    const suffixProps = resolveSlotProps<FieldOwnerState, Suffix, "span">({
        ownProps: { className: styles.suffix },
        slotProps: slotProps?.suffix,
        ownerState,
    });
    const messageProps = resolveSlotProps<FieldOwnerState, Message, "div">({
        ownProps: { className: styles.message, id: messageId },
        slotProps: slotProps?.message,
        ownerState,
    });

    const labelContent = (
        <>
            {label}
            {required && <span className={styles.required} aria-hidden />}
        </>
    );
    const controlContent = typeof children === "function" ? children(control) : children;
    const hasLabelRow = hasLabel || hasInfo || counter != null || actions != null;

    return (
        <FieldContext.Provider value={contextValue}>
            <div
                {...restProps}
                ref={ref}
                className={clsx(styles.root, className)}
                data-state={ownerState.state}
                data-size={ownerState.size}
                data-required={ownerState.required ? "" : undefined}
                data-disabled={ownerState.disabled ? "" : undefined}
                data-readonly={ownerState.readOnly ? "" : undefined}
                data-loading={ownerState.loading ? "" : undefined}
                data-layout={ownerState.layout}
            >
                {hasLabelRow && (
                    <div className={styles.labelRow}>
                        {hasLabel &&
                            (layout === "group" ? (
                                <LabelSlot {...labelProps} htmlFor={undefined} form={undefined}>
                                    {labelContent}
                                </LabelSlot>
                            ) : (
                                <LabelSlot {...labelProps}>{labelContent}</LabelSlot>
                            ))}
                        {hasInfo && (
                            <InfoButton
                                info={info}
                                infoId={infoId}
                                ButtonSlot={InfoButtonSlot}
                                buttonOwnProps={{ className: styles.infoButton, "aria-label": labels.infoButton }}
                                buttonSlotProps={slotProps?.infoButton}
                                ownerState={ownerState}
                                IconSlot={slots?.infoIcon ?? Icon}
                                iconProps={infoIconProps}
                            />
                        )}
                        {counter != null && <span className={styles.counter}>{counter}</span>}
                        {actions != null && <span className={styles.actions}>{actions}</span>}
                    </div>
                )}
                {required && (
                    <span id={requiredId} hidden>
                        {labels.required}
                    </span>
                )}
                {layout === "group" ? (
                    controlContent
                ) : (
                    <BoxSlot {...boxProps}>
                        {prefix != null && <PrefixSlot {...prefixProps}>{prefix}</PrefixSlot>}
                        {controlContent}
                        {ownerState.loading ? (
                            <SuffixSlot {...suffixProps}>
                                <Spinner className={styles.spinner} />
                            </SuffixSlot>
                        ) : (
                            suffix != null && <SuffixSlot {...suffixProps}>{suffix}</SuffixSlot>
                        )}
                    </BoxSlot>
                )}
                {actionContent}
                {hasMessage && <MessageSlot {...messageProps}>{message}</MessageSlot>}
                <div className={styles.visuallyHidden} aria-live="polite">
                    {controlError}
                </div>
            </div>
        </FieldContext.Provider>
    );
});
