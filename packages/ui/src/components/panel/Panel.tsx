"use client";

import { Collapsible } from "@base-ui/react/collapsible";
import { clsx } from "clsx";
import { type ElementType, forwardRef, type HTMLAttributes, type ReactNode, useId } from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { Icon } from "../icon/Icon";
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
    collapsible: boolean;
    /** The content is shown: always for a panel that isn't `collapsible`. */
    expanded: boolean;
};

export interface PanelSlots {
    /**
     * Element for the `title` slot: a heading of the level that fits the page's outline.
     *
     * @defaultValue `h2`
     */
    title?: PanelTitleElement;
    /**
     * Element for the `expandIcon` slot, the chevron of a `collapsible` panel, which turns to show whether the content is expanded.
     *
     * @defaultValue `Icon` named `chevron-down`
     */
    expandIcon?: ElementType;
}

export interface PanelSlotProps {
    /** Props for the `header` slot, the row with the heading and the actions. */
    header?: SlotPropsValue<PanelOwnerState, "div">;
    /** Props for the `heading` slot, which holds the title and the description. */
    heading?: SlotPropsValue<PanelOwnerState, "div">;
    /** Props for the `title` slot. */
    title?: SlotPropsValue<PanelOwnerState, "h2">;
    /** Props for the `description` slot. */
    description?: SlotPropsValue<PanelOwnerState, "div">;
    /** Props for the `trigger` slot, the button in the title of a `collapsible` panel that expands and collapses the content. */
    trigger?: SlotPropsValue<PanelOwnerState, "button">;
    /** Props for the `expandIcon` slot, e.g. another icon `name`. */
    expandIcon?: SlotPropsValue<PanelOwnerState, typeof Icon>;
    /** Props for the `actions` slot. */
    actions?: SlotPropsValue<PanelOwnerState, "div">;
    /** Props for the `collapse` slot, which animates the height of the `body` of a `collapsible` panel. */
    collapse?: SlotPropsValue<PanelOwnerState, typeof Collapsible.Panel>;
    /** Props for the `body` slot. */
    body?: SlotPropsValue<PanelOwnerState, "div">;
}

export interface PanelProps extends Omit<HTMLAttributes<HTMLElement>, "className" | "children" | "title"> {
    /** The heading of the panel, which also names it for assistive technology. */
    title?: ReactNode;
    /** A line under the title. */
    description?: ReactNode;
    /** Actions at the end of the header, e.g. a text `Link` or an `IconButton`. They don't expand or collapse a `collapsible` panel. */
    actions?: ReactNode;
    /**
     * Lets the user collapse the content to the header, e.g. for a section of a long form that is rarely needed. Needs a `title`, which
     * becomes the button that expands and collapses the panel.
     *
     * @defaultValue `false`
     */
    collapsible?: boolean;
    /**
     * Whether the content of a `collapsible` panel is shown.
     *
     * @defaultValue `true`
     */
    expanded?: boolean;
    /** Called with the new state when the user expands or collapses a `collapsible` panel. */
    onExpandedChange?: (expanded: boolean) => void;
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
    slots?: PanelSlots;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: PanelSlotProps;
}

/**
 * A surface that groups the content of one task. Panels sit side by side or stacked, never inside each other.
 */
export const Panel = forwardRef<HTMLElement, PanelProps>(function Panel(
    {
        children,
        title,
        description,
        actions,
        collapsible = false,
        expanded = true,
        onExpandedChange,
        variant = "glass",
        padding = "default",
        className,
        slots,
        slotProps,
        ...restProps
    },
    ref,
) {
    const ownerState: PanelOwnerState = { variant, padding, collapsible, expanded: !collapsible || expanded };
    const titleId = useId();
    const TitleSlot = slots?.title ?? "h2";
    const ExpandIconSlot = slots?.expandIcon ?? Icon;
    const hasHeader = title != null || description != null || actions != null;

    const headerProps = resolveSlotProps<PanelOwnerState, "div", "div">({
        ownProps: { className: styles.header },
        slotProps: slotProps?.header,
        ownerState,
    });
    const headingProps = resolveSlotProps<PanelOwnerState, "div", "div">({
        ownProps: { className: styles.heading },
        slotProps: slotProps?.heading,
        ownerState,
    });
    const titleProps = resolveSlotProps<PanelOwnerState, "h2", "h2">({
        ownProps: { id: titleId, className: styles.title },
        slotProps: slotProps?.title,
        ownerState,
    });
    const descriptionProps = resolveSlotProps<PanelOwnerState, "div", "div">({
        ownProps: { className: styles.description },
        slotProps: slotProps?.description,
        ownerState,
    });
    const triggerProps = resolveSlotProps<PanelOwnerState, "button", "button">({
        ownProps: { className: styles.trigger, type: "button" },
        slotProps: slotProps?.trigger,
        ownerState,
    });
    const expandIconProps = resolveSlotProps<PanelOwnerState, typeof Icon, typeof Icon>({
        ownProps: { name: "chevron-down", className: styles.expandIcon },
        slotProps: slotProps?.expandIcon,
        ownerState,
    });
    const actionsProps = resolveSlotProps<PanelOwnerState, "div", "div">({
        ownProps: { className: styles.actions },
        slotProps: slotProps?.actions,
        ownerState,
    });
    const bodyProps = resolveSlotProps<PanelOwnerState, "div", "div">({
        ownProps: { className: styles.body },
        slotProps: slotProps?.body,
        ownerState,
    });
    const collapseProps = resolveSlotProps<PanelOwnerState, typeof Collapsible.Panel, typeof Collapsible.Panel>({
        // Hidden until found, so the browser's find in page reaches the content and the fields of a form stay mounted
        ownProps: { className: styles.collapse, hiddenUntilFound: true },
        slotProps: slotProps?.collapse,
        ownerState,
    });
    const rootProps = {
        "aria-labelledby": title != null ? titleProps.id : undefined,
        ...restProps,
        ref,
        "data-variant": ownerState.variant,
        "data-padding": ownerState.padding,
        "data-collapsible": ownerState.collapsible ? "" : undefined,
        "data-expanded": ownerState.expanded ? "" : undefined,
        className: clsx(styles.root, className),
    };

    const header = hasHeader && (
        <div {...headerProps}>
            {(title != null || description != null) && (
                <div {...headingProps}>
                    {title != null && (
                        <TitleSlot {...titleProps}>
                            {collapsible ? <Collapsible.Trigger render={<button {...triggerProps} />}>{title}</Collapsible.Trigger> : title}
                        </TitleSlot>
                    )}
                    {description != null && <div {...descriptionProps}>{description}</div>}
                </div>
            )}
            {actions != null && <div {...actionsProps}>{actions}</div>}
            {collapsible && title != null && <ExpandIconSlot {...expandIconProps} />}
        </div>
    );
    const body = <div {...bodyProps}>{children}</div>;

    if (!collapsible) {
        return (
            <section {...rootProps}>
                {header}
                {body}
            </section>
        );
    }

    return (
        <Collapsible.Root open={ownerState.expanded} onOpenChange={(open) => onExpandedChange?.(open)} render={<section {...rootProps} />}>
            {header}
            <Collapsible.Panel {...collapseProps}>{body}</Collapsible.Panel>
        </Collapsible.Root>
    );
});
