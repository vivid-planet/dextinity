"use client";

import { useRender } from "@base-ui/react/use-render";
import { clsx } from "clsx";
import { forwardRef, type HTMLAttributes, type ReactNode } from "react";

import type { LayoutSpace } from "../../theme/types";
import styles from "./Grid.module.scss";

type GridMinItemWidth = "small" | "default" | "large";
type GridMaxColumns = 2 | 3 | 4;

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type GridOwnerState = {
    gap: LayoutSpace;
    minItemWidth: GridMinItemWidth;
    maxColumns: GridMaxColumns | undefined;
};

export interface GridProps extends Omit<HTMLAttributes<HTMLElement>, "className" | "children"> {
    /**
     * The space between the items, a step of the layout spacing scale that follows the density: `block` for cards and panels,
     * `group` for smaller tiles.
     *
     * @defaultValue `"block"`
     */
    gap?: LayoutSpace;
    /**
     * The narrowest an item gets before the grid drops a column: `small` for tiles, e.g. numbers or thumbnails, `default` for
     * cards, `large` for cards with a chart or a table excerpt. In a container narrower than that, there is one column.
     *
     * @defaultValue `"default"`
     */
    minItemWidth?: GridMinItemWidth;
    /** The most columns, however wide the grid gets. Without it, as many columns fit as the item width allows. */
    maxColumns?: GridMaxColumns;
    /** The items, in reading order; each takes one cell. */
    children?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /**
     * Render a custom root element instead of a `div`, e.g. a `ul`.
     *
     * @example
     * ```tsx
     * <Grid render={<ul />}>…</Grid>
     * ```
     */
    render?: useRender.RenderProp<GridOwnerState>;
}

/**
 * Lays out items of the same kind in columns of equal width that follow the available width: as many columns as fit, one in
 * narrow containers. Use it instead of custom styles for any collection of cards, tiles, or thumbnails.
 */
export const Grid = forwardRef<HTMLElement, GridProps>(function Grid(
    { gap = "block", minItemWidth = "default", maxColumns, className, children, render, ...restProps },
    ref,
) {
    const ownerState: GridOwnerState = { gap, minItemWidth, maxColumns };

    return useRender({
        render,
        ref,
        state: ownerState,
        defaultTagName: "div",
        props: { ...restProps, className: clsx(styles.root, className), children },
    });
});
