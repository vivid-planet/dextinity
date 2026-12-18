"use client";

import { clsx } from "clsx";
import { forwardRef, type HTMLAttributes, type ReactNode } from "react";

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

export interface SideNavHeaderSlotProps {
    /** Props for the `logo` slot. */
    logo?: SlotPropsValue<SideNavHeaderOwnerState, "span">;
    /** Props for the `logoMark` slot. */
    logoMark?: SlotPropsValue<SideNavHeaderOwnerState, "span">;
    /** Props for the `title` slot. */
    title?: SlotPropsValue<SideNavHeaderOwnerState, "span">;
    /** Props for the `subtitle` slot. */
    subtitle?: SlotPropsValue<SideNavHeaderOwnerState, "span">;
    /** Props for the `customer` slot, the area below the line with the customer's and the partner's logo. */
    customer?: SlotPropsValue<SideNavHeaderOwnerState, "div">;
    /** Props for the `customerLogo` slot. */
    customerLogo?: SlotPropsValue<SideNavHeaderOwnerState, "span">;
    /** Props for the `managedBy` slot, the line with the partner's logo. */
    managedBy?: SlotPropsValue<SideNavHeaderOwnerState, "span">;
}

export interface SideNavHeaderProps extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children" | "title"> {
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
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: SideNavHeaderSlotProps;
}

/**
 * The top of the `SideNav`: the product logo, optionally with the app name and a short text, or with the logo of the customer the app
 * runs for and of the partner that manages it. While the navigation is collapsed, it shows only the product's sign.
 */
export const SideNavHeader = forwardRef<HTMLDivElement, SideNavHeaderProps>(function SideNavHeader(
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
        slotProps,
        ...restProps
    },
    ref,
) {
    const sideNav = useSideNavContext();
    const labels = { ...defaultLabels, ...labelsProp };
    const ownerState: SideNavHeaderOwnerState = { layout, subtitleVariant, collapsed: sideNav?.collapsed ?? false };

    const logoProps = resolveSlotProps<SideNavHeaderOwnerState, "span", "span">({
        ownProps: { className: styles.logo },
        slotProps: slotProps?.logo,
        ownerState,
    });
    const logoMarkProps = resolveSlotProps<SideNavHeaderOwnerState, "span", "span">({
        ownProps: { className: styles.logoMark },
        slotProps: slotProps?.logoMark,
        ownerState,
    });
    const titleProps = resolveSlotProps<SideNavHeaderOwnerState, "span", "span">({
        ownProps: { className: styles.title },
        slotProps: slotProps?.title,
        ownerState,
    });
    const subtitleProps = resolveSlotProps<SideNavHeaderOwnerState, "span", "span">({
        ownProps: { className: styles.subtitle },
        slotProps: slotProps?.subtitle,
        ownerState,
    });
    const customerProps = resolveSlotProps<SideNavHeaderOwnerState, "div", "div">({
        ownProps: { className: styles.customer },
        slotProps: slotProps?.customer,
        ownerState,
    });
    const customerLogoProps = resolveSlotProps<SideNavHeaderOwnerState, "span", "span">({
        ownProps: { className: styles.customerLogo },
        slotProps: slotProps?.customerLogo,
        ownerState,
    });
    const managedByProps = resolveSlotProps<SideNavHeaderOwnerState, "span", "span">({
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
                logoMark != null && <span {...logoMarkProps}>{logoMark}</span>
            ) : (
                <>
                    {logo != null && <span {...logoProps}>{logo}</span>}
                    {title != null && <span {...titleProps}>{title}</span>}
                    {subtitle != null && <span {...subtitleProps}>{subtitle}</span>}
                    {(customerLogo != null || managedBy != null) && (
                        <div {...customerProps}>
                            {customerLogo != null && <span {...customerLogoProps}>{customerLogo}</span>}
                            {managedBy != null && (
                                <span {...managedByProps}>
                                    {labels.managedBy}
                                    <span className={styles.partnerLogo}>{managedBy}</span>
                                </span>
                            )}
                        </div>
                    )}
                </>
            )}
        </div>
    );
});
