import { clsx } from "clsx";
import { forwardRef, type HTMLAttributes, type ReactNode } from "react";

import type { LayoutSpace } from "../../theme/types";
import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import styles from "./Split.module.scss";

type SplitAsidePosition = "start" | "end";
type SplitAsideWidth = "small" | "default" | "large";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type SplitOwnerState = {
    asidePosition: SplitAsidePosition;
    asideWidth: SplitAsideWidth;
    gap: LayoutSpace;
};

export interface SplitSlotProps {
    /** Props for the `main` slot, which holds the main content. */
    main?: SlotPropsValue<SplitOwnerState, "div">;
    /** Props for the `aside` slot. */
    aside?: SlotPropsValue<SplitOwnerState, "div">;
}

export interface SplitProps extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children"> {
    /** The main content, which takes the remaining width. */
    children?: ReactNode;
    /** The secondary content of a fixed width beside the main content, e.g. properties, a summary, or filters. */
    aside: ReactNode;
    /**
     * The side of the aside. `start` also puts it first in the reading order and, in narrow containers, above the main content;
     * `end` puts it below.
     *
     * @defaultValue `"end"`
     */
    asidePosition?: SplitAsidePosition;
    /**
     * The width of the aside: `small` for filters, `default` for properties or a summary, `large` for a preview.
     *
     * @defaultValue `"default"`
     */
    asideWidth?: SplitAsideWidth;
    /**
     * The space between the main content and the aside, a step of the layout spacing scale.
     *
     * @defaultValue `"block"`
     */
    gap?: LayoutSpace;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: SplitSlotProps;
}

/**
 * Lays out main content with an aside of a fixed width beside it, and moves the aside below or above the main content when
 * the container gets too narrow. Use it inside a page or a section, e.g. for a form with its properties beside it; page
 * layouts such as `EditLayout` bring their own columns.
 */
export const Split = forwardRef<HTMLDivElement, SplitProps>(function Split(
    { children, aside, asidePosition = "end", asideWidth = "default", gap = "block", className, slotProps, ...restProps },
    ref,
) {
    const ownerState: SplitOwnerState = { asidePosition, asideWidth, gap };

    const mainProps = resolveSlotProps<SplitOwnerState, "div", "div">({
        ownProps: { className: styles.main },
        slotProps: slotProps?.main,
        ownerState,
    });
    const asideProps = resolveSlotProps<SplitOwnerState, "div", "div">({
        ownProps: { className: styles.aside },
        slotProps: slotProps?.aside,
        ownerState,
    });

    // Keyed, so that switching the side moves both columns with their state instead of swapping their content
    const main = (
        <div key="main" {...mainProps}>
            {children}
        </div>
    );
    const asideElement = (
        <div key="aside" {...asideProps}>
            {aside}
        </div>
    );

    return (
        <div
            {...restProps}
            ref={ref}
            data-asideposition={ownerState.asidePosition}
            data-asidewidth={ownerState.asideWidth}
            data-gap={ownerState.gap}
            className={clsx(styles.root, className)}
        >
            {asidePosition === "start" ? [asideElement, main] : [main, asideElement]}
        </div>
    );
});
