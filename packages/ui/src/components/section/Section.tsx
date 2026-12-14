import { clsx } from "clsx";
import { forwardRef, type HTMLAttributes, type ReactNode, useId } from "react";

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

export interface SectionSlots {
    /**
     * Element for the `title` slot: a heading of the level that fits the page's outline.
     *
     * @defaultValue `h2`
     */
    title?: SectionTitleElement;
}

export interface SectionSlotProps {
    /** Props for the `header` slot, the row with the heading and the actions. */
    header?: SlotPropsValue<SectionOwnerState, "div">;
    /** Props for the `heading` slot, which holds the title and the description. */
    heading?: SlotPropsValue<SectionOwnerState, "div">;
    /** Props for the `title` slot. */
    title?: SlotPropsValue<SectionOwnerState, "h2">;
    /** Props for the `description` slot. */
    description?: SlotPropsValue<SectionOwnerState, "div">;
    /** Props for the `actions` slot. */
    actions?: SlotPropsValue<SectionOwnerState, "div">;
    /** Props for the `body` slot, which holds the content. */
    body?: SlotPropsValue<SectionOwnerState, "div">;
}

export interface SectionProps extends Omit<HTMLAttributes<HTMLElement>, "className" | "children" | "title"> {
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
    slots?: SectionSlots;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: SectionSlotProps;
}

/**
 * A titled part of a page or a form, without a surface of its own: a heading with an optional description and actions, then
 * the content. Sections follow each other in a `Stack` with `gap="section"`. Use a `Panel` or a `Card` for a part with a
 * surface.
 */
export const Section = forwardRef<HTMLElement, SectionProps>(function Section(
    { title, description, actions, gap = "group", children, className, slots, slotProps, ...restProps },
    ref,
) {
    const ownerState: SectionOwnerState = { gap };
    const titleId = useId();
    const TitleSlot = slots?.title ?? "h2";

    const headerProps = resolveSlotProps<SectionOwnerState, "div", "div">({
        ownProps: { className: styles.header },
        slotProps: slotProps?.header,
        ownerState,
    });
    const headingProps = resolveSlotProps<SectionOwnerState, "div", "div">({
        ownProps: { className: styles.heading },
        slotProps: slotProps?.heading,
        ownerState,
    });
    const titleProps = resolveSlotProps<SectionOwnerState, "h2", "h2">({
        ownProps: { id: titleId, className: styles.title },
        slotProps: slotProps?.title,
        ownerState,
    });
    const descriptionProps = resolveSlotProps<SectionOwnerState, "div", "div">({
        ownProps: { className: styles.description },
        slotProps: slotProps?.description,
        ownerState,
    });
    const actionsProps = resolveSlotProps<SectionOwnerState, "div", "div">({
        ownProps: { className: styles.actions },
        slotProps: slotProps?.actions,
        ownerState,
    });
    const bodyProps = resolveSlotProps<SectionOwnerState, "div", "div">({
        ownProps: { className: styles.body },
        slotProps: slotProps?.body,
        ownerState,
    });

    return (
        <section aria-labelledby={titleProps.id} {...restProps} ref={ref} data-gap={ownerState.gap} className={clsx(styles.root, className)}>
            <div {...headerProps}>
                <div {...headingProps}>
                    <TitleSlot {...titleProps}>{title}</TitleSlot>
                    {description != null && <div {...descriptionProps}>{description}</div>}
                </div>
                {actions != null && <div {...actionsProps}>{actions}</div>}
            </div>
            <div {...bodyProps}>{children}</div>
        </section>
    );
});
