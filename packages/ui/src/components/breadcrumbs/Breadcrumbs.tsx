import { clsx } from "clsx";
import {
    type ElementType,
    type ForwardedRef,
    forwardRef,
    type HTMLAttributes,
    isValidElement,
    type MouseEvent,
    type ReactNode,
    type RefAttributes,
    useState,
} from "react";

import { keysByContent } from "../../utils/keysByContent";
import { isModifiedClick } from "../../utils/modifiedClick";
import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { Icon } from "../icon/Icon";
import { Link, type LinkProps } from "../link/Link";
import { Menu } from "../menu/Menu";
import { MenuItem } from "../menu/MenuItem";
import { MenuLinkItem } from "../menu/MenuLinkItem";
import styles from "./Breadcrumbs.module.scss";

export type BreadcrumbsSeparator = "/" | "›" | "·";

type BreadcrumbsVariant = "default" | "label";

export interface BreadcrumbsItem {
    /** The name of the level, e.g. "Teaser grid". */
    label: string;
    /** The destination of the level. */
    href?: string;
    /**
     * Called when the level is chosen, e.g. to navigate with the router, instead of following `href`. A click with a modifier key or
     * the middle button still follows the link, e.g. into a new tab. Without `href` and `render`, the level renders as a button.
     */
    onClick?: () => void;
    /**
     * Render the link as a custom element, e.g. the router's link component. Ignored for the current level; a level collapsed into the
     * "more" menu takes it only as an element.
     */
    render?: LinkProps["render"];
}

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type BreadcrumbsOwnerState = {
    variant: BreadcrumbsVariant;
    collapsed: boolean;
};

type BreadcrumbsMoreButtonElement = ElementType<{ type?: "button" }>;

export interface BreadcrumbsSlots<
    List extends ElementType = "ol",
    Item extends ElementType = "li",
    Separator extends ElementType = "span",
    Current extends ElementType = "span",
    MoreButton extends BreadcrumbsMoreButtonElement = "button",
> {
    /**
     * Element for the `list` slot.
     *
     * @defaultValue `ol`
     */
    list?: List;
    /**
     * Element for the `item` slot.
     *
     * @defaultValue `li`
     */
    item?: Item;
    /**
     * Element for the `separator` slot.
     *
     * @defaultValue `span`
     */
    separator?: Separator;
    /**
     * Element for the `current` slot.
     *
     * @defaultValue `span`
     */
    current?: Current;
    /**
     * Element for the `moreButton` slot.
     *
     * @defaultValue `button`
     */
    moreButton?: MoreButton;
}

export interface BreadcrumbsSlotProps<
    List extends ElementType = "ol",
    Item extends ElementType = "li",
    Separator extends ElementType = "span",
    Current extends ElementType = "span",
    MoreButton extends BreadcrumbsMoreButtonElement = "button",
> {
    /** Props for the `list` slot, the ordered list of levels. */
    list?: SlotPropsValue<BreadcrumbsOwnerState, List>;
    /** Props for each `item` slot. */
    item?: SlotPropsValue<BreadcrumbsOwnerState, Item>;
    /** Props for each `separator` slot. */
    separator?: SlotPropsValue<BreadcrumbsOwnerState, Separator>;
    /** Props for the `current` slot, the last level. */
    current?: SlotPropsValue<BreadcrumbsOwnerState, Current>;
    /** Props for the `moreButton` slot, the button that lists the collapsed levels. */
    moreButton?: SlotPropsValue<BreadcrumbsOwnerState, MoreButton>;
}

export interface BreadcrumbsLabels {
    /** The accessible name of the navigation landmark. */
    breadcrumbs: string;
    /** The accessible name of the button that lists the collapsed levels. */
    showCollapsed: string;
}

const defaultLabels: BreadcrumbsLabels = {
    breadcrumbs: "Breadcrumbs",
    showCollapsed: "Show hidden levels",
};

export interface BreadcrumbsProps<
    List extends ElementType = "ol",
    Item extends ElementType = "li",
    Separator extends ElementType = "span",
    Current extends ElementType = "span",
    MoreButton extends BreadcrumbsMoreButtonElement = "button",
> extends Omit<HTMLAttributes<HTMLElement>, "className" | "children"> {
    /** The path, top level first. The last item is the current page and is never a link. */
    items: readonly BreadcrumbsItem[];
    /**
     * The most levels shown. Middle levels collapse into a "more" button with a menu.
     *
     * @defaultValue `4`
     */
    maxItems?: number;
    /**
     * The character between the levels.
     *
     * @defaultValue `"·"`
     */
    separator?: BreadcrumbsSeparator;
    /**
     * `default` for nested blocks in an edit panel, `label` for the mono label line above a page title.
     *
     * @defaultValue `"default"`
     */
    variant?: BreadcrumbsVariant;
    /** Built-in text for assistive technology. */
    labels?: Partial<BreadcrumbsLabels>;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: BreadcrumbsSlots<List, Item, Separator, Current, MoreButton>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: BreadcrumbsSlotProps<List, Item, Separator, Current, MoreButton>;
}

type VisibleEntry = { kind: "item"; item: BreadcrumbsItem; key: string } | { kind: "collapsed"; items: BreadcrumbsItem[] };

function getVisibleEntries(items: readonly BreadcrumbsItem[], maxItems: number): VisibleEntry[] {
    const itemKeys = keysByContent(items.map((item) => item.label));
    const entries = items.map((item, index): VisibleEntry => ({ kind: "item", item, key: itemKeys[index] }));
    if (items.length <= maxItems || items.length < 3) {
        return entries;
    }
    const tailLength = Math.max(1, maxItems - 2);
    return [entries[0], { kind: "collapsed", items: items.slice(1, items.length - tailLength) }, ...entries.slice(items.length - tailLength)];
}

/**
 * Where am I: the path from the top level to the current page. Earlier levels are links, the current one is plain text.
 */
export const Breadcrumbs: <
    List extends ElementType = "ol",
    Item extends ElementType = "li",
    Separator extends ElementType = "span",
    Current extends ElementType = "span",
    MoreButton extends BreadcrumbsMoreButtonElement = "button",
>(
    props: BreadcrumbsProps<List, Item, Separator, Current, MoreButton> & RefAttributes<HTMLElement>,
) => ReactNode = forwardRef(function Breadcrumbs<
    List extends ElementType = "ol",
    Item extends ElementType = "li",
    Separator extends ElementType = "span",
    Current extends ElementType = "span",
    MoreButton extends BreadcrumbsMoreButtonElement = "button",
>(
    {
        items,
        maxItems = 4,
        separator = "·",
        variant = "default",
        labels: labelsProp,
        className,
        slots,
        slotProps,
        ...restProps
    }: BreadcrumbsProps<List, Item, Separator, Current, MoreButton>,
    ref: ForwardedRef<HTMLElement>,
) {
    const [collapsedMenuOpen, setCollapsedMenuOpen] = useState(false);
    const labels = { ...defaultLabels, ...labelsProp };
    const entries = getVisibleEntries(items, maxItems);
    const ownerState: BreadcrumbsOwnerState = { variant, collapsed: entries.some((entry) => entry.kind === "collapsed") };

    const ListSlot: ElementType = slots?.list ?? "ol";
    const ItemSlot: ElementType = slots?.item ?? "li";
    const SeparatorSlot: ElementType = slots?.separator ?? "span";
    const CurrentSlot: ElementType = slots?.current ?? "span";
    const MoreButtonSlot: ElementType = slots?.moreButton ?? "button";

    const listProps = resolveSlotProps<BreadcrumbsOwnerState, List, "ol">({
        ownProps: { className: styles.list },
        slotProps: slotProps?.list,
        ownerState,
    });
    const itemProps = resolveSlotProps<BreadcrumbsOwnerState, Item, "li">({
        ownProps: { className: styles.item },
        slotProps: slotProps?.item,
        ownerState,
    });
    const separatorProps = resolveSlotProps<BreadcrumbsOwnerState, Separator, "span">({
        ownProps: { className: styles.separator, "aria-hidden": true },
        slotProps: slotProps?.separator,
        ownerState,
    });
    const currentProps = resolveSlotProps<BreadcrumbsOwnerState, Current, "span">({
        ownProps: { className: styles.current, "aria-current": "page" },
        slotProps: slotProps?.current,
        ownerState,
    });
    const moreButtonProps = resolveSlotProps<BreadcrumbsOwnerState, MoreButton, "button">({
        ownProps: { className: styles.moreButton, type: "button", "aria-label": labels.showCollapsed },
        slotProps: slotProps?.moreButton,
        ownerState,
    });

    return (
        <nav
            aria-label={labels.breadcrumbs}
            {...restProps}
            ref={ref}
            data-variant={ownerState.variant}
            data-collapsed={ownerState.collapsed ? "" : undefined}
            className={clsx(styles.root, className)}
        >
            <ListSlot {...listProps}>
                {entries.map((entry, position) => {
                    const isLast = position === entries.length - 1;
                    let content;
                    if (entry.kind === "collapsed") {
                        const collapsedKeys = keysByContent(entry.items.map((item) => item.label));
                        content = (
                            <Menu
                                open={collapsedMenuOpen}
                                onOpenChange={setCollapsedMenuOpen}
                                trigger={
                                    <MoreButtonSlot {...moreButtonProps}>
                                        <Icon name="more-horizontal" />
                                    </MoreButtonSlot>
                                }
                            >
                                {entry.items.map((item, index) =>
                                    item.href != null || item.render != null ? (
                                        <MenuLinkItem
                                            key={collapsedKeys[index]}
                                            label={item.label}
                                            href={item.href}
                                            render={isValidElement(item.render) ? item.render : undefined}
                                            onClick={item.onClick}
                                        />
                                    ) : (
                                        <MenuItem key={collapsedKeys[index]} label={item.label} onClick={item.onClick} />
                                    ),
                                )}
                            </Menu>
                        );
                    } else if (isLast) {
                        content = <CurrentSlot {...currentProps}>{entry.item.label}</CurrentSlot>;
                    } else {
                        const { item } = entry;
                        content = (
                            <Link
                                className={styles.link}
                                color={variant === "label" ? "secondary" : "accent"}
                                href={item.href}
                                render={
                                    item.render ??
                                    (item.href == null && item.onClick != null ? <button type="button" className={styles.linkButton} /> : undefined)
                                }
                                onClick={
                                    item.onClick == null
                                        ? undefined
                                        : (event: MouseEvent<HTMLAnchorElement>) => {
                                              if ((item.href != null || item.render != null) && isModifiedClick(event)) {
                                                  // The browser opens the link elsewhere, so the current page stays where it is
                                                  return;
                                              }
                                              event.preventDefault();
                                              item.onClick?.();
                                          }
                                }
                            >
                                {item.label}
                            </Link>
                        );
                    }
                    return (
                        <ItemSlot key={entry.kind === "item" ? entry.key : "collapsed"} {...itemProps}>
                            {content}
                            {!isLast && <SeparatorSlot {...separatorProps}>{separator}</SeparatorSlot>}
                        </ItemSlot>
                    );
                })}
            </ListSlot>
        </nav>
    );
});
