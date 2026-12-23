import { Toolbar } from "@base-ui/react/toolbar";
import { clsx } from "clsx";
import {
    type ComponentPropsWithRef,
    type ElementType,
    type ForwardedRef,
    forwardRef,
    Fragment,
    type HTMLAttributes,
    type JSXElementConstructor,
    type KeyboardEvent,
    type ReactNode,
    type RefAttributes,
    useId,
    useState,
} from "react";
import { createPortal } from "react-dom";

import type { ThemeDensity } from "../../theme/types";
import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { useThemePortalContainer } from "../../utils/themePortalContainer";
import { useAppShellContext } from "../appShell/appShellContext";
import { Icon } from "../icon/Icon";
import { Menu } from "../menu/Menu";
import { Theme, type ThemeProps } from "../theme/Theme";
import { Tooltip } from "../tooltip/Tooltip";
import styles from "./BulkActionBar.module.scss";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type BulkActionBarOwnerState = {
    open: boolean;
};

interface BulkActionBarActionBase {
    /** The visible name of the action. */
    label: string;
    /** An icon before the label, e.g. `<Icon name="archive" />`. */
    icon?: ReactNode;
    /**
     * `error` for destructive actions such as "Delete".
     *
     * @defaultValue `"default"`
     */
    color?: "default" | "error";
    /** Prevents running the action, e.g. when it doesn't apply to every selected item. */
    disabled?: boolean;
    /**
     * Why the action is disabled, e.g. "Select the subpages too to delete a page". Shown in a tooltip and read with the button, so
     * people know what to change instead of guessing.
     */
    disabledReason?: string;
}

/**
 * An action of a `BulkActionBar` that runs on click.
 */
export interface BulkActionBarButtonAction extends BulkActionBarActionBase {
    /** Runs the action on the selected items. */
    onClick: () => void;
    menu?: never;
}

/**
 * An action of a `BulkActionBar` that opens a menu, e.g. "Move to" with the folders to choose from.
 */
export interface BulkActionBarMenuAction extends BulkActionBarActionBase {
    /** The menu's content, e.g. `MenuItem`s, `MenuSeparator`s, and `MenuSubmenu`s. */
    menu: ReactNode;
    /** Whether the menu is open. */
    open: boolean;
    /** Called with the new open state, e.g. when the button is clicked or an item is chosen. */
    onOpenChange: (open: boolean) => void;
    onClick?: never;
}

/**
 * An action of a `BulkActionBar`: a button, or a button that opens a menu.
 */
export type BulkActionBarAction = BulkActionBarButtonAction | BulkActionBarMenuAction;

const densities: ThemeDensity[] = ["comfortable", "standard", "compact"];

function isThemeDensity(value: string | undefined): value is ThemeDensity {
    return densities.some((density) => density === value);
}

function readThemeSettings(theme: HTMLElement): ThemeProps {
    const { dextinityColorScheme, dextinityBrand, dextinityDensity } = theme.dataset;
    return { colorScheme: dextinityColorScheme, brand: dextinityBrand, density: isThemeDensity(dextinityDensity) ? dextinityDensity : undefined };
}

export interface BulkActionBarLabels {
    /** The number of selected items, e.g. "3 selected". */
    count: (count: number) => string;
    /** The accessible name and tooltip of the button that clears the selection. */
    clear: string;
    /** The accessible name of the bar. */
    toolbar: string;
}

export const defaultBulkActionBarLabels: BulkActionBarLabels = {
    count: (count) => `${count} selected`,
    clear: "Clear selection",
    toolbar: "Bulk actions",
};

type BulkActionBarButtonElement = JSXElementConstructor<ComponentPropsWithRef<typeof Toolbar.Button>>;

export interface BulkActionBarSlots<
    Count extends ElementType = "span",
    Action extends BulkActionBarButtonElement = typeof Toolbar.Button,
    Clear extends BulkActionBarButtonElement = typeof Toolbar.Button,
> {
    /**
     * Element for the `count` slot.
     *
     * @defaultValue `span`
     */
    count?: Count;
    /**
     * Element for the `action` slot.
     *
     * @defaultValue base-ui `Toolbar.Button`
     */
    action?: Action;
    /**
     * Element for the `clear` slot.
     *
     * @defaultValue base-ui `Toolbar.Button`
     */
    clear?: Clear;
}

export interface BulkActionBarSlotProps<
    Count extends ElementType = "span",
    Action extends BulkActionBarButtonElement = typeof Toolbar.Button,
    Clear extends BulkActionBarButtonElement = typeof Toolbar.Button,
> {
    /** Props for the `count` slot, the number of selected items. */
    count?: SlotPropsValue<BulkActionBarOwnerState, Count>;
    /** Props for each `action` slot, the buttons of the actions, including the ones that open a menu. */
    action?: SlotPropsValue<BulkActionBarOwnerState, Action>;
    /** Props for the `clear` slot, the button that clears the selection. */
    clear?: SlotPropsValue<BulkActionBarOwnerState, Clear>;
}

export interface BulkActionBarProps<
    Count extends ElementType = "span",
    Action extends BulkActionBarButtonElement = typeof Toolbar.Button,
    Clear extends BulkActionBarButtonElement = typeof Toolbar.Button,
> extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children"> {
    /** The number of selected items. The bar shows while it is greater than 0. */
    count: number;
    /** The actions that apply to all selected items. */
    actions: BulkActionBarAction[];
    /** Clears the selection; also called on Escape. */
    onClear: () => void;
    /** Texts for translation; missing keys fall back to `defaultBulkActionBarLabels`. */
    labels?: Partial<BulkActionBarLabels>;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: BulkActionBarSlots<Count, Action, Clear>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: BulkActionBarSlotProps<Count, Action, Clear>;
}

/**
 * Appears while items are selected, with their number and the actions that apply to all of them. It floats at the bottom of the
 * window, centered over the page, so it stays in reach however far the list scrolls. Render it anywhere inside the `AppShell`, which
 * keeps its place.
 */
export const BulkActionBar: <
    Count extends ElementType = "span",
    Action extends BulkActionBarButtonElement = typeof Toolbar.Button,
    Clear extends BulkActionBarButtonElement = typeof Toolbar.Button,
>(
    props: BulkActionBarProps<Count, Action, Clear> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function BulkActionBar<
    Count extends ElementType = "span",
    Action extends BulkActionBarButtonElement = typeof Toolbar.Button,
    Clear extends BulkActionBarButtonElement = typeof Toolbar.Button,
>(
    { count, actions, onClear, labels: labelsProp, className, slots, slotProps, onKeyDown, ...restProps }: BulkActionBarProps<Count, Action, Clear>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const shell = useAppShellContext();
    if (shell == null) {
        throw new Error("`BulkActionBar` needs an `AppShell` around it, which keeps its place at the bottom of the window.");
    }
    const labels = { ...defaultBulkActionBarLabels, ...labelsProp };
    const { anchorRef, container: sectionTheme } = useThemePortalContainer<HTMLSpanElement>();
    const reasonIdPrefix = useId();
    const ownerState: BulkActionBarOwnerState = { open: count > 0 };
    // Keeps showing the last count while the bar fades out after the selection was cleared
    const [shownCount, setShownCount] = useState(count);
    if (count > 0 && count !== shownCount) {
        setShownCount(count);
    }

    const CountSlot: ElementType = slots?.count ?? "span";
    const ActionSlot: ElementType = slots?.action ?? Toolbar.Button;
    const ClearSlot: ElementType = slots?.clear ?? Toolbar.Button;

    const countProps = resolveSlotProps<BulkActionBarOwnerState, Count, "span">({
        ownProps: { className: styles.count, role: "status" },
        slotProps: slotProps?.count,
        ownerState,
    });
    const clearProps = resolveSlotProps<BulkActionBarOwnerState, Clear, typeof Toolbar.Button>({
        ownProps: { className: styles.clear, "aria-label": labels.clear, onClick: onClear },
        slotProps: slotProps?.clear,
        ownerState,
    });

    const bar = (
        <Toolbar.Root
            {...restProps}
            ref={ref}
            aria-label={restProps["aria-label"] ?? labels.toolbar}
            data-open={ownerState.open ? "" : undefined}
            inert={!ownerState.open}
            className={clsx(styles.root, className)}
            onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
                onKeyDown?.(event);
                // An action's menu is portaled elsewhere in the document; Escape there only closes the menu
                const isInBar = event.target instanceof Node && event.currentTarget.contains(event.target);
                if (event.key === "Escape" && !event.defaultPrevented && isInBar) {
                    event.preventDefault();
                    onClear();
                }
            }}
        >
            <CountSlot {...countProps}>{labels.count(shownCount)}</CountSlot>
            {actions.map((action, index) => {
                const actionProps = resolveSlotProps<BulkActionBarOwnerState, Action, typeof Toolbar.Button>({
                    ownProps: {
                        className: styles.action,
                        disabled: action.disabled,
                        onClick: action.onClick,
                        "aria-haspopup": action.menu != null ? "menu" : undefined,
                    },
                    slotProps: slotProps?.action,
                    ownerState,
                });
                const disabledReason = action.disabled === true ? action.disabledReason : undefined;
                const reasonId = `${reasonIdPrefix}-${index}`;
                const button = (
                    <ActionSlot
                        key={action.label}
                        data-color={action.color ?? "default"}
                        aria-describedby={disabledReason != null ? reasonId : undefined}
                        {...actionProps}
                    >
                        {action.icon != null && (
                            <span className={styles.actionIcon} aria-hidden>
                                {action.icon}
                            </span>
                        )}
                        {action.label}
                        {action.menu != null && (
                            <span className={styles.actionIcon} data-menu-indicator="" aria-hidden>
                                <Icon name="chevron-up" />
                            </span>
                        )}
                    </ActionSlot>
                );
                if (action.menu != null && action.disabled !== true) {
                    return (
                        <Menu key={action.label} open={action.open} onOpenChange={action.onOpenChange} placement="top-start" trigger={button}>
                            {action.menu}
                        </Menu>
                    );
                }
                return disabledReason != null ? (
                    <Fragment key={action.label}>
                        <Tooltip content={disabledReason}>{button}</Tooltip>
                        <span id={reasonId} hidden>
                            {disabledReason}
                        </span>
                    </Fragment>
                ) : (
                    button
                );
            })}
            <Tooltip content={labels.clear}>
                <ClearSlot {...clearProps}>
                    <Icon name="close" />
                </ClearSlot>
            </Tooltip>
        </Toolbar.Root>
    );

    return (
        <>
            <span ref={anchorRef} hidden />
            {shell.bulkActionBarSlot != null &&
                createPortal(
                    sectionTheme != null ? (
                        <Theme {...readThemeSettings(sectionTheme)} className={styles.sectionTheme}>
                            {bar}
                        </Theme>
                    ) : (
                        bar
                    ),
                    shell.bulkActionBarSlot,
                )}
        </>
    );
});
