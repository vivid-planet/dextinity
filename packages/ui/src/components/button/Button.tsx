import { Button as BaseButton } from "@base-ui/react/button";
import { useRender } from "@base-ui/react/use-render";
import { clsx } from "clsx";
import {
    type ButtonHTMLAttributes,
    type ElementType,
    type ForwardedRef,
    forwardRef,
    type HTMLAttributes,
    type ReactNode,
    type Ref,
    type RefAttributes,
    type SyntheticEvent,
} from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { Icon } from "../icon/Icon";
import { Spinner } from "../spinner/Spinner";
import styles from "./Button.module.scss";

type ButtonVariant = "contained" | "outlined" | "text";
type ButtonColor = "primary" | "secondary" | "error" | "success";
type ButtonSize = "default" | "small";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type ButtonOwnerState = {
    variant: ButtonVariant;
    color: ButtonColor;
    size: ButtonSize;
    disabled: boolean;
    loading: boolean;
    external: boolean;
};

interface ButtonSlots<StartIcon extends ElementType, EndIcon extends ElementType, LoadingSpinner extends ElementType> {
    /**
     * Element for the `startIcon` slot.
     *
     * @defaultValue `span`
     */
    startIcon?: StartIcon;
    /**
     * Element for the `endIcon` slot.
     *
     * @defaultValue `span`
     */
    endIcon?: EndIcon;
    /**
     * Element for the `loadingSpinner` slot.
     *
     * @defaultValue `Spinner`
     */
    loadingSpinner?: LoadingSpinner;
}

interface ButtonSlotProps<StartIcon extends ElementType, EndIcon extends ElementType, LoadingSpinner extends ElementType> {
    /** Props for the `startIcon` slot. */
    startIcon?: SlotPropsValue<ButtonOwnerState, StartIcon>;
    /** Props for the `endIcon` slot. */
    endIcon?: SlotPropsValue<ButtonOwnerState, EndIcon>;
    /** Props for the `loadingSpinner` slot. */
    loadingSpinner?: SlotPropsValue<ButtonOwnerState, LoadingSpinner>;
    /** Props for the `externalHint` slot, the visually hidden text announced for external links. */
    externalHint?: SlotPropsValue<ButtonOwnerState, "span">;
}

export interface ButtonLabels {
    /** Announced after the text of an external link. */
    opensInNewTab: string;
}

const defaultLabels: ButtonLabels = {
    opensInNewTab: "(opens in a new tab)",
};

export interface ButtonProps<
    StartIcon extends ElementType = "span",
    EndIcon extends ElementType = "span",
    LoadingSpinner extends ElementType = typeof Spinner,
> extends Omit<BaseButton.Props, "className" | "children" | "ref" | "render"> {
    /**
     * Visual emphasis: `contained` for the main action, `outlined` and `text` for less important ones.
     *
     * @defaultValue `"contained"`
     */
    variant?: ButtonVariant;
    /**
     * Use `error` for destructive actions and `success` for confirming ones.
     *
     * @defaultValue `"primary"`
     */
    color?: ButtonColor;
    /**
     * `small` in toolbars, table rows, and dense panels.
     *
     * @defaultValue `"default"`
     */
    size?: ButtonSize;
    /**
     * Prevents interaction with the button. A disabled link loses its destination and leaves the tab order.
     *
     * @defaultValue `false`
     */
    disabled?: boolean;
    /**
     * The button's behavior in a form: `submit` submits it, `reset` resets it. Ignored with `href`, which renders a link.
     *
     * @defaultValue `"button"`
     */
    type?: ButtonHTMLAttributes<HTMLButtonElement>["type"];
    /** Called when the button is clicked. */
    onClick?: BaseButton.Props["onClick"];
    /**
     * Shows a spinner in place of the start icon and ignores clicks. Without a start icon, the spinner covers the label, so the
     * button keeps its width.
     *
     * @defaultValue `false`
     */
    loading?: boolean;
    /** The label: a verb for the action, e.g. "Save". */
    children?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: ButtonSlots<StartIcon, EndIcon, LoadingSpinner>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: ButtonSlotProps<StartIcon, EndIcon, LoadingSpinner>;
    /** The icon to render before the button's text. */
    startIcon?: ReactNode;
    /** The icon to render after the button's text. */
    endIcon?: ReactNode;
    /** Renders the button as a link to this URL, keeping the button's look. */
    href?: string;
    /**
     * Opens the link in a new tab and shows the external-link icon, unless an `endIcon` is given. Ignored without `href`.
     *
     * @defaultValue `false`
     */
    external?: boolean;
    /** Built-in text for assistive technology. */
    labels?: Partial<ButtonLabels>;
    /**
     * Render a custom root element instead of the button, or with `href` instead of the link, e.g. the router's link component.
     * Without `href`, set `nativeButton` to `false` when the element isn't a `<button>`.
     *
     * @example
     * ```tsx
     * <Button href="/pages" render={<RouterLink to="/pages" />}>Page tree</Button>
     * ```
     */
    render?: useRender.RenderProp<ButtonOwnerState>;
}

function preventDefault(event: SyntheticEvent) {
    event.preventDefault();
}

interface ButtonLinkProps extends Omit<HTMLAttributes<HTMLElement>, "style"> {
    href?: string;
    style?: BaseButton.Props["style"];
    render?: useRender.RenderProp<ButtonOwnerState>;
    ownerState: ButtonOwnerState;
    elementRef: Ref<HTMLButtonElement>;
}

function ButtonLink({ href, render, ownerState, elementRef, onClick, style, ...restProps }: ButtonLinkProps) {
    return useRender({
        ref: elementRef,
        render,
        defaultTagName: "a",
        props: {
            ...(ownerState.external ? { target: "_blank", rel: "noopener noreferrer" } : {}),
            ...restProps,
            style: typeof style === "function" ? style({ disabled: ownerState.disabled }) : style,
            // Without `href`, an anchor is no link, so the disabled link keeps its role explicitly
            ...(ownerState.disabled ? { role: "link", "aria-disabled": true } : { href }),
            "data-disabled": ownerState.disabled ? "" : undefined,
            "data-external": ownerState.external ? "" : undefined,
            onClick: ownerState.disabled || ownerState.loading ? preventDefault : onClick,
        },
    });
}

/**
 * A button for triggering actions, or for navigating with the weight of a button.
 */
export const Button: <
    StartIcon extends ElementType = "span",
    EndIcon extends ElementType = "span",
    LoadingSpinner extends ElementType = typeof Spinner,
>(
    props: ButtonProps<StartIcon, EndIcon, LoadingSpinner> & RefAttributes<HTMLButtonElement>,
) => ReactNode = forwardRef(function Button<
    StartIcon extends ElementType = "span",
    EndIcon extends ElementType = "span",
    LoadingSpinner extends ElementType = typeof Spinner,
>(
    {
        disabled,
        loading,
        type = "button",
        variant = "contained",
        color = "primary",
        size = "default",
        className,
        slots,
        slotProps,
        startIcon,
        endIcon,
        href,
        external,
        labels: labelsProp,
        render,
        nativeButton,
        focusableWhenDisabled,
        children,
        onClick,
        ...restProps
    }: ButtonProps<StartIcon, EndIcon, LoadingSpinner>,
    ref: ForwardedRef<HTMLButtonElement>,
) {
    const isLink = href != null;
    const ownerState: ButtonOwnerState = {
        variant,
        color,
        size,
        disabled: disabled === true,
        loading: loading === true,
        external: isLink && external === true,
    };
    const labels = { ...defaultLabels, ...labelsProp };
    const resolvedEndIcon = endIcon ?? (ownerState.external ? <Icon name="window" /> : undefined);

    const StartIconSlot: ElementType = slots?.startIcon ?? "span";
    const EndIconSlot: ElementType = slots?.endIcon ?? "span";
    const LoadingSpinnerSlot: ElementType = slots?.loadingSpinner ?? Spinner;

    const startIconProps = resolveSlotProps<ButtonOwnerState, StartIcon, "span">({
        ownProps: { className: styles.startIcon },
        slotProps: slotProps?.startIcon,
        ownerState,
    });
    const endIconProps = resolveSlotProps<ButtonOwnerState, EndIcon, "span">({
        ownProps: { className: styles.endIcon },
        slotProps: slotProps?.endIcon,
        ownerState,
    });
    const loadingSpinnerProps = resolveSlotProps<ButtonOwnerState, LoadingSpinner, typeof Spinner>({
        ownProps: { className: clsx(styles.loadingSpinner, startIcon == null && styles.loadingSpinnerOverlay) },
        slotProps: slotProps?.loadingSpinner,
        ownerState,
    });
    const externalHintProps = resolveSlotProps<ButtonOwnerState, "span", "span">({
        ownProps: { className: styles.externalHint },
        slotProps: slotProps?.externalHint,
        ownerState,
    });

    const sharedProps = {
        "data-variant": ownerState.variant,
        "data-color": ownerState.color,
        "data-size": ownerState.size,
        "data-loading": ownerState.loading ? "" : undefined,
        "aria-busy": ownerState.loading || undefined,
        className: clsx(styles.root, className),
        children: (
            <>
                {ownerState.loading ? (
                    <LoadingSpinnerSlot {...loadingSpinnerProps} />
                ) : (
                    startIcon != null && <StartIconSlot {...startIconProps}>{startIcon}</StartIconSlot>
                )}
                {children}
                {ownerState.external && <span {...externalHintProps}>{labels.opensInNewTab}</span>}
                {resolvedEndIcon != null && <EndIconSlot {...endIconProps}>{resolvedEndIcon}</EndIconSlot>}
            </>
        ),
    };

    if (isLink) {
        return <ButtonLink {...restProps} {...sharedProps} href={href} render={render} ownerState={ownerState} elementRef={ref} onClick={onClick} />;
    }

    return (
        <BaseButton
            {...restProps}
            {...sharedProps}
            ref={ref}
            type={nativeButton === false ? undefined : type}
            nativeButton={nativeButton}
            focusableWhenDisabled={focusableWhenDisabled}
            render={typeof render === "function" ? (props) => render(props, ownerState) : render}
            disabled={ownerState.disabled}
            onClick={ownerState.loading ? preventDefault : onClick}
        />
    );
});
