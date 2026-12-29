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
    useEffect,
    useId,
    useRef,
} from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { Checkbox, type CheckboxProps } from "../checkbox/Checkbox";
import { Icon } from "../icon/Icon";
import { IconButton } from "../iconButton/IconButton";
import { Tooltip } from "../tooltip/Tooltip";
import styles from "./Block.module.scss";
import { BlockListItemContext, useBlockListItem } from "./blockListContext";

export interface BlockLabels {
    /** The accessible name of the grip, which moves the block. */
    move: string;
    /** The accessible name of the visibility toggle, pressed while the block is hidden. */
    hide: string;
    /** The tag on hidden blocks. */
    hidden: string;
    /** The accessible name of the button that shows or hides the block's fields. */
    toggleFields: string;
    /** The accessible name of the checkbox that selects the block for bulk actions. */
    select: string;
    /** The tooltip and accessible name of the marker on an invalid block, unless `invalidReason` is set. */
    invalid: string;
}

const defaultLabels: BlockLabels = {
    move: "Move",
    hide: "Hide",
    hidden: "Hidden",
    toggleFields: "Fields",
    select: "Select",
    invalid: "Contains errors",
};

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type BlockOwnerState = {
    visible: boolean;
    selected: boolean;
    expanded: boolean;
    expandable: boolean;
    invalid: boolean;
    /** The block has a checkbox for bulk actions. */
    checkable: boolean;
    checked: boolean;
};

type BlockMainElement = ElementType<{ type?: "button" }>;
type BlockCheckboxElement = ElementType<{ checked: boolean; onChange: (checked: boolean) => void }>;
type BlockBodyElement = JSXElementConstructor<ComponentPropsWithRef<typeof Collapsible.Panel>>;

type BlockCheckboxProps<CheckboxElement extends BlockCheckboxElement> = Omit<ComponentPropsWithRef<CheckboxElement>, "checked" | "onChange"> & {
    className?: string;
};

export interface BlockSlots<
    Header extends ElementType = "div",
    Main extends BlockMainElement = "button",
    IconElement extends ElementType = "span",
    CheckboxElement extends BlockCheckboxElement = JSXElementConstructor<CheckboxProps>,
    InvalidMarker extends ElementType = "span",
    Body extends BlockBodyElement = typeof Collapsible.Panel,
> {
    /**
     * Element for the `header` slot.
     *
     * @defaultValue `div`
     */
    header?: Header;
    /**
     * Element for the `main` slot.
     *
     * @defaultValue `button`
     */
    main?: Main;
    /**
     * Element for the `icon` slot.
     *
     * @defaultValue `span`
     */
    icon?: IconElement;
    /**
     * Element for the `checkbox` slot.
     *
     * @defaultValue `Checkbox`
     */
    checkbox?: CheckboxElement;
    /**
     * Element for the `invalidMarker` slot.
     *
     * @defaultValue `span`
     */
    invalidMarker?: InvalidMarker;
    /**
     * Element for the `body` slot.
     *
     * @defaultValue base-ui `Collapsible.Panel`
     */
    body?: Body;
}

export interface BlockSlotProps<
    Header extends ElementType = "div",
    Main extends BlockMainElement = "button",
    IconElement extends ElementType = "span",
    CheckboxElement extends BlockCheckboxElement = JSXElementConstructor<CheckboxProps>,
    InvalidMarker extends ElementType = "span",
    Body extends BlockBodyElement = typeof Collapsible.Panel,
> {
    /** Props for the `header` slot, the row with grip, icon, title, and actions. */
    header?: SlotPropsValue<BlockOwnerState, Header>;
    /** Props for the `main` slot, the button holding the icon, title, and summary. */
    main?: SlotPropsValue<BlockOwnerState, Main>;
    /** Props for the `icon` slot, the tile around the block type's icon. */
    icon?: SlotPropsValue<BlockOwnerState, IconElement>;
    /** Props for the `checkbox` slot, which selects the block for bulk actions. */
    checkbox?: BlockCheckboxProps<CheckboxElement> | ((ownerState: BlockOwnerState) => BlockCheckboxProps<CheckboxElement>);
    /** Props for the `invalidMarker` slot, the warning icon on an invalid block. */
    invalidMarker?: SlotPropsValue<BlockOwnerState, InvalidMarker>;
    /** Props for the `body` slot, which holds the fields. */
    body?: SlotPropsValue<BlockOwnerState, Body>;
}

export interface BlockProps<
    Header extends ElementType = "div",
    Main extends BlockMainElement = "button",
    IconElement extends ElementType = "span",
    CheckboxElement extends BlockCheckboxElement = JSXElementConstructor<CheckboxProps>,
    InvalidMarker extends ElementType = "span",
    Body extends BlockBodyElement = typeof Collapsible.Panel,
> extends Omit<HTMLAttributes<HTMLLIElement>, "className" | "children" | "title" | "onSelect"> {
    /** The block's title, taken from its content (e.g. the first heading), not its type. */
    title: ReactNode;
    /** A short summary below the title, e.g. the block type or "3 teasers". */
    summary?: ReactNode;
    /** The block type's icon, e.g. `<Icon name="image" />`. */
    icon?: ReactNode;
    /**
     * Whether the block is live once the page is published. A hidden block stays saved but is never live, independent of the page's
     * status.
     */
    visible: boolean;
    /** Called with the new visibility from the eye toggle. Without it, there is no toggle. */
    onVisibleChange?: (visible: boolean) => void;
    /** Whether the block's fields are shown. Leave it out for blocks that open elsewhere, e.g. nested blocks in a panel. */
    expanded?: boolean;
    /** Called with the new state from the toggle, or from the header when there is no `onSelect`. */
    onExpandedChange?: (expanded: boolean) => void;
    /**
     * Marks the block as selected, in sync with the preview.
     *
     * @defaultValue `false`
     */
    selected?: boolean;
    /** Called when the header is clicked, e.g. to select the block in the preview or open its fields in a panel. */
    onSelect?: () => void;
    /**
     * Marks the block as invalid, e.g. a required field is empty, so the user finds it in a long list.
     *
     * @defaultValue `false`
     */
    invalid?: boolean;
    /** Why the block is invalid, shown in the marker's tooltip, e.g. "Image is required". */
    invalidReason?: string;
    /** Whether the block is selected for bulk actions, e.g. hide or delete. Without it, there is no checkbox. */
    checked?: boolean;
    /** Called with the new state of the checkbox. */
    onCheckedChange?: (checked: boolean) => void;
    /** Further actions in the header, e.g. a menu button. */
    actions?: ReactNode;
    /** The built-in texts. */
    labels?: Partial<BlockLabels>;
    /** The block's fields, shown while `expanded`. */
    children?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: BlockSlots<Header, Main, IconElement, CheckboxElement, InvalidMarker, Body>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: BlockSlotProps<Header, Main, IconElement, CheckboxElement, InvalidMarker, Body>;
}

/**
 * A block in the page editor: grip, type icon, title, summary, visibility, and actions, with its fields below when expanded. Use it
 * inside a `BlockList`. Its ref and attributes, e.g. `data-block-key`, go to the list item, so the editor can find the block to scroll it
 * into view when it's selected in the preview.
 */
export const Block: <
    Header extends ElementType = "div",
    Main extends BlockMainElement = "button",
    IconElement extends ElementType = "span",
    CheckboxElement extends BlockCheckboxElement = JSXElementConstructor<CheckboxProps>,
    InvalidMarker extends ElementType = "span",
    Body extends BlockBodyElement = typeof Collapsible.Panel,
>(
    props: BlockProps<Header, Main, IconElement, CheckboxElement, InvalidMarker, Body> & RefAttributes<HTMLLIElement>,
) => ReactNode = forwardRef(function Block<
    Header extends ElementType = "div",
    Main extends BlockMainElement = "button",
    IconElement extends ElementType = "span",
    CheckboxElement extends BlockCheckboxElement = JSXElementConstructor<CheckboxProps>,
    InvalidMarker extends ElementType = "span",
    Body extends BlockBodyElement = typeof Collapsible.Panel,
>(
    {
        title,
        summary,
        icon,
        visible,
        onVisibleChange,
        expanded,
        onExpandedChange,
        selected = false,
        onSelect,
        invalid = false,
        invalidReason,
        checked,
        onCheckedChange,
        actions,
        children,
        labels: labelsProp,
        className,
        slots,
        slotProps,
        ...restProps
    }: BlockProps<Header, Main, IconElement, CheckboxElement, InvalidMarker, Body>,
    ref: ForwardedRef<HTMLLIElement>,
) {
    const labels = { ...defaultLabels, ...labelsProp };
    const listItem = useBlockListItem();
    const gripRef = useRef<HTMLButtonElement>(null);
    const titleId = useId();
    const ownerState: BlockOwnerState = {
        visible,
        selected,
        expanded: expanded ?? false,
        expandable: expanded != null,
        invalid,
        checkable: checked != null,
        checked: checked ?? false,
    };

    const focusGrip = listItem?.focusGrip ?? false;
    const onGripFocused = listItem?.onGripFocused;
    useEffect(() => {
        if (focusGrip) {
            gripRef.current?.focus();
            onGripFocused?.();
        }
    }, [focusGrip, onGripFocused]);

    const toggleExpanded = () => onExpandedChange?.(!ownerState.expanded);

    const HeaderSlot: ElementType = slots?.header ?? "div";
    const MainSlot: ElementType = slots?.main ?? "button";
    const IconSlot: ElementType = slots?.icon ?? "span";
    const CheckboxSlot: ElementType = slots?.checkbox ?? Checkbox;
    const InvalidMarkerSlot: ElementType = slots?.invalidMarker ?? "span";
    const BodySlot: ElementType = slots?.body ?? Collapsible.Panel;

    const headerProps = resolveSlotProps<BlockOwnerState, Header, "div">({
        ownProps: { className: styles.header },
        slotProps: slotProps?.header,
        ownerState,
    });
    const mainProps = resolveSlotProps<BlockOwnerState, Main, "button">({
        ownProps: {
            className: styles.main,
            type: "button",
            onClick: onSelect ?? (ownerState.expandable ? toggleExpanded : undefined),
            "aria-pressed": onSelect != null ? ownerState.selected : undefined,
            "aria-expanded": onSelect == null && ownerState.expandable ? ownerState.expanded : undefined,
        },
        slotProps: slotProps?.main,
        ownerState,
    });
    const iconProps = resolveSlotProps<BlockOwnerState, IconElement, "span">({
        ownProps: { className: styles.icon },
        slotProps: slotProps?.icon,
        ownerState,
    });
    const checkboxSlotProps = slotProps?.checkbox;
    const checkboxProps = typeof checkboxSlotProps === "function" ? checkboxSlotProps(ownerState) : checkboxSlotProps;
    const invalidMarkerProps = resolveSlotProps<BlockOwnerState, InvalidMarker, "span">({
        ownProps: {
            className: styles.invalidMarker,
            role: "img",
            tabIndex: 0,
            "aria-label": invalidReason ?? labels.invalid,
        },
        slotProps: slotProps?.invalidMarker,
        ownerState,
    });
    const bodyProps = resolveSlotProps<BlockOwnerState, Body, typeof Collapsible.Panel>({
        ownProps: { className: styles.body },
        slotProps: slotProps?.body,
        ownerState,
    });

    return (
        <Collapsible.Root
            open={ownerState.expanded}
            onOpenChange={(open) => onExpandedChange?.(open)}
            render={
                <li
                    {...restProps}
                    ref={ref}
                    data-visible={ownerState.visible ? "" : undefined}
                    data-selected={ownerState.selected ? "" : undefined}
                    data-expanded={ownerState.expanded ? "" : undefined}
                    data-expandable={ownerState.expandable ? "" : undefined}
                    data-invalid={ownerState.invalid ? "" : undefined}
                    data-checkable={ownerState.checkable ? "" : undefined}
                    data-checked={ownerState.checked ? "" : undefined}
                    data-drop={listItem?.dropPosition}
                    data-dragging={listItem?.dragging ? "" : undefined}
                    className={clsx(styles.root, className)}
                    onDragOver={listItem?.onDragOver}
                    onDrop={listItem?.onDrop}
                />
            }
        >
            <HeaderSlot {...headerProps}>
                {ownerState.checkable && (
                    <CheckboxSlot
                        {...checkboxProps}
                        className={clsx(styles.checkbox, checkboxProps?.className)}
                        checked={ownerState.checked}
                        onChange={(nextChecked: boolean) => onCheckedChange?.(nextChecked)}
                        aria-label={labels.select}
                        aria-describedby={titleId}
                    />
                )}
                {listItem?.reorderable && (
                    <Tooltip content={labels.move}>
                        <button
                            ref={gripRef}
                            type="button"
                            className={styles.grip}
                            aria-label={labels.move}
                            aria-describedby={titleId}
                            aria-keyshortcuts="ArrowUp ArrowDown Home End"
                            draggable
                            onKeyDown={listItem.onGripKeyDown}
                            onDragStart={listItem.onDragStart}
                            onDragEnd={listItem.onDragEnd}
                        >
                            <Icon name="grip" />
                        </button>
                    </Tooltip>
                )}
                <MainSlot {...mainProps}>
                    {icon != null && <IconSlot {...iconProps}>{icon}</IconSlot>}
                    <span className={styles.text}>
                        <span id={titleId} className={styles.title}>
                            {title}
                        </span>
                        {summary != null && <span className={styles.summary}>{summary}</span>}
                    </span>
                </MainSlot>
                {ownerState.invalid && (
                    <Tooltip content={invalidReason ?? labels.invalid}>
                        <InvalidMarkerSlot {...invalidMarkerProps}>
                            <Icon name="warning-triangle" />
                        </InvalidMarkerSlot>
                    </Tooltip>
                )}
                {!ownerState.visible && <span className={styles.hiddenTag}>{labels.hidden}</span>}
                {onVisibleChange != null && (
                    <IconButton
                        variant="text"
                        color="secondary"
                        size="small"
                        className={styles.visibility}
                        aria-label={labels.hide}
                        aria-pressed={!ownerState.visible}
                        onClick={() => onVisibleChange(!ownerState.visible)}
                    >
                        <Icon name={ownerState.visible ? "eye" : "eye-off"} />
                    </IconButton>
                )}
                {actions != null && <span className={styles.actions}>{actions}</span>}
                {!ownerState.expandable && onSelect != null && <Icon name="chevron-right" className={styles.chevron} />}
                {ownerState.expandable && (
                    <Collapsible.Trigger
                        render={
                            <IconButton variant="text" color="secondary" size="small" className={styles.toggle} aria-label={labels.toggleFields}>
                                <Icon name="chevron-down" className={styles.toggleIcon} />
                            </IconButton>
                        }
                    />
                )}
            </HeaderSlot>
            {ownerState.expandable && (
                <BodySlot {...bodyProps}>
                    <div className={styles.fields}>
                        {/* A block in the fields belongs to a nested list, never to the list of this block */}
                        <BlockListItemContext.Provider value={undefined}>{children}</BlockListItemContext.Provider>
                    </div>
                </BodySlot>
            )}
        </Collapsible.Root>
    );
});
