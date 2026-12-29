import { useRender } from "@base-ui/react/use-render";
import { clsx } from "clsx";
import { type ElementType, type ForwardedRef, forwardRef, type HTMLAttributes, type ReactNode, type RefAttributes } from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import styles from "./HoverActions.module.scss";

export type HoverActionsPlacement = "end" | "top-end";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type HoverActionsOwnerState = {
    placement: HoverActionsPlacement;
};

export interface HoverActionsSlots<Actions extends ElementType = "div"> {
    /**
     * Element for the `actions` slot.
     *
     * @defaultValue `div`
     */
    actions?: Actions;
}

export interface HoverActionsSlotProps<Actions extends ElementType = "div"> {
    /** Props for the `actions` slot, the group that holds the actions. */
    actions?: SlotPropsValue<HoverActionsOwnerState, Actions>;
}

export interface HoverActionsProps<Actions extends ElementType = "div"> extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children"> {
    /** The actions, usually small `IconButton`s with the `text` variant, e.g. edit and delete. */
    actions: ReactNode;
    /** The content the actions belong to, e.g. a list item, a card, or an image. */
    children: ReactNode;
    /**
     * Where the actions show: `end` centered at the end of the content, for rows and list items; `top-end` in the top end corner,
     * for cards and images.
     *
     * @defaultValue `"end"`
     */
    placement?: HoverActionsPlacement;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: HoverActionsSlots<Actions>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: HoverActionsSlotProps<Actions>;
    /**
     * Render a custom root element, e.g. the list item that should be the area that shows the actions on hover.
     *
     * @example
     * ```tsx
     * <HoverActions actions={actions} render={<li />}>Careers</HoverActions>
     * ```
     */
    render?: useRender.RenderProp<HoverActionsOwnerState>;
}

/**
 * Shows actions over content while the pointer is over it or the focus is inside it, e.g. edit and delete on an entry of a list.
 * The actions stay in the tab order, and on devices without hover they are always visible.
 */
export const HoverActions: <Actions extends ElementType = "div">(props: HoverActionsProps<Actions> & RefAttributes<HTMLDivElement>) => ReactNode =
    forwardRef(function HoverActions<Actions extends ElementType = "div">(
        { actions, children, placement = "end", className, slots, slotProps, render, ...restProps }: HoverActionsProps<Actions>,
        ref: ForwardedRef<HTMLDivElement>,
    ) {
        const ownerState: HoverActionsOwnerState = { placement };

        const ActionsSlot: ElementType = slots?.actions ?? "div";

        const actionsProps = resolveSlotProps<HoverActionsOwnerState, Actions, "div">({
            ownProps: { className: styles.actions },
            slotProps: slotProps?.actions,
            ownerState,
        });

        return useRender({
            ref,
            render,
            state: ownerState,
            defaultTagName: "div",
            props: {
                ...restProps,
                className: clsx(styles.root, className),
                children: (
                    <>
                        {children}
                        <ActionsSlot {...actionsProps}>{actions}</ActionsSlot>
                    </>
                ),
            },
        });
    });
