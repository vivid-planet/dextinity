import { clsx } from "clsx";
import { type ElementType, type ForwardedRef, forwardRef, type HTMLAttributes, type ReactNode, type RefAttributes, useId } from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import styles from "./Panel.module.scss";

type PanelVariant = "glass" | "solid";
type PanelPadding = "default" | "none";
type PanelTitleElement = "h1" | "h2" | "h3" | "h4" | "h5" | "h6";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type PanelOwnerState = {
    variant: PanelVariant;
    padding: PanelPadding;
};

export interface PanelSlots<
    Header extends ElementType = "div",
    Heading extends ElementType = "div",
    Description extends ElementType = "div",
    Actions extends ElementType = "div",
    Body extends ElementType = "div",
> {
    /**
     * Element for the `header` slot.
     *
     * @defaultValue `div`
     */
    header?: Header;
    /**
     * Element for the `heading` slot.
     *
     * @defaultValue `div`
     */
    heading?: Heading;
    /**
     * Element for the `title` slot: a heading of the level that fits the page's outline.
     *
     * @defaultValue `h2`
     */
    title?: PanelTitleElement;
    /**
     * Element for the `description` slot.
     *
     * @defaultValue `div`
     */
    description?: Description;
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

export interface PanelSlotProps<
    Header extends ElementType = "div",
    Heading extends ElementType = "div",
    Description extends ElementType = "div",
    Actions extends ElementType = "div",
    Body extends ElementType = "div",
> {
    /** Props for the `header` slot, the row with the heading and the actions. */
    header?: SlotPropsValue<PanelOwnerState, Header>;
    /** Props for the `heading` slot, which holds the title and the description. */
    heading?: SlotPropsValue<PanelOwnerState, Heading>;
    /** Props for the `title` slot. */
    title?: SlotPropsValue<PanelOwnerState, "h2">;
    /** Props for the `description` slot. */
    description?: SlotPropsValue<PanelOwnerState, Description>;
    /** Props for the `actions` slot. */
    actions?: SlotPropsValue<PanelOwnerState, Actions>;
    /** Props for the `body` slot. */
    body?: SlotPropsValue<PanelOwnerState, Body>;
}

export interface PanelProps<
    Header extends ElementType = "div",
    Heading extends ElementType = "div",
    Description extends ElementType = "div",
    Actions extends ElementType = "div",
    Body extends ElementType = "div",
> extends Omit<HTMLAttributes<HTMLElement>, "className" | "children" | "title"> {
    /** The heading of the panel, which also names it for assistive technology. */
    title?: ReactNode;
    /** A line under the title. */
    description?: ReactNode;
    /** Actions at the end of the header, e.g. a text `Link` or an `IconButton`. */
    actions?: ReactNode;
    /**
     * `glass` over the light field, `solid` over media and wherever the background is busy. In high contrast, both are solid.
     *
     * @defaultValue `"glass"`
     */
    variant?: PanelVariant;
    /**
     * `none` lets tables and lists reach the edges of the panel.
     *
     * @defaultValue `"default"`
     */
    padding?: PanelPadding;
    /** The content. */
    children?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: PanelSlots<Header, Heading, Description, Actions, Body>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: PanelSlotProps<Header, Heading, Description, Actions, Body>;
}

/**
 * A surface that groups the content of one task. Panels sit side by side or stacked, never inside each other.
 */
export const Panel: <
    Header extends ElementType = "div",
    Heading extends ElementType = "div",
    Description extends ElementType = "div",
    Actions extends ElementType = "div",
    Body extends ElementType = "div",
>(
    props: PanelProps<Header, Heading, Description, Actions, Body> & RefAttributes<HTMLElement>,
) => ReactNode = forwardRef(function Panel<
    Header extends ElementType = "div",
    Heading extends ElementType = "div",
    Description extends ElementType = "div",
    Actions extends ElementType = "div",
    Body extends ElementType = "div",
>(
    {
        children,
        title,
        description,
        actions,
        variant = "glass",
        padding = "default",
        className,
        slots,
        slotProps,
        ...restProps
    }: PanelProps<Header, Heading, Description, Actions, Body>,
    ref: ForwardedRef<HTMLElement>,
) {
    const ownerState: PanelOwnerState = { variant, padding };
    const titleId = useId();
    const HeaderSlot: ElementType = slots?.header ?? "div";
    const HeadingSlot: ElementType = slots?.heading ?? "div";
    const TitleSlot = slots?.title ?? "h2";
    const DescriptionSlot: ElementType = slots?.description ?? "div";
    const ActionsSlot: ElementType = slots?.actions ?? "div";
    const BodySlot: ElementType = slots?.body ?? "div";
    const hasHeader = title != null || description != null || actions != null;

    const headerProps = resolveSlotProps<PanelOwnerState, Header, "div">({
        ownProps: { className: styles.header },
        slotProps: slotProps?.header,
        ownerState,
    });
    const headingProps = resolveSlotProps<PanelOwnerState, Heading, "div">({
        ownProps: { className: styles.heading },
        slotProps: slotProps?.heading,
        ownerState,
    });
    const titleProps = resolveSlotProps<PanelOwnerState, "h2", "h2">({
        ownProps: { id: titleId, className: styles.title },
        slotProps: slotProps?.title,
        ownerState,
    });
    const descriptionProps = resolveSlotProps<PanelOwnerState, Description, "div">({
        ownProps: { className: styles.description },
        slotProps: slotProps?.description,
        ownerState,
    });
    const actionsProps = resolveSlotProps<PanelOwnerState, Actions, "div">({
        ownProps: { className: styles.actions },
        slotProps: slotProps?.actions,
        ownerState,
    });
    const bodyProps = resolveSlotProps<PanelOwnerState, Body, "div">({
        ownProps: { className: styles.body },
        slotProps: slotProps?.body,
        ownerState,
    });

    return (
        <section
            aria-labelledby={title != null ? titleProps.id : undefined}
            {...restProps}
            ref={ref}
            data-variant={ownerState.variant}
            data-padding={ownerState.padding}
            className={clsx(styles.root, className)}
        >
            {hasHeader && (
                <HeaderSlot {...headerProps}>
                    {(title != null || description != null) && (
                        <HeadingSlot {...headingProps}>
                            {title != null && <TitleSlot {...titleProps}>{title}</TitleSlot>}
                            {description != null && <DescriptionSlot {...descriptionProps}>{description}</DescriptionSlot>}
                        </HeadingSlot>
                    )}
                    {actions != null && <ActionsSlot {...actionsProps}>{actions}</ActionsSlot>}
                </HeaderSlot>
            )}
            <BodySlot {...bodyProps}>{children}</BodySlot>
        </section>
    );
});
