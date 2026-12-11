import { clsx } from "clsx";
import { type ElementType, type ForwardedRef, forwardRef, type HTMLAttributes, type ReactNode, type RefAttributes, useState } from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { Icon } from "../icon/Icon";
import { IconButton } from "../iconButton/IconButton";
import { Menu } from "../menu/Menu";
import { MenuRadioGroup } from "../menu/MenuRadioGroup";
import { MenuRadioItem } from "../menu/MenuRadioItem";
import styles from "./Pagination.module.scss";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type PaginationOwnerState = {
    page: number;
    /** `undefined` without `total`. */
    pageCount: number | undefined;
};

export interface PaginationLabels {
    /** The accessible name of the navigation. */
    navigation: string;
    /** Shown before the page-size picker. */
    pageSize: string;
    /** The visible range of entries, e.g. "1–10 of 47". */
    range: (from: number, to: number, total: number) => string;
    /** The visible range of entries without `total`, e.g. "26–50". */
    rangeWithoutTotal: (from: number, to: number) => string;
    /** The accessible name of the "previous page" button. */
    previous: string;
    /** The accessible name of the "next page" button. */
    next: string;
    /** The accessible name of a page button. */
    page: (page: number) => string;
}

export const defaultPaginationLabels: PaginationLabels = {
    navigation: "Pagination",
    pageSize: "Per page",
    range: (from, to, total) => `${from}–${to} of ${total}`,
    rangeWithoutTotal: (from, to) => `${from}–${to}`,
    previous: "Previous page",
    next: "Next page",
    page: (page) => `Page ${page}`,
};

export interface PaginationSlots<PageSize extends ElementType, Range extends ElementType, Pages extends ElementType> {
    /**
     * Element for the `pageSize` slot.
     *
     * @defaultValue `div`
     */
    pageSize?: PageSize;
    /**
     * Element for the `range` slot.
     *
     * @defaultValue `span`
     */
    range?: Range;
    /**
     * Element for the `pages` slot.
     *
     * @defaultValue `div`
     */
    pages?: Pages;
}

export interface PaginationSlotProps<PageSize extends ElementType = "div", Range extends ElementType = "span", Pages extends ElementType = "div"> {
    /** Props for the `pageSize` slot, the "per page" label and picker. */
    pageSize?: SlotPropsValue<PaginationOwnerState, PageSize>;
    /** Props for the `range` slot, the visible range of entries. */
    range?: SlotPropsValue<PaginationOwnerState, Range>;
    /** Props for the `pages` slot, the page buttons with previous and next. */
    pages?: SlotPropsValue<PaginationOwnerState, Pages>;
}

interface PaginationBaseProps<PageSize extends ElementType, Range extends ElementType, Pages extends ElementType> extends Omit<
    HTMLAttributes<HTMLElement>,
    "className" | "children"
> {
    /** The current page, starting at 1. */
    page: number;
    /** Entries per page. */
    pageSize: number;
    /** Called with the new page. */
    onPageChange: (page: number) => void;
    /**
     * Called with the new page size. Shows the "per page" picker; go back to page 1 when it changes, since the current page may no
     * longer exist.
     */
    onPageSizeChange?: (pageSize: number) => void;
    /**
     * The choices of the "per page" picker.
     *
     * @defaultValue `[10, 25, 50, 100]`
     */
    pageSizeOptions?: number[];
    /** Texts for translation; missing keys fall back to `defaultPaginationLabels`. */
    labels?: Partial<PaginationLabels>;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: PaginationSlots<PageSize, Range, Pages>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: PaginationSlotProps<PageSize, Range, Pages>;
}

export interface PaginationKnownTotalProps<
    PageSize extends ElementType = "div",
    Range extends ElementType = "span",
    Pages extends ElementType = "div",
> extends PaginationBaseProps<PageSize, Range, Pages> {
    /** The number of all entries. */
    total: number;
    hasNextPage?: never;
    pageEntryCount?: never;
}

/** For a server that only says whether there is a next page. */
export interface PaginationUnknownTotalProps<
    PageSize extends ElementType = "div",
    Range extends ElementType = "span",
    Pages extends ElementType = "div",
> extends PaginationBaseProps<PageSize, Range, Pages> {
    total?: undefined;
    /** Enables the "next page" button. Set it to `false` while a page loads. */
    hasNextPage: boolean;
    /** The number of entries on the current page. Without it, the range is hidden. */
    pageEntryCount?: number;
}

export type PaginationProps<PageSize extends ElementType = "div", Range extends ElementType = "span", Pages extends ElementType = "div"> =
    PaginationKnownTotalProps<PageSize, Range, Pages> | PaginationUnknownTotalProps<PageSize, Range, Pages>;

type PageItem = number | "gap-start" | "gap-end";

function getPageItems(page: number, pageCount: number): PageItem[] {
    const pages = new Set([1, pageCount, page - 1, page, page + 1].filter((item) => item >= 1 && item <= pageCount));
    // Fill a gap of one page instead of showing an ellipsis for it
    if (pages.has(3) && !pages.has(2)) {
        pages.add(2);
    }
    if (pages.has(pageCount - 2) && !pages.has(pageCount - 1)) {
        pages.add(pageCount - 1);
    }
    const sorted = [...pages].sort((a, b) => a - b);
    const items: PageItem[] = [];
    let previous: number | undefined;
    for (const item of sorted) {
        if (previous != null && item - previous > 1) {
            items.push(item < page ? "gap-start" : "gap-end");
        }
        items.push(item);
        previous = item;
    }
    return items;
}

const ellipsis = "…";
const defaultPageSizeOptions = [10, 25, 50, 100];

/**
 * Pages through a long list, with an adjustable number of entries per page.
 */
export const Pagination: <PageSize extends ElementType = "div", Range extends ElementType = "span", Pages extends ElementType = "div">(
    props: PaginationProps<PageSize, Range, Pages> & RefAttributes<HTMLElement>,
) => ReactNode = forwardRef(function Pagination<
    PageSize extends ElementType = "div",
    Range extends ElementType = "span",
    Pages extends ElementType = "div",
>(
    {
        page,
        pageSize,
        total,
        hasNextPage,
        pageEntryCount,
        onPageChange,
        onPageSizeChange,
        pageSizeOptions = defaultPageSizeOptions,
        labels: labelsProp,
        className,
        slots,
        slotProps,
        ...restProps
    }: PaginationProps<PageSize, Range, Pages>,
    ref: ForwardedRef<HTMLElement>,
) {
    const labels = { ...defaultPaginationLabels, ...labelsProp };
    const pageCount = total != null ? Math.max(1, Math.ceil(total / pageSize)) : undefined;
    const ownerState: PaginationOwnerState = { page, pageCount };
    const [pageSizeMenuOpen, setPageSizeMenuOpen] = useState(false);

    const from = total === 0 || pageEntryCount === 0 ? 0 : (page - 1) * pageSize + 1;
    const to = total != null ? Math.min(page * pageSize, total) : Math.max(0, from + (pageEntryCount ?? pageSize) - 1);

    const PageSizeSlot: ElementType = slots?.pageSize ?? "div";
    const RangeSlot: ElementType = slots?.range ?? "span";
    const PagesSlot: ElementType = slots?.pages ?? "div";

    const pageSizeProps = resolveSlotProps<PaginationOwnerState, PageSize, "div">({
        ownProps: { className: styles.pageSize },
        slotProps: slotProps?.pageSize,
        ownerState,
    });
    const rangeProps = resolveSlotProps<PaginationOwnerState, Range, "span">({
        ownProps: { className: clsx(styles.range, total == null && pageEntryCount == null && styles.rangeUnknown) },
        slotProps: slotProps?.range,
        ownerState,
    });
    const pagesProps = resolveSlotProps<PaginationOwnerState, Pages, "div">({
        ownProps: { className: styles.pages },
        slotProps: slotProps?.pages,
        ownerState,
    });

    return (
        <nav
            {...restProps}
            ref={ref}
            aria-label={restProps["aria-label"] ?? labels.navigation}
            data-page={ownerState.page}
            data-pagecount={ownerState.pageCount}
            className={clsx(styles.root, className)}
        >
            {onPageSizeChange != null && (
                <PageSizeSlot {...pageSizeProps}>
                    <span aria-hidden>{labels.pageSize}</span>
                    <Menu
                        open={pageSizeMenuOpen}
                        onOpenChange={setPageSizeMenuOpen}
                        placement="top-start"
                        trigger={
                            <button type="button" className={styles.pageSizeTrigger} aria-label={`${labels.pageSize}: ${pageSize}`}>
                                {pageSize}
                                <Icon name="chevron-down" />
                            </button>
                        }
                    >
                        <MenuRadioGroup value={String(pageSize)} onChange={(value) => onPageSizeChange(Number(value))}>
                            {pageSizeOptions.map((option) => (
                                <MenuRadioItem key={option} value={String(option)} label={String(option)} />
                            ))}
                        </MenuRadioGroup>
                    </Menu>
                </PageSizeSlot>
            )}
            <RangeSlot {...rangeProps}>{total != null ? labels.range(from, to, total) : labels.rangeWithoutTotal(from, to)}</RangeSlot>
            <PagesSlot {...pagesProps}>
                <IconButton
                    variant="text"
                    color="secondary"
                    size="small"
                    aria-label={labels.previous}
                    disabled={page <= 1}
                    onClick={() => onPageChange(page - 1)}
                >
                    <Icon name="chevron-left" />
                </IconButton>
                {(pageCount != null ? getPageItems(page, pageCount) : []).map((item) =>
                    typeof item === "number" ? (
                        <button
                            key={item}
                            type="button"
                            className={styles.page}
                            aria-label={labels.page(item)}
                            aria-current={item === page ? "page" : undefined}
                            onClick={item === page ? undefined : () => onPageChange(item)}
                        >
                            {item}
                        </button>
                    ) : (
                        <span key={item} className={styles.gap} aria-hidden>
                            {ellipsis}
                        </span>
                    ),
                )}
                <IconButton
                    variant="text"
                    color="secondary"
                    size="small"
                    aria-label={labels.next}
                    disabled={pageCount != null ? page >= pageCount : hasNextPage !== true}
                    focusableWhenDisabled={pageCount == null}
                    onClick={() => onPageChange(page + 1)}
                >
                    <Icon name="chevron-right" />
                </IconButton>
            </PagesSlot>
        </nav>
    );
});
