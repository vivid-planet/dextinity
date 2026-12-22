"use client";

import { useRender } from "@base-ui/react/use-render";
import { clsx } from "clsx";
import { type AnchorHTMLAttributes, forwardRef, type MouseEvent, type ReactNode } from "react";

import styles from "./TableRowLink.module.scss";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type TableRowLinkOwnerState = Record<string, never>;

export interface TableRowLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "className" | "children"> {
    /** The page of the row's item. */
    href?: string;
    /** Called when the row is clicked, e.g. to navigate with a client-side router. */
    onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
    /** The link text, usually the item's title. */
    children: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /**
     * Render a custom root element, e.g. the router's link component, instead of an anchor.
     *
     * @example
     * ```tsx
     * <TableRowLink render={<RouterLink to={`/job-ads/${jobAd.id}`} />}>{jobAd.title}</TableRowLink>
     * ```
     */
    render?: useRender.RenderProp<TableRowLinkOwnerState>;
}

/**
 * Opens the row's item. A click anywhere in the row follows the link. Use one per row, and do not position an element between the
 * cell and the link, e.g. with `position: relative`.
 */
export const TableRowLink = forwardRef<HTMLAnchorElement, TableRowLinkProps>(function TableRowLink(
    { children, className, render, ...restProps },
    ref,
) {
    const ownerState: TableRowLinkOwnerState = {};

    return useRender({
        ref,
        render,
        state: ownerState,
        defaultTagName: "a",
        props: { ...restProps, className: clsx(styles.root, className), children },
    });
});
