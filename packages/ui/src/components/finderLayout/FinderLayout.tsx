import { clsx } from "clsx";
import { type ElementType, type ForwardedRef, forwardRef, type HTMLAttributes, type ReactNode, type RefAttributes } from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import styles from "./FinderLayout.module.scss";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type FinderLayoutOwnerState = Record<string, never>;

export interface FinderLayoutSlots<Header extends ElementType = "div", WindowElement extends ElementType = "div"> {
    /**
     * Element for the `header` slot.
     *
     * @defaultValue `div`
     */
    header?: Header;
    /**
     * Element for the `window` slot.
     *
     * @defaultValue `div`
     */
    window?: WindowElement;
}

export interface FinderLayoutSlotProps<Header extends ElementType = "div", WindowElement extends ElementType = "div"> {
    /** Props for the `header` slot. */
    header?: SlotPropsValue<FinderLayoutOwnerState, Header>;
    /** Props for the `window` slot, which holds the finder. */
    window?: SlotPropsValue<FinderLayoutOwnerState, WindowElement>;
}

export interface FinderLayoutProps<Header extends ElementType = "div", WindowElement extends ElementType = "div"> extends Omit<
    HTMLAttributes<HTMLDivElement>,
    "className" | "children"
> {
    /** The page header with upload and new folder, e.g. a `PageHeader`. */
    header: ReactNode;
    /**
     * The finder with its sidebar of places and folders, toolbar, views, and path bar. It fills the window, which takes the height of the
     * viewport below the header. Let users resize the sidebar, and remember the width per user.
     */
    children?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: FinderLayoutSlots<Header, WindowElement>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: FinderLayoutSlotProps<Header, WindowElement>;
}

/**
 * The layout of a finder page for files and folders, e.g. the assets: the page header, then the finder window at the viewport's height,
 * so that its own areas scroll instead of the page.
 */
export const FinderLayout: <Header extends ElementType = "div", WindowElement extends ElementType = "div">(
    props: FinderLayoutProps<Header, WindowElement> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function FinderLayout<Header extends ElementType = "div", WindowElement extends ElementType = "div">(
    { header, children, className, slots, slotProps, ...restProps }: FinderLayoutProps<Header, WindowElement>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const ownerState: FinderLayoutOwnerState = {};

    const HeaderSlot: ElementType = slots?.header ?? "div";
    const WindowSlot: ElementType = slots?.window ?? "div";

    const headerProps = resolveSlotProps<FinderLayoutOwnerState, Header, "div">({
        ownProps: { className: styles.header },
        slotProps: slotProps?.header,
        ownerState,
    });
    const windowProps = resolveSlotProps<FinderLayoutOwnerState, WindowElement, "div">({
        ownProps: { className: styles.window },
        slotProps: slotProps?.window,
        ownerState,
    });

    return (
        <div {...restProps} ref={ref} className={clsx(styles.root, className)}>
            <HeaderSlot {...headerProps}>{header}</HeaderSlot>
            <WindowSlot {...windowProps}>{children}</WindowSlot>
        </div>
    );
});
