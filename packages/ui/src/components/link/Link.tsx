import { useRender } from "@base-ui/react/use-render";
import { clsx } from "clsx";
import {
    type AnchorHTMLAttributes,
    type ElementType,
    type ForwardedRef,
    forwardRef,
    type MouseEvent,
    type ReactNode,
    type RefAttributes,
} from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { Icon } from "../icon/Icon";
import styles from "./Link.module.scss";

type LinkColor = "secondary" | "accent";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type LinkOwnerState = {
    color: LinkColor;
    external: boolean;
};

export interface LinkSlots<StartIcon extends ElementType = "span", EndIcon extends ElementType = "span", ExternalHint extends ElementType = "span"> {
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
     * Element for the `externalHint` slot.
     *
     * @defaultValue `span`
     */
    externalHint?: ExternalHint;
}

export interface LinkSlotProps<
    StartIcon extends ElementType = "span",
    EndIcon extends ElementType = "span",
    ExternalHint extends ElementType = "span",
> {
    /** Props for the `startIcon` slot. */
    startIcon?: SlotPropsValue<LinkOwnerState, StartIcon>;
    /** Props for the `endIcon` slot. */
    endIcon?: SlotPropsValue<LinkOwnerState, EndIcon>;
    /** Props for the `externalHint` slot, the visually hidden text announced for external links. */
    externalHint?: SlotPropsValue<LinkOwnerState, ExternalHint>;
}

export interface LinkLabels {
    /** Announced after the text of an external link. */
    opensInNewTab: string;
}

const defaultLabels: LinkLabels = {
    opensInNewTab: "(opens in a new tab)",
};

export interface LinkProps<
    StartIcon extends ElementType = "span",
    EndIcon extends ElementType = "span",
    ExternalHint extends ElementType = "span",
> extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "className" | "children" | "color"> {
    /** The destination. */
    href?: string;
    /** Called when the link is clicked, e.g. to navigate with a client-side router. */
    onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
    /**
     * `secondary` for quiet links next to headings and in cards, `accent` for links within text and breadcrumbs.
     *
     * @defaultValue `"secondary"`
     */
    color?: LinkColor;
    /**
     * Opens the destination in a new tab and shows the external-link icon, unless an `endIcon` is given.
     *
     * @defaultValue `false`
     */
    external?: boolean;
    /** An icon before the text, e.g. `<Icon name="arrow-left" />` for a back link. It nudges to the start on hover. */
    startIcon?: ReactNode;
    /** An icon after the text, e.g. `<Icon name="arrow-right" />`. It nudges to the end on hover. */
    endIcon?: ReactNode;
    /** Built-in text for assistive technology. */
    labels?: Partial<LinkLabels>;
    /** The link text. Say where the link goes, never "Click here". */
    children: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: LinkSlots<StartIcon, EndIcon, ExternalHint>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: LinkSlotProps<StartIcon, EndIcon, ExternalHint>;
    /**
     * Render a custom root element, e.g. the router's link component, instead of an anchor.
     *
     * @example
     * ```tsx
     * <Link render={<RouterLink to="/pages" />}>Page tree</Link>
     * ```
     */
    render?: useRender.RenderProp<LinkOwnerState>;
}

/**
 * A text link that says where it goes. Its icon nudges in the direction of travel on hover.
 */
export const Link: <StartIcon extends ElementType = "span", EndIcon extends ElementType = "span", ExternalHint extends ElementType = "span">(
    props: LinkProps<StartIcon, EndIcon, ExternalHint> & RefAttributes<HTMLAnchorElement>,
) => ReactNode = forwardRef(function Link<
    StartIcon extends ElementType = "span",
    EndIcon extends ElementType = "span",
    ExternalHint extends ElementType = "span",
>(
    {
        children,
        color = "secondary",
        external = false,
        startIcon,
        endIcon,
        labels: labelsProp,
        className,
        slots,
        slotProps,
        render,
        ...restProps
    }: LinkProps<StartIcon, EndIcon, ExternalHint>,
    ref: ForwardedRef<HTMLAnchorElement>,
) {
    const ownerState: LinkOwnerState = { color, external };
    const labels = { ...defaultLabels, ...labelsProp };
    const resolvedEndIcon = endIcon ?? (external ? <Icon name="window" /> : undefined);

    const StartIconSlot: ElementType = slots?.startIcon ?? "span";
    const EndIconSlot: ElementType = slots?.endIcon ?? "span";
    const ExternalHintSlot: ElementType = slots?.externalHint ?? "span";

    const startIconProps = resolveSlotProps<LinkOwnerState, StartIcon, "span">({
        ownProps: { className: styles.startIcon, "aria-hidden": true },
        slotProps: slotProps?.startIcon,
        ownerState,
    });
    const endIconProps = resolveSlotProps<LinkOwnerState, EndIcon, "span">({
        ownProps: { className: styles.endIcon, "aria-hidden": true },
        slotProps: slotProps?.endIcon,
        ownerState,
    });
    const externalHintProps = resolveSlotProps<LinkOwnerState, ExternalHint, "span">({
        ownProps: { className: styles.externalHint },
        slotProps: slotProps?.externalHint,
        ownerState,
    });

    return useRender({
        ref,
        render,
        state: ownerState,
        defaultTagName: "a",
        props: {
            ...(external ? { target: "_blank", rel: "noopener noreferrer" } : {}),
            ...restProps,
            className: clsx(styles.root, className),
            children: (
                <>
                    {startIcon != null && <StartIconSlot {...startIconProps}>{startIcon}</StartIconSlot>}
                    {children}
                    {external && <ExternalHintSlot {...externalHintProps}>{labels.opensInNewTab}</ExternalHintSlot>}
                    {resolvedEndIcon != null && <EndIconSlot {...endIconProps}>{resolvedEndIcon}</EndIconSlot>}
                </>
            ),
        },
    });
});
