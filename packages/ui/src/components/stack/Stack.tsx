"use client";

import { useRender } from "@base-ui/react/use-render";
import { clsx } from "clsx";
import { forwardRef, type HTMLAttributes, type ReactNode } from "react";

import type { LayoutSpace } from "../../theme/types";
import styles from "./Stack.module.scss";

type StackAlign = "stretch" | "start" | "center" | "end";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type StackOwnerState = {
    gap: LayoutSpace;
    align: StackAlign;
};

export interface StackProps extends Omit<HTMLAttributes<HTMLElement>, "className" | "children"> {
    /**
     * The space between the items, a step of the layout spacing scale that follows the density: `related` for the parts of one
     * thing, `items` for siblings, `group` for the content of a card or panel, `fields` for form fields, `block` for cards and
     * panels, `section` for the sections of a page.
     *
     * @defaultValue `"group"`
     */
    gap?: LayoutSpace;
    /**
     * Where the items sit across the stack. `stretch` makes each item as wide as the stack.
     *
     * @defaultValue `"stretch"`
     */
    align?: StackAlign;
    /** The items, from top to bottom. */
    children?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /**
     * Render a custom root element instead of a `div`, e.g. a `section` or a `ul`.
     *
     * @example
     * ```tsx
     * <Stack render={<section />}>…</Stack>
     * ```
     */
    render?: useRender.RenderProp<StackOwnerState>;
}

/**
 * Lays out content from top to bottom with an even gap from the layout spacing scale. Use it instead of custom styles for any
 * vertical flow, e.g. the content of a card, the fields of a form, or the sections of a page.
 */
export const Stack = forwardRef<HTMLElement, StackProps>(function Stack(
    { gap = "group", align = "stretch", className, children, render, ...restProps },
    ref,
) {
    const ownerState: StackOwnerState = { gap, align };

    return useRender({
        render,
        ref,
        state: ownerState,
        defaultTagName: "div",
        props: { ...restProps, className: clsx(styles.root, className), children },
    });
});
