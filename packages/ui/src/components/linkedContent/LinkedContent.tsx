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
import styles from "./LinkedContent.module.scss";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type LinkedContentOwnerState = {
    hasDescription: boolean;
};

export interface LinkedContentSlots<
    IconElement extends ElementType = "span",
    TextElement extends ElementType = "span",
    Title extends ElementType = "span",
    Description extends ElementType = "span",
    Arrow extends ElementType = "span",
> {
    /**
     * Element for the `icon` slot.
     *
     * @defaultValue `span`
     */
    icon?: IconElement;
    /**
     * Element for the `text` slot.
     *
     * @defaultValue `span`
     */
    text?: TextElement;
    /**
     * Element for the `title` slot.
     *
     * @defaultValue `span`
     */
    title?: Title;
    /**
     * Element for the `description` slot.
     *
     * @defaultValue `span`
     */
    description?: Description;
    /**
     * Element for the `arrow` slot.
     *
     * @defaultValue `span`
     */
    arrow?: Arrow;
}

export interface LinkedContentSlotProps<
    IconElement extends ElementType = "span",
    TextElement extends ElementType = "span",
    Title extends ElementType = "span",
    Description extends ElementType = "span",
    Arrow extends ElementType = "span",
> {
    /** Props for the `icon` slot, the tinted square at the start. */
    icon?: SlotPropsValue<LinkedContentOwnerState, IconElement>;
    /** Props for the `text` slot that holds the title and the description. */
    text?: SlotPropsValue<LinkedContentOwnerState, TextElement>;
    /** Props for the `title` slot. */
    title?: SlotPropsValue<LinkedContentOwnerState, Title>;
    /** Props for the `description` slot. */
    description?: SlotPropsValue<LinkedContentOwnerState, Description>;
    /** Props for the `arrow` slot at the end. */
    arrow?: SlotPropsValue<LinkedContentOwnerState, Arrow>;
}

export interface LinkedContentProps<
    IconElement extends ElementType = "span",
    TextElement extends ElementType = "span",
    Title extends ElementType = "span",
    Description extends ElementType = "span",
    Arrow extends ElementType = "span",
> extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "className" | "children" | "title"> {
    /** The type of content, e.g. "Job postings". */
    title: string;
    /** What is shown on the page, e.g. "12 entries are shown here". */
    description?: string;
    /**
     * The icon of the content type.
     *
     * @defaultValue `<Icon name="blocks" />`
     */
    icon?: ReactNode;
    /** Opens the list of the content. */
    href: string;
    /** Called when the link is clicked, e.g. to navigate with a client-side router. */
    onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: LinkedContentSlots<IconElement, TextElement, Title, Description, Arrow>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: LinkedContentSlotProps<IconElement, TextElement, Title, Description, Arrow>;
    /**
     * Render a custom root element, e.g. the router's link component, instead of an anchor.
     *
     * @example
     * ```tsx
     * <LinkedContent title="Job postings" href="/jobs" render={<RouterLink to="/jobs" />} />
     * ```
     */
    render?: useRender.RenderProp<LinkedContentOwnerState>;
}

/**
 * Points to structured content that is shown on a page, e.g. the job postings a block lists, and opens it.
 */
export const LinkedContent: <
    IconElement extends ElementType = "span",
    TextElement extends ElementType = "span",
    Title extends ElementType = "span",
    Description extends ElementType = "span",
    Arrow extends ElementType = "span",
>(
    props: LinkedContentProps<IconElement, TextElement, Title, Description, Arrow> & RefAttributes<HTMLAnchorElement>,
) => ReactNode = forwardRef(function LinkedContent<
    IconElement extends ElementType = "span",
    TextElement extends ElementType = "span",
    Title extends ElementType = "span",
    Description extends ElementType = "span",
    Arrow extends ElementType = "span",
>(
    {
        title,
        description,
        icon = <Icon name="blocks" />,
        className,
        slots,
        slotProps,
        render,
        ...restProps
    }: LinkedContentProps<IconElement, TextElement, Title, Description, Arrow>,
    ref: ForwardedRef<HTMLAnchorElement>,
) {
    const ownerState: LinkedContentOwnerState = { hasDescription: description != null };

    const IconSlot: ElementType = slots?.icon ?? "span";
    const TextSlot: ElementType = slots?.text ?? "span";
    const TitleSlot: ElementType = slots?.title ?? "span";
    const DescriptionSlot: ElementType = slots?.description ?? "span";
    const ArrowSlot: ElementType = slots?.arrow ?? "span";

    const iconProps = resolveSlotProps<LinkedContentOwnerState, IconElement, "span">({
        ownProps: { className: styles.icon, "aria-hidden": true },
        slotProps: slotProps?.icon,
        ownerState,
    });
    const textProps = resolveSlotProps<LinkedContentOwnerState, TextElement, "span">({
        ownProps: { className: styles.text },
        slotProps: slotProps?.text,
        ownerState,
    });
    const titleProps = resolveSlotProps<LinkedContentOwnerState, Title, "span">({
        ownProps: { className: styles.title },
        slotProps: slotProps?.title,
        ownerState,
    });
    const descriptionProps = resolveSlotProps<LinkedContentOwnerState, Description, "span">({
        ownProps: { className: styles.description },
        slotProps: slotProps?.description,
        ownerState,
    });
    const arrowProps = resolveSlotProps<LinkedContentOwnerState, Arrow, "span">({
        ownProps: { className: styles.arrow, "aria-hidden": true },
        slotProps: slotProps?.arrow,
        ownerState,
    });

    return useRender({
        ref,
        render,
        state: ownerState,
        stateAttributesMapping: { hasDescription: (value) => (value ? { "data-has-description": "" } : null) },
        defaultTagName: "a",
        props: {
            ...restProps,
            className: clsx(styles.root, className),
            children: (
                <>
                    <IconSlot {...iconProps}>{icon}</IconSlot>
                    <TextSlot {...textProps}>
                        <TitleSlot {...titleProps}>{title}</TitleSlot>
                        {description != null && <DescriptionSlot {...descriptionProps}>{description}</DescriptionSlot>}
                    </TextSlot>
                    <ArrowSlot {...arrowProps}>
                        <Icon name="arrow-right" />
                    </ArrowSlot>
                </>
            ),
        },
    });
});
