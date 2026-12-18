"use client";

import { useRender } from "@base-ui/react/use-render";
import { clsx } from "clsx";
import { forwardRef, type HTMLAttributes, type ReactNode } from "react";

import type { LayoutSpace } from "../../theme/types";
import styles from "./Inline.module.scss";

type InlineAlign = "center" | "start" | "end" | "baseline" | "stretch";
type InlineJustify = "start" | "center" | "end" | "spaceBetween";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type InlineOwnerState = {
    gap: LayoutSpace;
    align: InlineAlign;
    justify: InlineJustify;
    singleLine: boolean;
};

export interface InlineProps extends Omit<HTMLAttributes<HTMLElement>, "className" | "children"> {
    /**
     * The space between the items, a step of the layout spacing scale that follows the density: `related` for the parts of one
     * thing, e.g. a title and its meta, `items` for siblings, e.g. buttons or chips, `block` for cards and panels.
     *
     * @defaultValue `"items"`
     */
    gap?: LayoutSpace;
    /**
     * Where the items sit vertically within a line. `baseline` lines up their text.
     *
     * @defaultValue `"center"`
     */
    align?: InlineAlign;
    /**
     * Where the items sit horizontally. `spaceBetween` pushes the first and the last item to the edges, e.g. a title and its
     * actions.
     *
     * @defaultValue `"start"`
     */
    justify?: InlineJustify;
    /** Keeps the items on one line instead of wrapping them onto the next one when the row gets too narrow. */
    singleLine?: boolean;
    /** The items, in reading order. */
    children?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /**
     * Render a custom root element instead of a `div`, e.g. a `ul`.
     *
     * @example
     * ```tsx
     * <Inline render={<ul />}>…</Inline>
     * ```
     */
    render?: useRender.RenderProp<InlineOwnerState>;
}

/**
 * Lays out content in a row with an even gap from the layout spacing scale, wrapping onto the next line when the row gets too
 * narrow. Use it instead of custom styles for any horizontal row, e.g. buttons, chips, or a title with its meta.
 */
export const Inline = forwardRef<HTMLElement, InlineProps>(function Inline(
    { gap = "items", align = "center", justify = "start", singleLine = false, className, children, render, ...restProps },
    ref,
) {
    const ownerState: InlineOwnerState = { gap, align, justify, singleLine };

    return useRender({
        render,
        ref,
        state: ownerState,
        defaultTagName: "div",
        props: { ...restProps, className: clsx(styles.root, className), children },
    });
});
