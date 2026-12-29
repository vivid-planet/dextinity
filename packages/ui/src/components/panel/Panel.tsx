import { Collapsible } from "@base-ui/react/collapsible";
import { clsx } from "clsx";
import {
    type ComponentPropsWithRef,
    type ElementType,
    type ForwardedRef,
    forwardRef,
    type HTMLAttributes,
    type JSXElementConstructor,
    type ReactNode,
    type RefAttributes,
    useId,
} from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { Icon } from "../icon/Icon";
import styles from "./Panel.module.scss";

type PanelVariant = "glass" | "solid";
type PanelPadding = "default" | "none";
type PanelTitleElement = "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
type TriggerElement = ElementType<{ type?: "button" }>;
type ExpandIconElement = ElementType<{ name: "chevron-down"; className?: string }>;
type CollapseElement = JSXElementConstructor<ComponentPropsWithRef<typeof Collapsible.Panel>>;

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

export interface PanelSlots<
    Header extends ElementType = "div",
    Heading extends ElementType = "div",
    Description extends ElementType = "div",
    Trigger extends TriggerElement = "button",
    ExpandIcon extends ExpandIconElement = typeof Icon,
    Actions extends ElementType = "div",
    Collapse extends CollapseElement = typeof Collapsible.Panel,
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
     * Element for the `trigger` slot.
     *
     * @defaultValue `button`
     */
    trigger?: Trigger;
    /**
     * Element for the `expandIcon` slot, the chevron of a `collapsible` panel, which turns to show whether the content is expanded.
     *
     * @defaultValue `Icon` named `chevron-down`
     */
    expandIcon?: ExpandIcon;
    /**
     * Element for the `actions` slot.
     *
     * @defaultValue `div`
     */
    actions?: Actions;
    /**
     * Element for the `collapse` slot.
     *
     * @defaultValue base-ui `Collapsible.Panel`
     */
    collapse?: Collapse;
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
    Trigger extends TriggerElement = "button",
    ExpandIcon extends ExpandIconElement = typeof Icon,
    Actions extends ElementType = "div",
    Collapse extends CollapseElement = typeof Collapsible.Panel,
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
    /** Props for the `trigger` slot, the button in the title of a `collapsible` panel that expands and collapses the content. */
    trigger?: SlotPropsValue<PanelOwnerState, Trigger>;
    /** Props for the `expandIcon` slot, e.g. another icon `name`. */
    expandIcon?: SlotPropsValue<PanelOwnerState, ExpandIcon>;
    /** Props for the `actions` slot. */
    actions?: SlotPropsValue<PanelOwnerState, Actions>;
    /** Props for the `collapse` slot, which animates the height of the `body` of a `collapsible` panel. */
    collapse?: SlotPropsValue<PanelOwnerState, Collapse>;
    /** Props for the `body` slot. */
    body?: SlotPropsValue<PanelOwnerState, Body>;
}

export interface PanelProps<
    Header extends ElementType = "div",
    Heading extends ElementType = "div",
    Description extends ElementType = "div",
    Trigger extends TriggerElement = "button",
    ExpandIcon extends ExpandIconElement = typeof Icon,
    Actions extends ElementType = "div",
    Collapse extends CollapseElement = typeof Collapsible.Panel,
    Body extends ElementType = "div",
> extends Omit<HTMLAttributes<HTMLElement>, "className" | "children" | "title"> {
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
    slots?: PanelSlots<Header, Heading, Description, Trigger, ExpandIcon, Actions, Collapse, Body>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: PanelSlotProps<Header, Heading, Description, Trigger, ExpandIcon, Actions, Collapse, Body>;
}

/**
 * A surface that groups the content of one task. Panels sit side by side or stacked, never inside each other.
 */
export const Panel: <
    Header extends ElementType = "div",
    Heading extends ElementType = "div",
    Description extends ElementType = "div",
    Trigger extends TriggerElement = "button",
    ExpandIcon extends ExpandIconElement = typeof Icon,
    Actions extends ElementType = "div",
    Collapse extends CollapseElement = typeof Collapsible.Panel,
    Body extends ElementType = "div",
>(
    props: PanelProps<Header, Heading, Description, Trigger, ExpandIcon, Actions, Collapse, Body> & RefAttributes<HTMLElement>,
) => ReactNode = forwardRef(function Panel<
    Header extends ElementType = "div",
    Heading extends ElementType = "div",
    Description extends ElementType = "div",
    Trigger extends TriggerElement = "button",
    ExpandIcon extends ExpandIconElement = typeof Icon,
    Actions extends ElementType = "div",
    Collapse extends CollapseElement = typeof Collapsible.Panel,
    Body extends ElementType = "div",
>(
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
    }: PanelProps<Header, Heading, Description, Trigger, ExpandIcon, Actions, Collapse, Body>,
    ref: ForwardedRef<HTMLElement>,
) {
    const ownerState: PanelOwnerState = { variant, padding, collapsible, expanded: !collapsible || expanded };
    const titleId = useId();
    const HeaderSlot: ElementType = slots?.header ?? "div";
    const HeadingSlot: ElementType = slots?.heading ?? "div";
    const TitleSlot = slots?.title ?? "h2";
    const DescriptionSlot: ElementType = slots?.description ?? "div";
    const TriggerSlot: ElementType = slots?.trigger ?? "button";
    const ExpandIconSlot: ElementType = slots?.expandIcon ?? Icon;
    const ActionsSlot: ElementType = slots?.actions ?? "div";
    const CollapseSlot: ElementType = slots?.collapse ?? Collapsible.Panel;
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
    const triggerProps = resolveSlotProps<PanelOwnerState, Trigger, "button">({
        ownProps: { className: styles.trigger, type: "button" },
        slotProps: slotProps?.trigger,
        ownerState,
    });
    const expandIconProps = resolveSlotProps<PanelOwnerState, ExpandIcon, typeof Icon>({
        ownProps: { name: "chevron-down", className: styles.expandIcon },
        slotProps: slotProps?.expandIcon,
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
    const collapseProps = resolveSlotProps<PanelOwnerState, Collapse, typeof Collapsible.Panel>({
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
        <HeaderSlot {...headerProps}>
            {(title != null || description != null) && (
                <HeadingSlot {...headingProps}>
                    {title != null && (
                        <TitleSlot {...titleProps}>
                            {collapsible ? <Collapsible.Trigger render={<TriggerSlot {...triggerProps} />}>{title}</Collapsible.Trigger> : title}
                        </TitleSlot>
                    )}
                    {description != null && <DescriptionSlot {...descriptionProps}>{description}</DescriptionSlot>}
                </HeadingSlot>
            )}
            {actions != null && <ActionsSlot {...actionsProps}>{actions}</ActionsSlot>}
            {collapsible && title != null && <ExpandIconSlot {...expandIconProps} />}
        </HeaderSlot>
    );
    const body = <BodySlot {...bodyProps}>{children}</BodySlot>;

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
            <CollapseSlot {...collapseProps}>{body}</CollapseSlot>
        </Collapsible.Root>
    );
});
