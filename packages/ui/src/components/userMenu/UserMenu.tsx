import { clsx } from "clsx";
import { forwardRef, type HTMLAttributes, type ReactNode, useId } from "react";

import { Avatar } from "../avatar/Avatar";
import { Icon } from "../icon/Icon";
import { Menu, type MenuPlacement } from "../menu/Menu";
import { MenuItem } from "../menu/MenuItem";
import { MenuSeparator } from "../menu/MenuSeparator";
import styles from "./UserMenu.module.scss";

export interface UserMenuLabels {
    /** Accessible name of the avatar button, followed by the person's name. */
    trigger: string;
    /** The logout item. */
    logout: string;
    /** Above the signed-in person while they impersonate someone. */
    loggedInAs: string;
    /** Above the impersonated person, and before their name in the accessible name of the avatar button. */
    impersonating: string;
    /** The item that ends the impersonation. */
    stopImpersonation: string;
}

export interface UserMenuImpersonatedUser {
    /** The person's name, shown in the menu and as initials on the avatar. */
    name: string;
    /** The person's role or e-mail address, shown below the name. */
    role?: string;
    /** URL of the person's picture; without it, the avatar shows the initials. */
    avatarSrc?: string;
}

const defaultLabels: UserMenuLabels = {
    trigger: "Account",
    logout: "Log out",
    loggedInAs: "Logged in as",
    impersonating: "Impersonating",
    stopImpersonation: "Stop impersonation",
};

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type UserMenuOwnerState = {
    placement: MenuPlacement;
    impersonating: boolean;
};

export interface UserMenuProps extends Omit<HTMLAttributes<HTMLButtonElement>, "className" | "children"> {
    /** The signed-in person's name, shown in the menu header and, unless they impersonate someone, as initials on the avatar. */
    name: string;
    /** The person's role or e-mail address, shown below the name. */
    role?: string;
    /** URL of the person's picture; without it, the avatar shows the initials. */
    avatarSrc?: string;
    /** The person the signed-in person currently acts as. The avatar button shows this person with a badge, and the menu shows both. */
    impersonatedUser?: UserMenuImpersonatedUser;
    /** Shows the item that ends the impersonation below the impersonated person. */
    onStopImpersonation?: () => void;
    /** Whether the menu is open. */
    open: boolean;
    /** Called when the menu opens or closes. */
    onOpenChange: (open: boolean) => void;
    /** Shows the logout item at the end. */
    onLogout?: () => void;
    /**
     * The preferred position of the menu next to the trigger. The menu flips when there isn't enough room.
     *
     * @defaultValue `"bottom-end"`
     */
    placement?: MenuPlacement;
    /** The built-in texts. */
    labels?: Partial<UserMenuLabels>;
    /** The user settings, e.g. theme, density, and interface language as `MenuRadioGroup`s, or a link to the keyboard shortcuts. */
    children?: ReactNode;
    /** A quiet line below the logout, e.g. the app's version with a link to "About". */
    footer?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
}

/**
 * The menu at the person's avatar in the top bar: who is signed in, whom they impersonate, the user settings, and logout. It is for quick
 * access; keep it short with submenus for the settings, and link to the person's account page for everything that needs explaining or
 * managing.
 */
export const UserMenu = forwardRef<HTMLButtonElement, UserMenuProps>(function UserMenu(
    {
        name,
        role,
        avatarSrc,
        impersonatedUser,
        onStopImpersonation,
        open,
        onOpenChange,
        children,
        onLogout,
        footer,
        placement = "bottom-end",
        labels: labelsProp,
        className,
        ...restProps
    },
    ref,
) {
    const labels = { ...defaultLabels, ...labelsProp };
    const ownerState: UserMenuOwnerState = { placement, impersonating: impersonatedUser != null };
    const impersonationLabelId = useId();
    const impersonatedNameId = useId();
    const accountName = `${labels.trigger}: ${name}`;
    const shownUser = impersonatedUser ?? { name, avatarSrc };

    return (
        <Menu
            open={open}
            onOpenChange={onOpenChange}
            placement={ownerState.placement}
            className={styles.popup}
            trigger={
                <button
                    type="button"
                    aria-label={impersonatedUser == null ? accountName : `${accountName}, ${labels.impersonating}: ${impersonatedUser.name}`}
                    {...restProps}
                    ref={ref}
                    data-placement={ownerState.placement}
                    data-impersonating={ownerState.impersonating ? "" : undefined}
                    className={clsx(styles.root, className)}
                >
                    <Avatar name={shownUser.name} src={shownUser.avatarSrc} className={styles.avatar} />
                    {ownerState.impersonating && (
                        <span className={styles.impersonationBadge}>
                            <Icon name="impersonate" />
                        </span>
                    )}
                </button>
            }
        >
            <div className={styles.header}>
                <Avatar name={name} src={avatarSrc} size="large" />
                <span className={styles.identity}>
                    {ownerState.impersonating && <span className={styles.identityLabel}>{labels.loggedInAs}</span>}
                    <span className={styles.name}>{name}</span>
                    {role != null && <span className={styles.role}>{role}</span>}
                </span>
            </div>
            {impersonatedUser != null && (
                <div role="group" aria-labelledby={`${impersonationLabelId} ${impersonatedNameId}`} className={styles.impersonation}>
                    <div className={styles.impersonatedUser}>
                        <Avatar name={impersonatedUser.name} src={impersonatedUser.avatarSrc} size="large" />
                        <span className={styles.identity}>
                            <span id={impersonationLabelId} className={styles.identityLabel}>
                                {labels.impersonating}
                            </span>
                            <span id={impersonatedNameId} className={styles.name}>
                                {impersonatedUser.name}
                            </span>
                            {impersonatedUser.role != null && <span className={styles.role}>{impersonatedUser.role}</span>}
                        </span>
                    </div>
                    {onStopImpersonation != null && (
                        <MenuItem
                            label={labels.stopImpersonation}
                            icon={<Icon name="reset" />}
                            onClick={onStopImpersonation}
                            className={styles.stopImpersonation}
                        />
                    )}
                </div>
            )}
            {children != null && (
                <>
                    <MenuSeparator />
                    {children}
                </>
            )}
            {onLogout != null && (
                <>
                    <MenuSeparator />
                    <MenuItem label={labels.logout} icon={<Icon name="logout" />} onClick={onLogout} />
                </>
            )}
            {footer != null && <div className={styles.footer}>{footer}</div>}
        </Menu>
    );
});
