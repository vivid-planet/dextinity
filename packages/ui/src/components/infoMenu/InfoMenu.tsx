import { clsx } from "clsx";
import {
    type ComponentPropsWithRef,
    type ElementType,
    type ForwardedRef,
    forwardRef,
    type HTMLAttributes,
    type JSXElementConstructor,
    type ReactNode,
    type RefAttributes,
    useId,
    useRef,
    useState,
} from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { useCopyToClipboard } from "../copyField/useCopyToClipboard";
import { Icon } from "../icon/Icon";
import type { IconName } from "../icon/iconRegistry";
import { IconButton, type IconButtonProps } from "../iconButton/IconButton";
import { Link } from "../link/Link";
import { Popover, type PopoverPlacement, type PopoverProps } from "../popover/Popover";
import { StatusIndicator, type StatusIndicatorStatus } from "../statusIndicator/StatusIndicator";
import { Tabs, type TabsProps } from "../tabs/Tabs";
import styles from "./InfoMenu.module.scss";

type InfoMenuSection = "help" | "whatsNew";

type InfoMenuPopupElement = ElementType<Pick<PopoverProps, "trigger" | "open" | "onOpenChange" | "placement" | "initialFocus" | "children">>;
type InfoMenuTabsElement = ElementType<Pick<TabsProps<InfoMenuSection>, "items" | "value" | "onChange" | "aria-label">>;
type InfoMenuCopyButtonElement = ElementType<Pick<IconButtonProps, "variant" | "color" | "size" | "aria-label">>;
type InfoMenuCopyButtonProps<CopyButtonElement extends InfoMenuCopyButtonElement> = Partial<
    Omit<ComponentPropsWithRef<CopyButtonElement>, "children" | "aria-label" | "onClick" | "className">
> & { className?: string };

export type InfoMenuStatusColor = "success" | "warning" | "error";

export type InfoMenuReleaseChangeType = "new" | "improved" | "fix";

/** Someone to contact for help, e.g. the agency that runs the app or the product's support. */
export interface InfoMenuContact {
    /** What the contact is for, shown above the name, e.g. "Your partner" or "Product support". */
    label: string;
    /** The name of the company or team, e.g. "Pixelwerk GmbH". */
    name: string;
    /** The e-mail address, shown as a link that writes an e-mail and with a copy button. */
    email?: string;
    /** The phone number, shown as a link that calls it and with a copy button. */
    phone?: string;
    /** When the contact can be reached, e.g. "Mon–Fri, 8 am – 5 pm". */
    hours?: string;
    /** The state of the contact's systems, e.g. "All systems operational", shown below the name. */
    status?: {
        /** The text of the status. */
        label: string;
        /**
         * Sets the color of the status's dot: `success` when everything works, `warning` and `error` when the systems are impaired or
         * down.
         *
         * @defaultValue `"success"`
         */
        color?: InfoMenuStatusColor;
    };
}

/** One change of a release. */
export interface InfoMenuReleaseChange {
    /** The kind of change; the changes are grouped by it, in the order new, improved, fixed. */
    type: InfoMenuReleaseChangeType;
    /** What changed, in one sentence from the user's view, e.g. "Crop images directly in the image block." */
    text: string;
}

/** The latest release of the app, shown under "What's new". */
export interface InfoMenuRelease {
    /** The version number, e.g. "10.17.0". */
    version: string;
    /** When the release came out, formatted for the reader, e.g. "24.11.2026". */
    date?: string;
    /** The changes the users notice, the most important first. */
    changes: ReadonlyArray<InfoMenuReleaseChange>;
    /** The address of all release notes, linked below the changes. */
    href?: string;
}

export interface InfoMenuLabels {
    /** The accessible name and tooltip of the button, and the name of the popup. */
    trigger: string;
    /** The accessible name of the tab list, shown with both help and a release. */
    sections: string;
    /** The tab with the contacts. */
    help: string;
    /** The tab with the latest release, and the eyebrow above its version when the release is shown without tabs. */
    whatsNew: string;
    /** The accessible name and tooltip of the copy button of an e-mail address. */
    copyEmail: string;
    /** The accessible name and tooltip of the copy button of a phone number. */
    copyPhone: string;
    /** The copy button's tooltip and announcement after copying. */
    copied: string;
    /** The link to the documentation. */
    documentation: string;
    /** Shown before the version number, e.g. "Version 10.17.0". */
    version: string;
    /** The heading of the new features. */
    changeNew: string;
    /** The heading of the improvements. */
    changeImproved: string;
    /** The heading of the fixes. */
    changeFix: string;
    /** The link to all release notes. */
    allReleaseNotes: string;
}

const defaultLabels: InfoMenuLabels = {
    trigger: "Help",
    sections: "Help and what's new",
    help: "Help",
    whatsNew: "What's new",
    copyEmail: "Copy e-mail address",
    copyPhone: "Copy phone number",
    copied: "Copied",
    documentation: "Documentation",
    version: "Version",
    changeNew: "New",
    changeImproved: "Improved",
    changeFix: "Fixed",
    allReleaseNotes: "All release notes",
};

const statuses: Record<InfoMenuStatusColor, StatusIndicatorStatus> = {
    success: "published",
    warning: "warning",
    error: "critical",
};

const changeTypes: ReadonlyArray<InfoMenuReleaseChangeType> = ["new", "improved", "fix"];

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type InfoMenuOwnerState = {
    placement: PopoverPlacement;
};

export interface InfoMenuSlots<
    Popup extends InfoMenuPopupElement = JSXElementConstructor<PopoverProps>,
    TabsElement extends InfoMenuTabsElement = JSXElementConstructor<TabsProps<InfoMenuSection>>,
    CopyButtonElement extends InfoMenuCopyButtonElement = JSXElementConstructor<IconButtonProps>,
    CopyStatus extends ElementType = "span",
> {
    /**
     * Element for the `popup` slot.
     *
     * @defaultValue `Popover`
     */
    popup?: Popup;
    /**
     * Element for the `tabs` slot.
     *
     * @defaultValue `Tabs`
     */
    tabs?: TabsElement;
    /**
     * Element for the `copyButton` slot.
     *
     * @defaultValue `IconButton`
     */
    copyButton?: CopyButtonElement;
    /**
     * Element for the `copyStatus` slot.
     *
     * @defaultValue `span`
     */
    copyStatus?: CopyStatus;
}

export interface InfoMenuSlotProps<
    Popup extends InfoMenuPopupElement = JSXElementConstructor<PopoverProps>,
    TabsElement extends InfoMenuTabsElement = JSXElementConstructor<TabsProps<InfoMenuSection>>,
    CopyButtonElement extends InfoMenuCopyButtonElement = JSXElementConstructor<IconButtonProps>,
    CopyStatus extends ElementType = "span",
> {
    /** Props for the popup, the `Popover` that holds the content. */
    popup?: Partial<Omit<ComponentPropsWithRef<Popup>, "trigger" | "open" | "onOpenChange" | "placement" | "children" | "ref" | "className">> & {
        className?: string;
    };
    /** Props for the `Tabs` between help and what's new, shown when there are both. */
    tabs?: Partial<Omit<ComponentPropsWithRef<TabsElement>, "items" | "value" | "onChange" | "className">> & { className?: string };
    /** Props for the copy button of an e-mail address or a phone number, e.g. its `size`. */
    copyButton?: InfoMenuCopyButtonProps<CopyButtonElement>;
    /** Props for the `copyStatus` slot, the visually hidden text announced after copying. */
    copyStatus?: SlotPropsValue<InfoMenuOwnerState, CopyStatus>;
}

export interface InfoMenuProps<
    Popup extends InfoMenuPopupElement = JSXElementConstructor<PopoverProps>,
    TabsElement extends InfoMenuTabsElement = JSXElementConstructor<TabsProps<InfoMenuSection>>,
    CopyButtonElement extends InfoMenuCopyButtonElement = JSXElementConstructor<IconButtonProps>,
    CopyStatus extends ElementType = "span",
> extends Omit<HTMLAttributes<HTMLButtonElement>, "className" | "children" | "color"> {
    /** Whether the popup is open. */
    open: boolean;
    /** Called when the popup opens or closes. */
    onOpenChange: (open: boolean) => void;
    /** Whom to contact for help, e.g. the agency that runs the app and the product's support. */
    contacts?: ReadonlyArray<InfoMenuContact>;
    /** The address of the documentation, linked below the contacts and opened in a new tab. */
    documentationHref?: string;
    /** The latest release; shows the "What's new" tab. */
    release?: InfoMenuRelease;
    /**
     * The preferred position of the popup next to the button. The popup flips when there isn't enough room.
     *
     * @defaultValue `"bottom-end"`
     */
    placement?: PopoverPlacement;
    /** The built-in texts. */
    labels?: Partial<InfoMenuLabels>;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: InfoMenuSlots<Popup, TabsElement, CopyButtonElement, CopyStatus>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: InfoMenuSlotProps<Popup, TabsElement, CopyButtonElement, CopyStatus>;
}

/**
 * The help button in the top bar: whom to contact for help, the documentation, and what's new in the latest release. With only
 * help or only a release, the popup shows it without tabs. Without either, nothing is rendered.
 */
export const InfoMenu: <
    Popup extends InfoMenuPopupElement = JSXElementConstructor<PopoverProps>,
    TabsElement extends InfoMenuTabsElement = JSXElementConstructor<TabsProps<InfoMenuSection>>,
    CopyButtonElement extends InfoMenuCopyButtonElement = JSXElementConstructor<IconButtonProps>,
    CopyStatus extends ElementType = "span",
>(
    props: InfoMenuProps<Popup, TabsElement, CopyButtonElement, CopyStatus> & RefAttributes<HTMLButtonElement>,
) => ReactNode = forwardRef(function InfoMenu<
    Popup extends InfoMenuPopupElement = JSXElementConstructor<PopoverProps>,
    TabsElement extends InfoMenuTabsElement = JSXElementConstructor<TabsProps<InfoMenuSection>>,
    CopyButtonElement extends InfoMenuCopyButtonElement = JSXElementConstructor<IconButtonProps>,
    CopyStatus extends ElementType = "span",
>(
    {
        open,
        onOpenChange,
        contacts = [],
        documentationHref,
        release,
        placement = "bottom-end",
        labels: labelsProp,
        className,
        slots,
        slotProps,
        ...restProps
    }: InfoMenuProps<Popup, TabsElement, CopyButtonElement, CopyStatus>,
    ref: ForwardedRef<HTMLButtonElement>,
) {
    const labels = { ...defaultLabels, ...labelsProp };
    const ownerState: InfoMenuOwnerState = { placement };
    const [section, setSection] = useState<InfoMenuSection>("help");
    const popupRef = useRef<HTMLDivElement>(null);

    const PopupSlot: ElementType = slots?.popup ?? Popover;
    const TabsSlot: ElementType = slots?.tabs ?? Tabs;
    const CopyButtonSlot: ElementType = slots?.copyButton ?? IconButton;
    const CopyStatusSlot: ElementType = slots?.copyStatus ?? "span";

    const copyStatusProps = resolveSlotProps<InfoMenuOwnerState, CopyStatus, "span">({
        ownProps: { className: styles.copyStatus, role: "status" },
        slotProps: slotProps?.copyStatus,
        ownerState,
    });
    const copySlotProps: CopyParts<CopyButtonElement, CopyStatus> = {
        Button: CopyButtonSlot,
        button: slotProps?.copyButton,
        Status: CopyStatusSlot,
        status: copyStatusProps,
    };

    const help =
        contacts.length > 0 || documentationHref != null ? (
            <HelpSection contacts={contacts} documentationHref={documentationHref} labels={labels} copySlotProps={copySlotProps} />
        ) : null;
    const whatsNew = release != null ? <WhatsNewSection release={release} labels={labels} showName={help == null} /> : null;

    if (help == null && whatsNew == null) {
        return null;
    }

    return (
        <PopupSlot
            // Focusing the popup rather than its first link or tab keeps a mouse click from drawing a focus ring on it
            initialFocus={popupRef}
            aria-label={labels.trigger}
            {...slotProps?.popup}
            ref={popupRef}
            open={open}
            onOpenChange={onOpenChange}
            placement={ownerState.placement}
            className={clsx(styles.popup, slotProps?.popup?.className)}
            trigger={
                <IconButton
                    variant="text"
                    color="secondary"
                    aria-label={labels.trigger}
                    {...restProps}
                    ref={ref}
                    data-placement={ownerState.placement}
                    className={clsx(styles.root, className)}
                >
                    <Icon name="help-circle" />
                </IconButton>
            }
        >
            {help != null && whatsNew != null ? (
                <TabsSlot
                    aria-label={labels.sections}
                    {...slotProps?.tabs}
                    value={section}
                    onChange={setSection}
                    items={[
                        { value: "help", label: labels.help, panel: help },
                        { value: "whatsNew", label: labels.whatsNew, panel: whatsNew },
                    ]}
                    className={clsx(styles.tabs, slotProps?.tabs?.className)}
                />
            ) : (
                (help ?? whatsNew)
            )}
        </PopupSlot>
    );
});

interface CopyParts<CopyButtonElement extends InfoMenuCopyButtonElement, CopyStatus extends ElementType> {
    Button: ElementType;
    button: InfoMenuCopyButtonProps<CopyButtonElement> | undefined;
    Status: ElementType;
    status: ReturnType<typeof resolveSlotProps<InfoMenuOwnerState, CopyStatus, "span">>;
}

function phoneHref(phone: string) {
    // "(0)" marks the trunk prefix, which is dropped when dialing with the country code, e.g. "+43 (0)732 123 456"
    return `tel:${phone.replace(/\(0\)/g, "").replace(/[^\d+]/g, "")}`;
}

function HelpSection<CopyButtonElement extends InfoMenuCopyButtonElement, CopyStatus extends ElementType>({
    contacts,
    documentationHref,
    labels,
    copySlotProps,
}: {
    contacts: ReadonlyArray<InfoMenuContact>;
    documentationHref: string | undefined;
    labels: InfoMenuLabels;
    copySlotProps: CopyParts<CopyButtonElement, CopyStatus>;
}) {
    return (
        <div className={styles.section}>
            {contacts.length > 0 && (
                <ul className={styles.contacts}>
                    {contacts.map((contact) => (
                        <li key={`${contact.label}\n${contact.name}`} className={styles.contact}>
                            <div className={styles.contactHeader}>
                                <span className={styles.contactLabel}>{contact.label}</span>
                                <h3 className={styles.contactName}>{contact.name}</h3>
                                {contact.status != null && (
                                    <StatusIndicator
                                        status={statuses[contact.status.color ?? "success"]}
                                        slotProps={{ dot: { className: styles.statusDot } }}
                                        className={styles.status}
                                    >
                                        {contact.status.label}
                                    </StatusIndicator>
                                )}
                            </div>
                            {(contact.email != null || contact.phone != null || contact.hours != null) && (
                                <ul className={styles.channels}>
                                    {contact.email != null && (
                                        <li className={styles.channel}>
                                            <Icon name="mail" className={styles.channelIcon} />
                                            <Link href={`mailto:${contact.email}`} className={styles.channelText}>
                                                {contact.email}
                                            </Link>
                                            <CopyButton
                                                value={contact.email}
                                                label={labels.copyEmail}
                                                copiedLabel={labels.copied}
                                                slotProps={copySlotProps}
                                            />
                                        </li>
                                    )}
                                    {contact.phone != null && (
                                        <li className={styles.channel}>
                                            <Icon name="phone-call" className={styles.channelIcon} />
                                            <Link href={phoneHref(contact.phone)} className={styles.channelText}>
                                                {contact.phone}
                                            </Link>
                                            <CopyButton
                                                value={contact.phone}
                                                label={labels.copyPhone}
                                                copiedLabel={labels.copied}
                                                slotProps={copySlotProps}
                                            />
                                        </li>
                                    )}
                                    {contact.hours != null && (
                                        <li className={clsx(styles.channel, styles.hours)}>
                                            <Icon name="clock" className={styles.channelIcon} />
                                            <span className={styles.channelText}>{contact.hours}</span>
                                        </li>
                                    )}
                                </ul>
                            )}
                        </li>
                    ))}
                </ul>
            )}
            {documentationHref != null && <FooterLink href={documentationHref} icon="book" label={labels.documentation} />}
        </div>
    );
}

function WhatsNewSection({ release, labels, showName }: { release: InfoMenuRelease; labels: InfoMenuLabels; showName: boolean }) {
    const headingId = useId();
    const changeLabels: Record<InfoMenuReleaseChangeType, string> = {
        new: labels.changeNew,
        improved: labels.changeImproved,
        fix: labels.changeFix,
    };
    return (
        <div className={styles.section}>
            <div className={styles.release}>
                <div className={styles.releaseHeader}>
                    {showName && <span className={styles.releaseName}>{labels.whatsNew}</span>}
                    <div className={styles.releaseTitleRow}>
                        <h2 className={styles.releaseTitle}>{`${labels.version} ${release.version}`}</h2>
                        {release.date != null && <span className={styles.releaseDate}>{release.date}</span>}
                    </div>
                </div>
                {changeTypes.map((type) => {
                    const changes = release.changes.filter((change) => change.type === type);
                    if (changes.length === 0) {
                        return null;
                    }
                    return (
                        <section key={type} aria-labelledby={`${headingId}-${type}`} data-type={type} className={styles.changeGroup}>
                            <h3 id={`${headingId}-${type}`} className={styles.changeGroupTitle}>
                                {changeLabels[type]}
                            </h3>
                            <ul className={styles.changes}>
                                {changes.map((change) => (
                                    <li key={change.text} className={styles.change}>
                                        {change.text}
                                    </li>
                                ))}
                            </ul>
                        </section>
                    );
                })}
            </div>
            {release.href != null && <FooterLink href={release.href} icon="news" label={labels.allReleaseNotes} />}
        </div>
    );
}

function FooterLink({ href, icon, label }: { href: string; icon: IconName; label: string }) {
    return (
        <div className={styles.footer}>
            <Link
                href={href}
                color="accent"
                external
                startIcon={<Icon name={icon} />}
                slotProps={{ startIcon: { className: styles.footerIcon } }}
                className={styles.footerLink}
            >
                <span className={styles.footerText}>{label}</span>
            </Link>
        </div>
    );
}

function CopyButton<CopyButtonElement extends InfoMenuCopyButtonElement, CopyStatus extends ElementType>({
    value,
    label,
    copiedLabel,
    slotProps,
}: {
    value: string;
    label: string;
    copiedLabel: string;
    slotProps: CopyParts<CopyButtonElement, CopyStatus>;
}) {
    const { copied, copy } = useCopyToClipboard();
    return (
        <>
            <slotProps.Button
                variant="text"
                color="secondary"
                size="small"
                {...slotProps.button}
                aria-label={copied ? copiedLabel : label}
                data-copied={copied ? "" : undefined}
                onClick={() => void copy(value)}
                className={clsx(styles.copyButton, slotProps.button?.className)}
            >
                <Icon name={copied ? "check" : "copy"} />
            </slotProps.Button>
            <slotProps.Status {...slotProps.status}>{copied ? copiedLabel : null}</slotProps.Status>
        </>
    );
}
