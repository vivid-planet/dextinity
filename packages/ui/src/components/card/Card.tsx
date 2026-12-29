import { clsx } from "clsx";
import { type ElementType, type ForwardedRef, forwardRef, type HTMLAttributes, type ReactNode, type RefAttributes, useId } from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import styles from "./Card.module.scss";

type CardTitleElement = "h1" | "h2" | "h3" | "h4" | "h5" | "h6";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type CardOwnerState = Record<string, never>;

export interface CardSlots<
    Header extends ElementType = "header",
    Meta extends ElementType = "span",
    Actions extends ElementType = "div",
    Body extends ElementType = "div",
> {
    /**
     * Element for the `header` slot.
     *
     * @defaultValue `header`
     */
    header?: Header;
    /**
     * Element for the `title` slot: a heading of the level that fits the page's outline.
     *
     * @defaultValue `h2`
     */
    title?: CardTitleElement;
    /**
     * Element for the `meta` slot.
     *
     * @defaultValue `span`
     */
    meta?: Meta;
    /**
     * Element for the `actions` slot.
     *
     * @defaultValue `div`
     */
    actions?: Actions;
    /**
     * Element for the `body` slot.
     *
     * @defaultValue `div`
     */
    body?: Body;
}

export interface CardSlotProps<
    Header extends ElementType = "header",
    Meta extends ElementType = "span",
    Actions extends ElementType = "div",
    Body extends ElementType = "div",
> {
    /** Props for the `header` slot. */
    header?: SlotPropsValue<CardOwnerState, Header>;
    /** Props for the `title` slot. */
    title?: SlotPropsValue<CardOwnerState, "h2">;
    /** Props for the `meta` slot. */
    meta?: SlotPropsValue<CardOwnerState, Meta>;
    /** Props for the `actions` slot. */
    actions?: SlotPropsValue<CardOwnerState, Actions>;
    /** Props for the `body` slot. */
    body?: SlotPropsValue<CardOwnerState, Body>;
}

export interface CardProps<
    Header extends ElementType = "header",
    Meta extends ElementType = "span",
    Actions extends ElementType = "div",
    Body extends ElementType = "div",
> extends Omit<HTMLAttributes<HTMLElement>, "className" | "children" | "title"> {
    /** The heading of the card, which also names it for assistive technology. */
    title: string;
    /** An addition after the title, e.g. the number of entries: "12 pages". */
    meta?: ReactNode;
    /**
     * The actions at the end of the header, in this order: a filter such as the period, the card's own action, then a menu with
     * the remaining actions, e.g. an outlined `IconButton` with three dots. A link to the full view can take the place of the
     * menu.
     */
    actions?: ReactNode;
    /** The content, e.g. rows that bring their own padding. */
    children?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: CardSlots<Header, Meta, Actions, Body>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: CardSlotProps<Header, Meta, Actions, Body>;
}

/**
 * A card on an overview: a header with the title and the card's actions, set apart from the content by a line, then a short
 * excerpt of the content.
 */
export const Card: <
    Header extends ElementType = "header",
    Meta extends ElementType = "span",
    Actions extends ElementType = "div",
    Body extends ElementType = "div",
>(
    props: CardProps<Header, Meta, Actions, Body> & RefAttributes<HTMLElement>,
) => ReactNode = forwardRef(function Card<
    Header extends ElementType = "header",
    Meta extends ElementType = "span",
    Actions extends ElementType = "div",
    Body extends ElementType = "div",
>(
    { title, children, meta, actions, className, slots, slotProps, ...restProps }: CardProps<Header, Meta, Actions, Body>,
    ref: ForwardedRef<HTMLElement>,
) {
    const ownerState: CardOwnerState = {};
    const titleId = useId();
    const HeaderSlot: ElementType = slots?.header ?? "header";
    const TitleSlot = slots?.title ?? "h2";
    const MetaSlot: ElementType = slots?.meta ?? "span";
    const ActionsSlot: ElementType = slots?.actions ?? "div";
    const BodySlot: ElementType = slots?.body ?? "div";

    const headerProps = resolveSlotProps<CardOwnerState, Header, "header">({
        ownProps: { className: styles.header },
        slotProps: slotProps?.header,
        ownerState,
    });
    const titleProps = resolveSlotProps<CardOwnerState, "h2", "h2">({
        ownProps: { id: titleId, className: styles.title },
        slotProps: slotProps?.title,
        ownerState,
    });
    const metaProps = resolveSlotProps<CardOwnerState, Meta, "span">({
        ownProps: { className: styles.meta },
        slotProps: slotProps?.meta,
        ownerState,
    });
    const actionsProps = resolveSlotProps<CardOwnerState, Actions, "div">({
        ownProps: { className: styles.actions },
        slotProps: slotProps?.actions,
        ownerState,
    });
    const bodyProps = resolveSlotProps<CardOwnerState, Body, "div">({
        ownProps: { className: styles.body },
        slotProps: slotProps?.body,
        ownerState,
    });

    return (
        <section aria-labelledby={titleProps.id} {...restProps} ref={ref} className={clsx(styles.root, className)}>
            <HeaderSlot {...headerProps}>
                <TitleSlot {...titleProps}>{title}</TitleSlot>
                {meta != null && <MetaSlot {...metaProps}>{meta}</MetaSlot>}
                {actions != null && <ActionsSlot {...actionsProps}>{actions}</ActionsSlot>}
            </HeaderSlot>
            <BodySlot {...bodyProps}>{children}</BodySlot>
        </section>
    );
});
