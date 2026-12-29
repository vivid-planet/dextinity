import { clsx } from "clsx";
import { type ElementType, type ForwardedRef, forwardRef, type HTMLAttributes, type ReactNode, type RefAttributes } from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { useSideNavContext } from "../sideNav/sideNavContext";
import styles from "./SideNavHeader.module.scss";

export interface SideNavHeaderLabels {
    /** The text in front of the partner's logo. */
    managedBy: string;
}

const defaultLabels: SideNavHeaderLabels = {
    managedBy: "managed by",
};

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type SideNavHeaderOwnerState = {
    layout: "stacked" | "inline";
    subtitleVariant: "text" | "tag";
    collapsed: boolean;
};

export interface SideNavHeaderSlots<
    Logo extends ElementType,
    LogoMark extends ElementType,
    Title extends ElementType,
    Subtitle extends ElementType,
    Customer extends ElementType,
    CustomerLogo extends ElementType,
    ManagedBy extends ElementType,
> {
    /**
     * Element for the `logo` slot.
     *
     * @defaultValue `span`
     */
    logo?: Logo;
    /**
     * Element for the `logoMark` slot.
     *
     * @defaultValue `span`
     */
    logoMark?: LogoMark;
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
     * Element for the `customer` slot.
     *
     * @defaultValue `div`
     */
    customer?: Customer;
    /**
     * Element for the `customerLogo` slot.
     *
     * @defaultValue `span`
     */
    customerLogo?: CustomerLogo;
    /**
     * Element for the `managedBy` slot.
     *
     * @defaultValue `span`
     */
    managedBy?: ManagedBy;
}

export interface SideNavHeaderSlotProps<
    Logo extends ElementType = "span",
    LogoMark extends ElementType = "span",
    Title extends ElementType = "span",
    Subtitle extends ElementType = "span",
    Customer extends ElementType = "div",
    CustomerLogo extends ElementType = "span",
    ManagedBy extends ElementType = "span",
> {
    /** Props for the `logo` slot. */
    logo?: SlotPropsValue<SideNavHeaderOwnerState, Logo>;
    /** Props for the `logoMark` slot. */
    logoMark?: SlotPropsValue<SideNavHeaderOwnerState, LogoMark>;
    /** Props for the `title` slot. */
    title?: SlotPropsValue<SideNavHeaderOwnerState, Title>;
    /** Props for the `subtitle` slot. */
    subtitle?: SlotPropsValue<SideNavHeaderOwnerState, Subtitle>;
    /** Props for the `customer` slot, the area below the line with the customer's and the partner's logo. */
    customer?: SlotPropsValue<SideNavHeaderOwnerState, Customer>;
    /** Props for the `customerLogo` slot. */
    customerLogo?: SlotPropsValue<SideNavHeaderOwnerState, CustomerLogo>;
    /** Props for the `managedBy` slot, the line with the partner's logo. */
    managedBy?: SlotPropsValue<SideNavHeaderOwnerState, ManagedBy>;
}

export interface SideNavHeaderProps<
    Logo extends ElementType = "span",
    LogoMark extends ElementType = "span",
    Title extends ElementType = "span",
    Subtitle extends ElementType = "span",
    Customer extends ElementType = "div",
    CustomerLogo extends ElementType = "span",
    ManagedBy extends ElementType = "span",
> extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children" | "title"> {
    /** The product logo. In the `inline` layout, the product's sign. */
    logo?: ReactNode;
    /** The product's sign, shown instead of everything else while the navigation is collapsed. */
    logoMark?: ReactNode;
    /** The app name. Leave it out when the logo names the app. */
    title?: string;
    /** A short text below the app name, e.g. tenant and environment: "Example Ltd · Production". */
    subtitle?: string;
    /**
     * `stacked` puts the app name and the short text below the logo; `inline` puts them next to it, for a lower header.
     *
     * @defaultValue `"stacked"`
     */
    layout?: "stacked" | "inline";
    /**
     * `tag` shows the short text as a small tag, so it reads as context rather than as a second title.
     *
     * @defaultValue `"text"`
     */
    subtitleVariant?: "text" | "tag";
    /** The logo of the customer the app runs for, shown below a line. */
    customerLogo?: ReactNode;
    /** The logo of the partner that looks after the app for the customer, shown after `labels.managedBy` below the customer's logo. */
    managedBy?: ReactNode;
    /** The built-in texts. */
    labels?: Partial<SideNavHeaderLabels>;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: SideNavHeaderSlots<Logo, LogoMark, Title, Subtitle, Customer, CustomerLogo, ManagedBy>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: SideNavHeaderSlotProps<Logo, LogoMark, Title, Subtitle, Customer, CustomerLogo, ManagedBy>;
}

/**
 * The top of the `SideNav`: the product logo, optionally with the app name and a short text, or with the logo of the customer the app
 * runs for and of the partner that manages it. While the navigation is collapsed, it shows only the product's sign.
 */
export const SideNavHeader: <
    Logo extends ElementType = "span",
    LogoMark extends ElementType = "span",
    Title extends ElementType = "span",
    Subtitle extends ElementType = "span",
    Customer extends ElementType = "div",
    CustomerLogo extends ElementType = "span",
    ManagedBy extends ElementType = "span",
>(
    props: SideNavHeaderProps<Logo, LogoMark, Title, Subtitle, Customer, CustomerLogo, ManagedBy> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function SideNavHeader<
    Logo extends ElementType = "span",
    LogoMark extends ElementType = "span",
    Title extends ElementType = "span",
    Subtitle extends ElementType = "span",
    Customer extends ElementType = "div",
    CustomerLogo extends ElementType = "span",
    ManagedBy extends ElementType = "span",
>(
    {
        logo,
        logoMark,
        title,
        subtitle,
        layout = "stacked",
        subtitleVariant = "text",
        customerLogo,
        managedBy,
        labels: labelsProp,
        className,
        slots,
        slotProps,
        ...restProps
    }: SideNavHeaderProps<Logo, LogoMark, Title, Subtitle, Customer, CustomerLogo, ManagedBy>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const sideNav = useSideNavContext();
    const labels = { ...defaultLabels, ...labelsProp };
    const ownerState: SideNavHeaderOwnerState = { layout, subtitleVariant, collapsed: sideNav?.collapsed ?? false };

    const LogoSlot: ElementType = slots?.logo ?? "span";
    const LogoMarkSlot: ElementType = slots?.logoMark ?? "span";
    const TitleSlot: ElementType = slots?.title ?? "span";
    const SubtitleSlot: ElementType = slots?.subtitle ?? "span";
    const CustomerSlot: ElementType = slots?.customer ?? "div";
    const CustomerLogoSlot: ElementType = slots?.customerLogo ?? "span";
    const ManagedBySlot: ElementType = slots?.managedBy ?? "span";

    const logoProps = resolveSlotProps<SideNavHeaderOwnerState, Logo, "span">({
        ownProps: { className: styles.logo },
        slotProps: slotProps?.logo,
        ownerState,
    });
    const logoMarkProps = resolveSlotProps<SideNavHeaderOwnerState, LogoMark, "span">({
        ownProps: { className: styles.logoMark },
        slotProps: slotProps?.logoMark,
        ownerState,
    });
    const titleProps = resolveSlotProps<SideNavHeaderOwnerState, Title, "span">({
        ownProps: { className: styles.title },
        slotProps: slotProps?.title,
        ownerState,
    });
    const subtitleProps = resolveSlotProps<SideNavHeaderOwnerState, Subtitle, "span">({
        ownProps: { className: styles.subtitle },
        slotProps: slotProps?.subtitle,
        ownerState,
    });
    const customerProps = resolveSlotProps<SideNavHeaderOwnerState, Customer, "div">({
        ownProps: { className: styles.customer },
        slotProps: slotProps?.customer,
        ownerState,
    });
    const customerLogoProps = resolveSlotProps<SideNavHeaderOwnerState, CustomerLogo, "span">({
        ownProps: { className: styles.customerLogo },
        slotProps: slotProps?.customerLogo,
        ownerState,
    });
    const managedByProps = resolveSlotProps<SideNavHeaderOwnerState, ManagedBy, "span">({
        ownProps: { className: styles.managedBy },
        slotProps: slotProps?.managedBy,
        ownerState,
    });

    return (
        <div
            {...restProps}
            ref={ref}
            data-layout={layout}
            data-subtitlevariant={subtitleVariant}
            data-collapsed={ownerState.collapsed ? "" : undefined}
            className={clsx(styles.root, className)}
        >
            {ownerState.collapsed ? (
                logoMark != null && <LogoMarkSlot {...logoMarkProps}>{logoMark}</LogoMarkSlot>
            ) : (
                <>
                    {logo != null && <LogoSlot {...logoProps}>{logo}</LogoSlot>}
                    {title != null && <TitleSlot {...titleProps}>{title}</TitleSlot>}
                    {subtitle != null && <SubtitleSlot {...subtitleProps}>{subtitle}</SubtitleSlot>}
                    {(customerLogo != null || managedBy != null) && (
                        <CustomerSlot {...customerProps}>
                            {customerLogo != null && <CustomerLogoSlot {...customerLogoProps}>{customerLogo}</CustomerLogoSlot>}
                            {managedBy != null && (
                                <ManagedBySlot {...managedByProps}>
                                    {labels.managedBy}
                                    <span className={styles.partnerLogo}>{managedBy}</span>
                                </ManagedBySlot>
                            )}
                        </CustomerSlot>
                    )}
                </>
            )}
        </div>
    );
});
