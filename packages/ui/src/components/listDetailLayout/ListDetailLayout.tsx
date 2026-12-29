import { clsx } from "clsx";
import {
    type ElementType,
    type FocusEvent,
    type ForwardedRef,
    forwardRef,
    type HTMLAttributes,
    type KeyboardEvent,
    type ReactNode,
    type RefAttributes,
    useEffect,
    useRef,
} from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import styles from "./ListDetailLayout.module.scss";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type ListDetailLayoutOwnerState = {
    /** Whether the side panel is open. */
    open: boolean;
    /** Whether the page has a toolbar above the list. */
    toolbar: boolean;
};

export interface ListDetailLayoutSlots<
    Header extends ElementType = "div",
    Body extends ElementType = "div",
    Main extends ElementType = "div",
    Toolbar extends ElementType = "div",
    Content extends ElementType = "div",
    SidePanel extends ElementType = "aside",
> {
    /**
     * Element for the `header` slot.
     *
     * @defaultValue `div`
     */
    header?: Header;
    /**
     * Element for the `body` slot.
     *
     * @defaultValue `div`
     */
    body?: Body;
    /**
     * Element for the `main` slot.
     *
     * @defaultValue `div`
     */
    main?: Main;
    /**
     * Element for the `toolbar` slot.
     *
     * @defaultValue `div`
     */
    toolbar?: Toolbar;
    /**
     * Element for the `content` slot.
     *
     * @defaultValue `div`
     */
    content?: Content;
    /**
     * Element for the `sidePanel` slot.
     *
     * @defaultValue `aside`
     */
    sidePanel?: SidePanel;
}

export interface ListDetailLayoutSlotProps<
    Header extends ElementType = "div",
    Body extends ElementType = "div",
    Main extends ElementType = "div",
    Toolbar extends ElementType = "div",
    Content extends ElementType = "div",
    SidePanel extends ElementType = "aside",
> {
    /** Props for the `header` slot. */
    header?: SlotPropsValue<ListDetailLayoutOwnerState, Header>;
    /** Props for the `body` slot, which holds the list column and the side panel. */
    body?: SlotPropsValue<ListDetailLayoutOwnerState, Body>;
    /** Props for the `main` slot, the column with the toolbar and the list. */
    main?: SlotPropsValue<ListDetailLayoutOwnerState, Main>;
    /** Props for the `toolbar` slot. */
    toolbar?: SlotPropsValue<ListDetailLayoutOwnerState, Toolbar>;
    /** Props for the `content` slot, which holds the list. */
    content?: SlotPropsValue<ListDetailLayoutOwnerState, Content>;
    /** Props for the `sidePanel` slot. */
    sidePanel?: SlotPropsValue<ListDetailLayoutOwnerState, SidePanel>;
}

export interface ListDetailLayoutProps<
    Header extends ElementType = "div",
    Body extends ElementType = "div",
    Main extends ElementType = "div",
    Toolbar extends ElementType = "div",
    Content extends ElementType = "div",
    SidePanel extends ElementType = "aside",
> extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children"> {
    /** The page header with the scope, the count, and the primary action, e.g. a `PageHeader`. */
    header: ReactNode;
    /** Search and filters above the list, e.g. a `FilterBar`. */
    toolbar?: ReactNode;
    /** The side panel: a short form with save, e.g. for a redirect. Long forms belong on an edit page. */
    sidePanel: ReactNode;
    /** The accessible name of the side panel, e.g. "Edit redirect". */
    sidePanelLabel: string;
    /** Whether the side panel is shown next to the list. */
    open: boolean;
    /**
     * Called with `false` when Escape is pressed in the side panel. When the panel closes while it has focus, focus returns to the element
     * outside the panel that had it last, e.g. the row that opened it.
     */
    onOpenChange: (open: boolean) => void;
    /** The list, e.g. a table. A click on a row opens the side panel; the list stays visible. */
    children?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: ListDetailLayoutSlots<Header, Body, Main, Toolbar, Content, SidePanel>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: ListDetailLayoutSlotProps<Header, Body, Main, Toolbar, Content, SidePanel>;
}

/**
 * The layout of a list whose short records are edited in a side panel next to it: the page header, a toolbar, the list, and the side
 * panel. In narrow layouts the side panel moves above the list.
 */
export const ListDetailLayout: <
    Header extends ElementType = "div",
    Body extends ElementType = "div",
    Main extends ElementType = "div",
    Toolbar extends ElementType = "div",
    Content extends ElementType = "div",
    SidePanel extends ElementType = "aside",
>(
    props: ListDetailLayoutProps<Header, Body, Main, Toolbar, Content, SidePanel> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function ListDetailLayout<
    Header extends ElementType = "div",
    Body extends ElementType = "div",
    Main extends ElementType = "div",
    Toolbar extends ElementType = "div",
    Content extends ElementType = "div",
    SidePanel extends ElementType = "aside",
>(
    {
        header,
        toolbar,
        children,
        sidePanel,
        sidePanelLabel,
        open,
        onOpenChange,
        className,
        slots,
        slotProps,
        onFocusCapture,
        ...restProps
    }: ListDetailLayoutProps<Header, Body, Main, Toolbar, Content, SidePanel>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const ownerState: ListDetailLayoutOwnerState = { open, toolbar: toolbar != null };
    const sidePanelRef = useRef<HTMLElement>(null);
    const returnFocusRef = useRef<HTMLElement | null>(null);
    const panelHadFocusRef = useRef(false);

    function rememberFocus(event: FocusEvent<HTMLDivElement>) {
        onFocusCapture?.(event);
        const inPanel = sidePanelRef.current?.contains(event.target) ?? false;
        panelHadFocusRef.current = inPanel;
        if (!inPanel && event.target instanceof HTMLElement) {
            returnFocusRef.current = event.target;
        }
    }

    useEffect(() => {
        if (open || !panelHadFocusRef.current) {
            return;
        }
        panelHadFocusRef.current = false;
        // The panel unmounted with the focus inside it, which dropped the focus to the body
        const returnTarget = returnFocusRef.current;
        if (returnTarget?.isConnected && (document.activeElement == null || document.activeElement === document.body)) {
            returnTarget.focus();
        }
    }, [open]);

    function closeOnEscape(event: KeyboardEvent<HTMLElement>) {
        // Escape in a popup portaled out of the panel, e.g. a select's list, closes only that popup
        if (event.key !== "Escape" || event.defaultPrevented || !event.currentTarget.contains(event.target as Node)) {
            return;
        }
        onOpenChange(false);
    }

    const HeaderSlot: ElementType = slots?.header ?? "div";
    const BodySlot: ElementType = slots?.body ?? "div";
    const MainSlot: ElementType = slots?.main ?? "div";
    const ToolbarSlot: ElementType = slots?.toolbar ?? "div";
    const ContentSlot: ElementType = slots?.content ?? "div";
    const SidePanelSlot: ElementType = slots?.sidePanel ?? "aside";

    const headerProps = resolveSlotProps<ListDetailLayoutOwnerState, Header, "div">({
        ownProps: { className: styles.header },
        slotProps: slotProps?.header,
        ownerState,
    });
    const bodyProps = resolveSlotProps<ListDetailLayoutOwnerState, Body, "div">({
        ownProps: { className: styles.body },
        slotProps: slotProps?.body,
        ownerState,
    });
    const mainProps = resolveSlotProps<ListDetailLayoutOwnerState, Main, "div">({
        ownProps: { className: styles.main },
        slotProps: slotProps?.main,
        ownerState,
    });
    const toolbarProps = resolveSlotProps<ListDetailLayoutOwnerState, Toolbar, "div">({
        ownProps: { className: styles.toolbar },
        slotProps: slotProps?.toolbar,
        ownerState,
    });
    const contentProps = resolveSlotProps<ListDetailLayoutOwnerState, Content, "div">({
        ownProps: { className: styles.content },
        slotProps: slotProps?.content,
        ownerState,
    });
    const sidePanelProps = resolveSlotProps<ListDetailLayoutOwnerState, SidePanel, "aside">({
        ownProps: { className: styles.sidePanel, "aria-label": sidePanelLabel, onKeyDown: closeOnEscape },
        slotProps: slotProps?.sidePanel,
        ownerState,
    });

    return (
        <div
            {...restProps}
            ref={ref}
            onFocusCapture={rememberFocus}
            data-open={ownerState.open ? "" : undefined}
            data-toolbar={ownerState.toolbar ? "" : undefined}
            className={clsx(styles.root, className)}
        >
            <HeaderSlot {...headerProps}>{header}</HeaderSlot>
            <BodySlot {...bodyProps}>
                <MainSlot {...mainProps}>
                    {toolbar != null && <ToolbarSlot {...toolbarProps}>{toolbar}</ToolbarSlot>}
                    <ContentSlot {...contentProps}>{children}</ContentSlot>
                </MainSlot>
                {open && (
                    <SidePanelSlot {...sidePanelProps} ref={sidePanelRef}>
                        {sidePanel}
                    </SidePanelSlot>
                )}
            </BodySlot>
        </div>
    );
});
