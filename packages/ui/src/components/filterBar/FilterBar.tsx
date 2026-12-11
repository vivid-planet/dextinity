import { clsx } from "clsx";
import {
    type ChangeEvent,
    type ComponentPropsWithRef,
    type ElementType,
    type ForwardedRef,
    forwardRef,
    type HTMLAttributes,
    type JSXElementConstructor,
    type KeyboardEvent,
    type ReactNode,
    type RefAttributes,
    useRef,
} from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { Icon } from "../icon/Icon";
import { useKeyboardShortcut } from "../keyboardShortcut/useKeyboardShortcut";
import styles from "./FilterBar.module.scss";

type InputElement = "input" | JSXElementConstructor<ComponentPropsWithRef<"input">>;

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type FilterBarOwnerState = {
    searching: boolean;
};

export interface FilterBarLabels {
    /** The accessible name of the search field. */
    search: string;
    /** Placeholder of the search field. */
    searchPlaceholder: string;
    /** The accessible name of the group of filters. */
    filters: string;
    /** The number of results, e.g. "7 results". */
    resultCount: (count: number) => string;
}

const defaultLabels: FilterBarLabels = {
    search: "Search",
    searchPlaceholder: "Search",
    filters: "Filters",
    resultCount: (count) => (count === 1 ? "1 result" : `${count} results`),
};

interface FilterBarSlots<
    Start extends ElementType,
    Search extends ElementType,
    Input extends InputElement,
    Filters extends ElementType,
    Count extends ElementType,
    Actions extends ElementType,
> {
    /**
     * Element for the `start` slot.
     *
     * @defaultValue `div`
     */
    start?: Start;
    /**
     * Element for the `search` slot.
     *
     * @defaultValue `label`
     */
    search?: Search;
    /**
     * Element for the `input` slot.
     *
     * @defaultValue `input`
     */
    input?: Input;
    /**
     * Element for the `filters` slot.
     *
     * @defaultValue `div`
     */
    filters?: Filters;
    /**
     * Element for the `count` slot.
     *
     * @defaultValue `span`
     */
    count?: Count;
    /**
     * Element for the `actions` slot.
     *
     * @defaultValue `div`
     */
    actions?: Actions;
}

export interface FilterBarSlotProps<
    Start extends ElementType = "div",
    Search extends ElementType = "label",
    Input extends InputElement = "input",
    Filters extends ElementType = "div",
    Count extends ElementType = "span",
    Actions extends ElementType = "div",
> {
    /** Props for the `start` slot, the box around `start`. */
    start?: SlotPropsValue<FilterBarOwnerState, Start>;
    /** Props for the `search` slot, the box around the search input. */
    search?: SlotPropsValue<FilterBarOwnerState, Search>;
    /** Props for the `input` slot, the search input. */
    input?: SlotPropsValue<FilterBarOwnerState, Input>;
    /** Props for the `filters` slot, the group around `children`. */
    filters?: SlotPropsValue<FilterBarOwnerState, Filters>;
    /** Props for the `count` slot. */
    count?: SlotPropsValue<FilterBarOwnerState, Count>;
    /** Props for the `actions` slot. */
    actions?: SlotPropsValue<FilterBarOwnerState, Actions>;
}

export interface FilterBarProps<
    Start extends ElementType = "div",
    Search extends ElementType = "label",
    Input extends InputElement = "input",
    Filters extends ElementType = "div",
    Count extends ElementType = "span",
    Actions extends ElementType = "div",
> extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children"> {
    /** The search text; filters as it is typed. */
    searchValue: string;
    /** Called with the new search text; with `""` when Escape clears it. */
    onSearchChange: (value: string) => void;
    /** Before the search, e.g. a `Checkbox` that marks all items. */
    start?: ReactNode;
    /** Shows the number of results after the filters, announced to screen readers as it changes. */
    resultCount?: number;
    /** Actions at the end, e.g. "Export". */
    actions?: ReactNode;
    /**
     * The shortcut that moves focus into the search, or `false` for none.
     *
     * @defaultValue `"/"`
     */
    searchKeyboardShortcut?: string | false;
    /** Texts; English defaults. */
    labels?: Partial<FilterBarLabels>;
    /** The filters, usually a `FilterChip` per status, a "More filters" menu, and a chip per active filter. */
    children?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: FilterBarSlots<Start, Search, Input, Filters, Count, Actions>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: FilterBarSlotProps<Start, Search, Input, Filters, Count, Actions>;
}

/**
 * Narrows a list: a search field, filters that apply right away, and the number of results. `/` jumps into the search, Escape
 * clears it.
 */
export const FilterBar: <
    Start extends ElementType = "div",
    Search extends ElementType = "label",
    Input extends InputElement = "input",
    Filters extends ElementType = "div",
    Count extends ElementType = "span",
    Actions extends ElementType = "div",
>(
    props: FilterBarProps<Start, Search, Input, Filters, Count, Actions> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function FilterBar<
    Start extends ElementType = "div",
    Search extends ElementType = "label",
    Input extends InputElement = "input",
    Filters extends ElementType = "div",
    Count extends ElementType = "span",
    Actions extends ElementType = "div",
>(
    {
        searchValue,
        onSearchChange,
        start,
        children,
        resultCount,
        actions,
        searchKeyboardShortcut = "/",
        labels: labelsProp,
        className,
        slots,
        slotProps,
        ...restProps
    }: FilterBarProps<Start, Search, Input, Filters, Count, Actions>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const ownerState: FilterBarOwnerState = { searching: searchValue !== "" };
    const labels = { ...defaultLabels, ...labelsProp };
    const inputRef = useRef<HTMLInputElement>(null);

    useKeyboardShortcut(searchKeyboardShortcut === false ? "" : searchKeyboardShortcut, () => inputRef.current?.focus(), {
        enabled: searchKeyboardShortcut !== false,
    });

    const StartSlot: ElementType = slots?.start ?? "div";
    const SearchSlot: ElementType = slots?.search ?? "label";
    const InputSlot: ElementType = slots?.input ?? "input";
    const FiltersSlot: ElementType = slots?.filters ?? "div";
    const CountSlot: ElementType = slots?.count ?? "span";
    const ActionsSlot: ElementType = slots?.actions ?? "div";

    const startProps = resolveSlotProps<FilterBarOwnerState, Start, "div">({
        ownProps: { className: styles.start },
        slotProps: slotProps?.start,
        ownerState,
    });
    const searchProps = resolveSlotProps<FilterBarOwnerState, Search, "label">({
        ownProps: { className: styles.search },
        slotProps: slotProps?.search,
        ownerState,
    });
    const inputProps = resolveSlotProps<FilterBarOwnerState, Input, "input">({
        ownProps: {
            ref: inputRef,
            className: styles.input,
            type: "search",
            autoComplete: "off",
            "aria-label": labels.search,
            placeholder: labels.searchPlaceholder,
            value: searchValue,
            onChange: (event: ChangeEvent<HTMLInputElement>) => onSearchChange(event.target.value),
            onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
                if (event.key === "Escape" && searchValue !== "") {
                    event.preventDefault();
                    onSearchChange("");
                }
            },
        },
        slotProps: slotProps?.input,
        ownerState,
    });
    const filtersProps = resolveSlotProps<FilterBarOwnerState, Filters, "div">({
        ownProps: { className: styles.filters, role: "group", "aria-label": labels.filters },
        slotProps: slotProps?.filters,
        ownerState,
    });
    const countProps = resolveSlotProps<FilterBarOwnerState, Count, "span">({
        ownProps: { className: styles.count, role: "status" },
        slotProps: slotProps?.count,
        ownerState,
    });
    const actionsProps = resolveSlotProps<FilterBarOwnerState, Actions, "div">({
        ownProps: { className: styles.actions },
        slotProps: slotProps?.actions,
        ownerState,
    });

    return (
        <div role="search" {...restProps} ref={ref} data-searching={ownerState.searching ? "" : undefined} className={clsx(styles.root, className)}>
            {start != null && <StartSlot {...startProps}>{start}</StartSlot>}
            <SearchSlot {...searchProps}>
                <Icon name="search" />
                <InputSlot {...inputProps} />
            </SearchSlot>
            {children != null && <FiltersSlot {...filtersProps}>{children}</FiltersSlot>}
            {resultCount != null && <CountSlot {...countProps}>{labels.resultCount(resultCount)}</CountSlot>}
            {actions != null && <ActionsSlot {...actionsProps}>{actions}</ActionsSlot>}
        </div>
    );
});
