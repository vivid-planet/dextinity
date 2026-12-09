import { clsx } from "clsx";
import { forwardRef, type HTMLAttributes, type ReactNode, useRef, useState } from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { useCopyToClipboard } from "../copyField/useCopyToClipboard";
import { Icon } from "../icon/Icon";
import type { IconName } from "../icon/iconRegistry";
import { IconButton, type IconButtonProps } from "../iconButton/IconButton";
import { Link } from "../link/Link";
import { Popover, type PopoverPlacement, type PopoverProps } from "../popover/Popover";
import { Tabs, type TabsProps } from "../tabs/Tabs";
import styles from "./InfoMenu.module.scss";

type InfoMenuSection = "help" | "whatsNew";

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
    /** The state of the contact's systems, e.g. "All systems operational". */
    status?: {
        /** The text of the status. */
        label: string;
        /**
         * Sets the status's icon and its color: `success` when everything works, `warning` and `error` when the systems are impaired
         * or down.
         *
         * @defaultValue `"success"`
         */
        color?: InfoMenuStatusColor;
    };
}

/** One change of a release. */
export interface InfoMenuReleaseChange {
    /** The kind of change, shown as a colored tag before the text. */
    type: InfoMenuReleaseChangeType;
    /** What changed, in one sentence from the user's view, e.g. "Crop images directly in the image block." */
    text: ReactNode;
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
    /** The tab with the latest release, also shown above its version. */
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
    /** The tag of a new feature. */
    changeNew: string;
    /** The tag of an improvement. */
    changeImproved: string;
    /** The tag of a fix. */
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
    changeFix: "Fix",
    allReleaseNotes: "All release notes",
};

const statusIcons: Record<InfoMenuStatusColor, IconName> = {
    success: "check",
    warning: "warning-triangle",
    error: "alert",
};

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type InfoMenuOwnerState = {
    placement: PopoverPlacement;
};

export interface InfoMenuSlotProps {
    /** Props for the popup, the `Popover` that holds the content. */
    popup?: Partial<Omit<PopoverProps, "trigger" | "open" | "onOpenChange" | "placement" | "children">>;
    /** Props for the `Tabs` between help and what's new, shown when there are both. */
    tabs?: Partial<Omit<TabsProps, "items" | "value" | "onChange">>;
    /** Props for the copy button of an e-mail address or a phone number, e.g. its `size`. */
    copyButton?: Partial<Omit<IconButtonProps, "children" | "aria-label" | "onClick">>;
    /** Props for the `copyStatus` slot, the visually hidden text announced after copying. */
    copyStatus?: SlotPropsValue<InfoMenuOwnerState, "span">;
}

export interface InfoMenuProps extends Omit<HTMLAttributes<HTMLButtonElement>, "className" | "children" | "color"> {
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
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: InfoMenuSlotProps;
}

/**
 * The help button in the top bar: whom to contact for help, the documentation, and what's new in the latest release. With only
 * help or only a release, the popup shows it without tabs. Without either, nothing is rendered.
 */
export const InfoMenu = forwardRef<HTMLButtonElement, InfoMenuProps>(function InfoMenu(
    {
        open,
        onOpenChange,
        contacts = [],
        documentationHref,
        release,
        placement = "bottom-end",
        labels: labelsProp,
        className,
        slotProps,
        ...restProps
    },
    ref,
) {
    const labels = { ...defaultLabels, ...labelsProp };
    const ownerState: InfoMenuOwnerState = { placement };
    const [section, setSection] = useState<InfoMenuSection>("help");
    const popupRef = useRef<HTMLDivElement>(null);

    const copyStatusProps = resolveSlotProps<InfoMenuOwnerState, "span", "span">({
        ownProps: { className: styles.copyStatus, role: "status" },
        slotProps: slotProps?.copyStatus,
        ownerState,
    });
    const copySlotProps = { button: slotProps?.copyButton, status: copyStatusProps };

    const help =
        contacts.length > 0 || documentationHref != null ? (
            <HelpSection contacts={contacts} documentationHref={documentationHref} labels={labels} copySlotProps={copySlotProps} />
        ) : null;
    const whatsNew = release != null ? <WhatsNewSection release={release} labels={labels} /> : null;

    if (help == null && whatsNew == null) {
        return null;
    }

    return (
        <Popover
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
                <Tabs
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
        </Popover>
    );
});

interface CopySlotProps {
    button: InfoMenuSlotProps["copyButton"];
    status: HTMLAttributes<HTMLSpanElement>;
}

function phoneHref(phone: string) {
    // "(0)" marks the trunk prefix, which is dropped when dialing with the country code, e.g. "+43 (0)732 123 456"
    return `tel:${phone.replace(/\(0\)/g, "").replace(/[^\d+]/g, "")}`;
}

function HelpSection({
    contacts,
    documentationHref,
    labels,
    copySlotProps,
}: {
    contacts: ReadonlyArray<InfoMenuContact>;
    documentationHref: string | undefined;
    labels: InfoMenuLabels;
    copySlotProps: CopySlotProps;
}) {
    return (
        <div className={styles.section}>
            {contacts.length > 0 && (
                <ul className={styles.contacts}>
                    {contacts.map((contact, index) => (
                        <li key={index} className={styles.contact}>
                            <span className={styles.contactLabel}>{contact.label}</span>
                            <span className={styles.contactName}>{contact.name}</span>
                            <ul className={styles.details}>
                                {contact.email != null && (
                                    <li className={styles.detail}>
                                        <Icon name="mail" className={styles.detailIcon} />
                                        <Link href={`mailto:${contact.email}`} className={styles.detailText}>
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
                                    <li className={styles.detail}>
                                        <Icon name="phone-call" className={styles.detailIcon} />
                                        <Link href={phoneHref(contact.phone)} className={styles.detailText}>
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
                                    <li className={styles.detail}>
                                        <Icon name="clock" className={styles.detailIcon} />
                                        <span className={styles.detailText}>{contact.hours}</span>
                                    </li>
                                )}
                                {contact.status != null && (
                                    <li className={styles.detail}>
                                        <Icon
                                            name={statusIcons[contact.status.color ?? "success"]}
                                            data-color={contact.status.color ?? "success"}
                                            className={clsx(styles.detailIcon, styles.statusIcon)}
                                        />
                                        <span className={styles.detailText}>{contact.status.label}</span>
                                    </li>
                                )}
                            </ul>
                        </li>
                    ))}
                </ul>
            )}
            {documentationHref != null && (
                <div className={styles.footer}>
                    <Link href={documentationHref} color="accent" external>
                        {labels.documentation}
                    </Link>
                </div>
            )}
        </div>
    );
}

function WhatsNewSection({ release, labels }: { release: InfoMenuRelease; labels: InfoMenuLabels }) {
    const changeLabels: Record<InfoMenuReleaseChangeType, string> = {
        new: labels.changeNew,
        improved: labels.changeImproved,
        fix: labels.changeFix,
    };
    return (
        <div className={styles.section}>
            <div className={styles.release}>
                <span className={styles.releaseOverline}>{release.date != null ? `${labels.whatsNew} · ${release.date}` : labels.whatsNew}</span>
                <span className={styles.releaseTitle}>{`${labels.version} ${release.version}`}</span>
                <ul className={styles.changes}>
                    {release.changes.map((change, index) => (
                        <li key={index} className={styles.change}>
                            <span data-type={change.type} className={styles.changeType}>
                                {changeLabels[change.type]}
                            </span>
                            <span className={styles.changeText}>{change.text}</span>
                        </li>
                    ))}
                </ul>
            </div>
            {release.href != null && (
                <div className={styles.footer}>
                    <Link href={release.href} color="accent" external>
                        {labels.allReleaseNotes}
                    </Link>
                </div>
            )}
        </div>
    );
}

function CopyButton({ value, label, copiedLabel, slotProps }: { value: string; label: string; copiedLabel: string; slotProps: CopySlotProps }) {
    const { copied, copy } = useCopyToClipboard();
    return (
        <>
            <IconButton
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
            </IconButton>
            <span {...slotProps.status}>{copied ? copiedLabel : null}</span>
        </>
    );
}
