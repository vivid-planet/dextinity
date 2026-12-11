import { clsx } from "clsx";
import {
    type ComponentPropsWithRef,
    type ElementType,
    type ForwardedRef,
    forwardRef,
    type HTMLAttributes,
    type JSXElementConstructor,
    type MouseEvent,
    type ReactNode,
    type RefAttributes,
} from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { Icon } from "../icon/Icon";
import { Link, type LinkProps } from "../link/Link";
import styles from "./OverviewLayout.module.scss";

export interface OverviewLayoutBack {
    /** The visible link text, naming where the link leads, e.g. "All sites". */
    label: string;
    /** The destination. */
    href: string;
    /** Called when the link is chosen, e.g. to navigate with the router. */
    onClick?: () => void;
    /** Render the link as a custom element, e.g. the router's link component. */
    render?: LinkProps["render"];
}

type OverviewLayoutBackElement = ElementType<Pick<LinkProps, "startIcon" | "href" | "render" | "onClick" | "children">>;
type OverviewLayoutTitleElement = "h1" | "h2" | "h3" | "h4" | "h5" | "h6";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type OverviewLayoutOwnerState = {
    /** Whether the greeting has content on its end side, e.g. a clock. */
    aside: boolean;
};

export interface OverviewLayoutSlots<
    Hero extends ElementType = "header",
    Heading extends ElementType = "div",
    Label extends ElementType = "div",
    Back extends OverviewLayoutBackElement = JSXElementConstructor<LinkProps>,
    Title extends OverviewLayoutTitleElement = "h1",
    Summary extends ElementType = "p",
    Aside extends ElementType = "div",
    Cards extends ElementType = "div",
> {
    /**
     * Element for the `hero` slot.
     *
     * @defaultValue `header`
     */
    hero?: Hero;
    /**
     * Element for the `heading` slot.
     *
     * @defaultValue `div`
     */
    heading?: Heading;
    /**
     * Element for the `label` slot.
     *
     * @defaultValue `div`
     */
    label?: Label;
    /**
     * Element for the `back` slot.
     *
     * @defaultValue `Link`
     */
    back?: Back;
    /**
     * Element for the `title` slot.
     *
     * @defaultValue `h1`
     */
    title?: Title;
    /**
     * Element for the `summary` slot.
     *
     * @defaultValue `p`
     */
    summary?: Summary;
    /**
     * Element for the `aside` slot.
     *
     * @defaultValue `div`
     */
    aside?: Aside;
    /**
     * Element for the `cards` slot.
     *
     * @defaultValue `div`
     */
    cards?: Cards;
}

export interface OverviewLayoutSlotProps<
    Hero extends ElementType = "header",
    Heading extends ElementType = "div",
    Label extends ElementType = "div",
    Back extends OverviewLayoutBackElement = JSXElementConstructor<LinkProps>,
    Title extends OverviewLayoutTitleElement = "h1",
    Summary extends ElementType = "p",
    Aside extends ElementType = "div",
    Cards extends ElementType = "div",
> {
    /** Props for the `hero` slot, the row with the greeting and the aside. */
    hero?: SlotPropsValue<OverviewLayoutOwnerState, Hero>;
    /** Props for the `heading` slot, which holds the label, the title, and the summary. */
    heading?: SlotPropsValue<OverviewLayoutOwnerState, Heading>;
    /** Props for the `label` slot, the mono line above the greeting with the back link and the eyebrow. */
    label?: SlotPropsValue<OverviewLayoutOwnerState, Label>;
    /** Props for the back link, e.g. a different `startIcon`. */
    back?: Partial<Omit<ComponentPropsWithRef<Back>, "children" | "href" | "render" | "className" | "onClick">> & {
        className?: string;
        onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
    };
    /** Props for the `title` slot. */
    title?: SlotPropsValue<OverviewLayoutOwnerState, Title>;
    /** Props for the `summary` slot. */
    summary?: SlotPropsValue<OverviewLayoutOwnerState, Summary>;
    /** Props for the `aside` slot. */
    aside?: SlotPropsValue<OverviewLayoutOwnerState, Aside>;
    /** Props for the `cards` slot, the grid of cards. */
    cards?: SlotPropsValue<OverviewLayoutOwnerState, Cards>;
}

export interface OverviewLayoutProps<
    Hero extends ElementType = "header",
    Heading extends ElementType = "div",
    Label extends ElementType = "div",
    Back extends OverviewLayoutBackElement = JSXElementConstructor<LinkProps>,
    Title extends OverviewLayoutTitleElement = "h1",
    Summary extends ElementType = "p",
    Aside extends ElementType = "div",
    Cards extends ElementType = "div",
> extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children" | "title"> {
    /** The greeting, e.g. "Good morning, Max". */
    title: ReactNode;
    /** A mono label above the greeting, e.g. the app name. */
    eyebrow?: ReactNode;
    /** A back link before the eyebrow, for an overview below another page, e.g. the overview of one site among several. */
    back?: OverviewLayoutBack;
    /** One sentence on what happened since the last visit, with links to it. Warnings belong in their own card, not here. */
    summary?: ReactNode;
    /** Shown at the end of the greeting, e.g. a clock with the date; hidden in narrow layouts. */
    aside?: ReactNode;
    /** The cards, at most six; each leads on to its full view. Two columns, one in narrow layouts. */
    children?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: OverviewLayoutSlots<Hero, Heading, Label, Back, Title, Summary, Aside, Cards>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: OverviewLayoutSlotProps<Hero, Heading, Label, Back, Title, Summary, Aside, Cards>;
}

const labelSeparator = "·";

/**
 * The layout of an overview page, the entry point of an app: a greeting with a summary of what happened, then cards that lead on.
 */
export const OverviewLayout: <
    Hero extends ElementType = "header",
    Heading extends ElementType = "div",
    Label extends ElementType = "div",
    Back extends OverviewLayoutBackElement = JSXElementConstructor<LinkProps>,
    Title extends OverviewLayoutTitleElement = "h1",
    Summary extends ElementType = "p",
    Aside extends ElementType = "div",
    Cards extends ElementType = "div",
>(
    props: OverviewLayoutProps<Hero, Heading, Label, Back, Title, Summary, Aside, Cards> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function OverviewLayout<
    Hero extends ElementType = "header",
    Heading extends ElementType = "div",
    Label extends ElementType = "div",
    Back extends OverviewLayoutBackElement = JSXElementConstructor<LinkProps>,
    Title extends OverviewLayoutTitleElement = "h1",
    Summary extends ElementType = "p",
    Aside extends ElementType = "div",
    Cards extends ElementType = "div",
>(
    {
        title,
        eyebrow,
        back,
        summary,
        aside,
        children,
        className,
        slots,
        slotProps,
        ...restProps
    }: OverviewLayoutProps<Hero, Heading, Label, Back, Title, Summary, Aside, Cards>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const ownerState: OverviewLayoutOwnerState = { aside: aside != null };

    const HeroSlot: ElementType = slots?.hero ?? "header";
    const HeadingSlot: ElementType = slots?.heading ?? "div";
    const LabelSlot: ElementType = slots?.label ?? "div";
    const BackSlot: ElementType = slots?.back ?? Link;
    const TitleSlot: ElementType = slots?.title ?? "h1";
    const SummarySlot: ElementType = slots?.summary ?? "p";
    const AsideSlot: ElementType = slots?.aside ?? "div";
    const CardsSlot: ElementType = slots?.cards ?? "div";

    const heroProps = resolveSlotProps<OverviewLayoutOwnerState, Hero, "header">({
        ownProps: { className: styles.hero },
        slotProps: slotProps?.hero,
        ownerState,
    });
    const headingProps = resolveSlotProps<OverviewLayoutOwnerState, Heading, "div">({
        ownProps: { className: styles.heading },
        slotProps: slotProps?.heading,
        ownerState,
    });
    const labelProps = resolveSlotProps<OverviewLayoutOwnerState, Label, "div">({
        ownProps: { className: styles.label },
        slotProps: slotProps?.label,
        ownerState,
    });
    const titleProps = resolveSlotProps<OverviewLayoutOwnerState, Title, "h1">({
        ownProps: { className: styles.title },
        slotProps: slotProps?.title,
        ownerState,
    });
    const summaryProps = resolveSlotProps<OverviewLayoutOwnerState, Summary, "p">({
        ownProps: { className: styles.summary },
        slotProps: slotProps?.summary,
        ownerState,
    });
    const asideProps = resolveSlotProps<OverviewLayoutOwnerState, Aside, "div">({
        ownProps: { className: styles.aside },
        slotProps: slotProps?.aside,
        ownerState,
    });
    const cardsProps = resolveSlotProps<OverviewLayoutOwnerState, Cards, "div">({
        ownProps: { className: styles.cards },
        slotProps: slotProps?.cards,
        ownerState,
    });

    return (
        <div {...restProps} ref={ref} data-aside={ownerState.aside ? "" : undefined} className={clsx(styles.root, className)}>
            <HeroSlot {...heroProps}>
                <HeadingSlot {...headingProps}>
                    {(back != null || eyebrow != null) && (
                        <LabelSlot {...labelProps}>
                            {back != null && (
                                <BackSlot
                                    startIcon={<Icon name="arrow-left" />}
                                    {...slotProps?.back}
                                    className={clsx(styles.back, slotProps?.back?.className)}
                                    href={back.href}
                                    render={back.render}
                                    onClick={(event: MouseEvent<HTMLAnchorElement>) => {
                                        slotProps?.back?.onClick?.(event);
                                        if (back.onClick != null) {
                                            event.preventDefault();
                                            back.onClick();
                                        }
                                    }}
                                >
                                    {back.label}
                                </BackSlot>
                            )}
                            {back != null && eyebrow != null && <span aria-hidden>{labelSeparator}</span>}
                            {eyebrow}
                        </LabelSlot>
                    )}
                    <TitleSlot {...titleProps}>{title}</TitleSlot>
                    {summary != null && <SummarySlot {...summaryProps}>{summary}</SummarySlot>}
                </HeadingSlot>
                {aside != null && <AsideSlot {...asideProps}>{aside}</AsideSlot>}
            </HeroSlot>
            <CardsSlot {...cardsProps}>{children}</CardsSlot>
        </div>
    );
});
