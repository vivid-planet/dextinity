import { clsx } from "clsx";
import { type ElementType, type ForwardedRef, forwardRef, type HTMLAttributes, type ReactNode, type RefAttributes, useId } from "react";

import type { LayoutSpace } from "../../theme/types";
import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import styles from "./Section.module.scss";

type SectionTitleElement = "h1" | "h2" | "h3" | "h4" | "h5" | "h6";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type SectionOwnerState = {
    gap: LayoutSpace;
};

export interface SectionSlots<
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
    title?: SectionTitleElement;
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

export interface SectionSlotProps<
    Header extends ElementType = "div",
    Heading extends ElementType = "div",
    Description extends ElementType = "div",
    Actions extends ElementType = "div",
    Body extends ElementType = "div",
> {
    /** Props for the `header` slot, the row with the heading and the actions. */
    header?: SlotPropsValue<SectionOwnerState, Header>;
    /** Props for the `heading` slot, which holds the title and the description. */
    heading?: SlotPropsValue<SectionOwnerState, Heading>;
    /** Props for the `title` slot. */
    title?: SlotPropsValue<SectionOwnerState, "h2">;
    /** Props for the `description` slot. */
    description?: SlotPropsValue<SectionOwnerState, Description>;
    /** Props for the `actions` slot. */
    actions?: SlotPropsValue<SectionOwnerState, Actions>;
    /** Props for the `body` slot, which holds the content. */
    body?: SlotPropsValue<SectionOwnerState, Body>;
}

export interface SectionProps<
    Header extends ElementType = "div",
    Heading extends ElementType = "div",
    Description extends ElementType = "div",
    Actions extends ElementType = "div",
    Body extends ElementType = "div",
> extends Omit<HTMLAttributes<HTMLElement>, "className" | "children" | "title"> {
    /** The heading of the section, which also names it for assistive technology. */
    title: ReactNode;
    /** A line under the title, e.g. what the section is for. */
    description?: ReactNode;
    /** Actions at the end of the header, e.g. a `Button` that adds an item. */
    actions?: ReactNode;
    /**
     * The space between the items of the content, a step of the layout spacing scale: `fields` for form fields, `block` for
     * cards and panels.
     *
     * @defaultValue `"group"`
     */
    gap?: LayoutSpace;
    /** The content, one item per child, e.g. fields, cards, or a `Grid`. */
    children?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: SectionSlots<Header, Heading, Description, Actions, Body>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: SectionSlotProps<Header, Heading, Description, Actions, Body>;
}

/**
 * A titled part of a page or a form, without a surface of its own: a heading with an optional description and actions, then
 * the content. Sections follow each other in a `Stack` with `gap="section"`. Use a `Panel` or a `Card` for a part with a
 * surface.
 */
export const Section: <
    Header extends ElementType = "div",
    Heading extends ElementType = "div",
    Description extends ElementType = "div",
    Actions extends ElementType = "div",
    Body extends ElementType = "div",
>(
    props: SectionProps<Header, Heading, Description, Actions, Body> & RefAttributes<HTMLElement>,
) => ReactNode = forwardRef(function Section<
    Header extends ElementType = "div",
    Heading extends ElementType = "div",
    Description extends ElementType = "div",
    Actions extends ElementType = "div",
    Body extends ElementType = "div",
>(
    {
        title,
        description,
        actions,
        gap = "group",
        children,
        className,
        slots,
        slotProps,
        ...restProps
    }: SectionProps<Header, Heading, Description, Actions, Body>,
    ref: ForwardedRef<HTMLElement>,
) {
    const ownerState: SectionOwnerState = { gap };
    const titleId = useId();
    const HeaderSlot: ElementType = slots?.header ?? "div";
    const HeadingSlot: ElementType = slots?.heading ?? "div";
    const TitleSlot = slots?.title ?? "h2";
    const DescriptionSlot: ElementType = slots?.description ?? "div";
    const ActionsSlot: ElementType = slots?.actions ?? "div";
    const BodySlot: ElementType = slots?.body ?? "div";

    const headerProps = resolveSlotProps<SectionOwnerState, Header, "div">({
        ownProps: { className: styles.header },
        slotProps: slotProps?.header,
        ownerState,
    });
    const headingProps = resolveSlotProps<SectionOwnerState, Heading, "div">({
        ownProps: { className: styles.heading },
        slotProps: slotProps?.heading,
        ownerState,
    });
    const titleProps = resolveSlotProps<SectionOwnerState, "h2", "h2">({
        ownProps: { id: titleId, className: styles.title },
        slotProps: slotProps?.title,
        ownerState,
    });
    const descriptionProps = resolveSlotProps<SectionOwnerState, Description, "div">({
        ownProps: { className: styles.description },
        slotProps: slotProps?.description,
        ownerState,
    });
    const actionsProps = resolveSlotProps<SectionOwnerState, Actions, "div">({
        ownProps: { className: styles.actions },
        slotProps: slotProps?.actions,
        ownerState,
    });
    const bodyProps = resolveSlotProps<SectionOwnerState, Body, "div">({
        ownProps: { className: styles.body },
        slotProps: slotProps?.body,
        ownerState,
    });

    return (
        <section aria-labelledby={titleProps.id} {...restProps} ref={ref} data-gap={ownerState.gap} className={clsx(styles.root, className)}>
            <HeaderSlot {...headerProps}>
                <HeadingSlot {...headingProps}>
                    <TitleSlot {...titleProps}>{title}</TitleSlot>
                    {description != null && <DescriptionSlot {...descriptionProps}>{description}</DescriptionSlot>}
                </HeadingSlot>
                {actions != null && <ActionsSlot {...actionsProps}>{actions}</ActionsSlot>}
            </HeaderSlot>
            <BodySlot {...bodyProps}>{children}</BodySlot>
        </section>
    );
});
