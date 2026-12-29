import { clsx } from "clsx";
import { type ElementType, type ForwardedRef, forwardRef, type HTMLAttributes, type ReactNode, type RefAttributes } from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import styles from "./EmptyState.module.scss";

type EmptyStateTitleElement = "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "p";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type EmptyStateOwnerState = Record<string, never>;

export interface EmptyStateSlots<
    IconElement extends ElementType = "span",
    Description extends ElementType = "p",
    Actions extends ElementType = "div",
> {
    /**
     * Element for the `icon` slot.
     *
     * @defaultValue `span`
     */
    icon?: IconElement;
    /**
     * Element for the `title` slot: a heading of the level that fits the page's outline.
     *
     * @defaultValue `h3`
     */
    title?: EmptyStateTitleElement;
    /**
     * Element for the `description` slot.
     *
     * @defaultValue `p`
     */
    description?: Description;
    /**
     * Element for the `actions` slot.
     *
     * @defaultValue `div`
     */
    actions?: Actions;
}

export interface EmptyStateSlotProps<
    IconElement extends ElementType = "span",
    Description extends ElementType = "p",
    Actions extends ElementType = "div",
> {
    /** Props for the `icon` slot. */
    icon?: SlotPropsValue<EmptyStateOwnerState, IconElement>;
    /** Props for the `title` slot. */
    title?: SlotPropsValue<EmptyStateOwnerState, "h3">;
    /** Props for the `description` slot. */
    description?: SlotPropsValue<EmptyStateOwnerState, Description>;
    /** Props for the `actions` slot. */
    actions?: SlotPropsValue<EmptyStateOwnerState, Actions>;
}

export interface EmptyStateProps<
    IconElement extends ElementType = "span",
    Description extends ElementType = "p",
    Actions extends ElementType = "div",
> extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children" | "title"> {
    /** What is going on, e.g. "No results for “Marketing Lead”". */
    title: string;
    /** Why, and what people can do about it. */
    description?: string;
    /** An icon above the title, e.g. `<Icon name="search" />`. */
    icon?: ReactNode;
    /** The way forward, usually one `Button`, e.g. "Reset filters". */
    actions?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: EmptyStateSlots<IconElement, Description, Actions>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: EmptyStateSlotProps<IconElement, Description, Actions>;
}

/**
 * Says what is going on where content would be, and offers a way forward: no results, nothing created yet, or no access.
 */
export const EmptyState: <IconElement extends ElementType = "span", Description extends ElementType = "p", Actions extends ElementType = "div">(
    props: EmptyStateProps<IconElement, Description, Actions> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function EmptyState<
    IconElement extends ElementType = "span",
    Description extends ElementType = "p",
    Actions extends ElementType = "div",
>(
    { title, description, icon, actions, className, slots, slotProps, ...restProps }: EmptyStateProps<IconElement, Description, Actions>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const ownerState: EmptyStateOwnerState = {};
    const IconSlot: ElementType = slots?.icon ?? "span";
    const TitleSlot = slots?.title ?? "h3";
    const DescriptionSlot: ElementType = slots?.description ?? "p";
    const ActionsSlot: ElementType = slots?.actions ?? "div";

    const iconProps = resolveSlotProps<EmptyStateOwnerState, IconElement, "span">({
        ownProps: { className: styles.icon, "aria-hidden": true },
        slotProps: slotProps?.icon,
        ownerState,
    });
    const titleProps = resolveSlotProps<EmptyStateOwnerState, "h3", "h3">({
        ownProps: { className: styles.title },
        slotProps: slotProps?.title,
        ownerState,
    });
    const descriptionProps = resolveSlotProps<EmptyStateOwnerState, Description, "p">({
        ownProps: { className: styles.description },
        slotProps: slotProps?.description,
        ownerState,
    });
    const actionsProps = resolveSlotProps<EmptyStateOwnerState, Actions, "div">({
        ownProps: { className: styles.actions },
        slotProps: slotProps?.actions,
        ownerState,
    });

    return (
        <div {...restProps} ref={ref} className={clsx(styles.root, className)}>
            {icon != null && <IconSlot {...iconProps}>{icon}</IconSlot>}
            <TitleSlot {...titleProps}>{title}</TitleSlot>
            {description != null && <DescriptionSlot {...descriptionProps}>{description}</DescriptionSlot>}
            {actions != null && <ActionsSlot {...actionsProps}>{actions}</ActionsSlot>}
        </div>
    );
});
