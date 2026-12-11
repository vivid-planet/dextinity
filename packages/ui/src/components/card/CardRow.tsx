import { useRender } from "@base-ui/react/use-render";
import { clsx } from "clsx";
import { type AnchorHTMLAttributes, type ElementType, type ForwardedRef, forwardRef, type ReactNode, type RefAttributes } from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { Icon } from "../icon/Icon";
import styles from "./CardRow.module.scss";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type CardRowOwnerState = Record<string, never>;

export interface CardRowSlots<
    Text extends ElementType = "span",
    Title extends ElementType = "span",
    Subtitle extends ElementType = "span",
    End extends ElementType = "span",
    Arrow extends ElementType = "span",
> {
    /**
     * Element for the `text` slot.
     *
     * @defaultValue `span`
     */
    text?: Text;
    /**
     * Element for the `title` slot.
     *
     * @defaultValue `span`
     */
    title?: Title;
    /**
     * Element for the `subtitle` slot.
     *
     * @defaultValue `span`
     */
    subtitle?: Subtitle;
    /**
     * Element for the `end` slot.
     *
     * @defaultValue `span`
     */
    end?: End;
    /**
     * Element for the `arrow` slot.
     *
     * @defaultValue `span`
     */
    arrow?: Arrow;
}

export interface CardRowSlotProps<
    Text extends ElementType = "span",
    Title extends ElementType = "span",
    Subtitle extends ElementType = "span",
    End extends ElementType = "span",
    Arrow extends ElementType = "span",
> {
    /** Props for the `text` slot, which holds the title and the subtitle. */
    text?: SlotPropsValue<CardRowOwnerState, Text>;
    /** Props for the `title` slot. */
    title?: SlotPropsValue<CardRowOwnerState, Title>;
    /** Props for the `subtitle` slot. */
    subtitle?: SlotPropsValue<CardRowOwnerState, Subtitle>;
    /** Props for the `end` slot. */
    end?: SlotPropsValue<CardRowOwnerState, End>;
    /** Props for the `arrow` slot. */
    arrow?: SlotPropsValue<CardRowOwnerState, Arrow>;
}

export interface CardRowProps<
    Text extends ElementType = "span",
    Title extends ElementType = "span",
    Subtitle extends ElementType = "span",
    End extends ElementType = "span",
    Arrow extends ElementType = "span",
> extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "className" | "title" | "children"> {
    /** What the row leads to, e.g. the name of a page. */
    title: ReactNode;
    /** A line under the title, e.g. the path or the context of a warning. */
    subtitle?: ReactNode;
    /** Shown before the arrow, e.g. a status, an avatar, or a time. */
    end?: ReactNode;
    /** The destination. */
    href?: string;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: CardRowSlots<Text, Title, Subtitle, End, Arrow>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: CardRowSlotProps<Text, Title, Subtitle, End, Arrow>;
    /**
     * Render a custom root element, e.g. the router's link component, instead of an anchor.
     *
     * @example
     * ```tsx
     * <CardRow title="Open positions" render={<RouterLink to="/pages/open-positions" />} />
     * ```
     */
    render?: useRender.RenderProp<CardRowOwnerState>;
}

/**
 * One entry in a card that leads to its full view, e.g. a recently edited page or a warning.
 */
export const CardRow: <
    Text extends ElementType = "span",
    Title extends ElementType = "span",
    Subtitle extends ElementType = "span",
    End extends ElementType = "span",
    Arrow extends ElementType = "span",
>(
    props: CardRowProps<Text, Title, Subtitle, End, Arrow> & RefAttributes<HTMLAnchorElement>,
) => ReactNode = forwardRef(function CardRow<
    Text extends ElementType = "span",
    Title extends ElementType = "span",
    Subtitle extends ElementType = "span",
    End extends ElementType = "span",
    Arrow extends ElementType = "span",
>(
    { title, subtitle, end, className, slots, slotProps, render, ...restProps }: CardRowProps<Text, Title, Subtitle, End, Arrow>,
    ref: ForwardedRef<HTMLAnchorElement>,
) {
    const ownerState: CardRowOwnerState = {};

    const TextSlot: ElementType = slots?.text ?? "span";
    const TitleSlot: ElementType = slots?.title ?? "span";
    const SubtitleSlot: ElementType = slots?.subtitle ?? "span";
    const EndSlot: ElementType = slots?.end ?? "span";
    const ArrowSlot: ElementType = slots?.arrow ?? "span";

    const textProps = resolveSlotProps<CardRowOwnerState, Text, "span">({
        ownProps: { className: styles.text },
        slotProps: slotProps?.text,
        ownerState,
    });
    const titleProps = resolveSlotProps<CardRowOwnerState, Title, "span">({
        ownProps: { className: styles.title },
        slotProps: slotProps?.title,
        ownerState,
    });
    const subtitleProps = resolveSlotProps<CardRowOwnerState, Subtitle, "span">({
        ownProps: { className: styles.subtitle },
        slotProps: slotProps?.subtitle,
        ownerState,
    });
    const endProps = resolveSlotProps<CardRowOwnerState, End, "span">({
        ownProps: { className: styles.end },
        slotProps: slotProps?.end,
        ownerState,
    });
    const arrowProps = resolveSlotProps<CardRowOwnerState, Arrow, "span">({
        ownProps: { className: styles.arrow, "aria-hidden": true },
        slotProps: slotProps?.arrow,
        ownerState,
    });

    return useRender({
        ref,
        render,
        state: ownerState,
        defaultTagName: "a",
        props: {
            ...restProps,
            className: clsx(styles.root, className),
            children: (
                <>
                    <TextSlot {...textProps}>
                        <TitleSlot {...titleProps}>{title}</TitleSlot>
                        {subtitle != null && <SubtitleSlot {...subtitleProps}>{subtitle}</SubtitleSlot>}
                    </TextSlot>
                    {end != null && <EndSlot {...endProps}>{end}</EndSlot>}
                    <ArrowSlot {...arrowProps}>
                        <Icon name="arrow-right" size="small" />
                    </ArrowSlot>
                </>
            ),
        },
    });
});
