import { useState } from "react";

import { Dialog } from "../../components/dialog/Dialog";
import { Icon } from "../../components/icon/Icon";
import { useKeyboardShortcut } from "../../components/keyboardShortcut/useKeyboardShortcut";
import { KeyboardShortcutList } from "../../components/keyboardShortcutList/KeyboardShortcutList";
import { Link } from "../../components/link/Link";
import { MenuItem } from "../../components/menu/MenuItem";
import { MenuLinkItem } from "../../components/menu/MenuLinkItem";
import { MenuRadioGroup } from "../../components/menu/MenuRadioGroup";
import { MenuRadioItem } from "../../components/menu/MenuRadioItem";
import { MenuSeparator } from "../../components/menu/MenuSeparator";
import { MenuSubmenu } from "../../components/menu/MenuSubmenu";
import { UserMenu } from "../../components/userMenu/UserMenu";
import styles from "./PageTypeShell.module.scss";
import { usePrototypeNavigation } from "./prototypeNavigation";
import { usePrototypeSession } from "./prototypeSession";
import {
    appearanceOptions,
    appVersion,
    colorSchemeSetting,
    densityOptions,
    densitySetting,
    documentationHref,
    identityProvider,
    interfaceLanguageSetting,
    keyboardShortcutGroups,
} from "./userSettings";

type Submenu = "appearance" | "density" | "language";

function storeOption<Value extends string>(options: { value: Value }[], value: string, store: (value: Value) => void) {
    const option = options.find((candidate) => candidate.value === value);
    if (option != null) {
        store(option.value);
    }
}

/** Every shortcut of the app in one dialog, opened from the user menu without leaving the page. */
function KeyboardShortcutsDialog({
    open,
    onOpenChange,
    onShowAll,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onShowAll?: () => void;
}) {
    return (
        <Dialog
            open={open}
            onOpenChange={onOpenChange}
            title="Keyboard shortcuts"
            footer={
                onShowAll != null && (
                    <Link
                        href="#"
                        onClick={(event) => {
                            event.preventDefault();
                            onShowAll();
                        }}
                    >
                        On your account page
                    </Link>
                )
            }
        >
            <div className={styles.shortcutGroups}>
                {keyboardShortcutGroups.map((group) => (
                    <section key={group.label}>
                        <h3 className={styles.shortcutGroupLabel}>{group.label}</h3>
                        <KeyboardShortcutList keyboardShortcuts={group.keyboardShortcuts} />
                    </section>
                ))}
            </div>
        </Dialog>
    );
}

/**
 * The prototypes' user menu: quick access to the account, the look, the app's own entries, and help. The settings are submenus that
 * show their current value, so the menu stays short however many settings and entries an app adds; everything that needs explaining or
 * managing is on the account page.
 */
export function ShellUserMenu() {
    const session = usePrototypeSession();
    const prototype = usePrototypeNavigation();
    const [open, setOpen] = useState(false);
    const [openSubmenu, setOpenSubmenu] = useState<Submenu | null>(null);
    const [shortcutsOpen, setShortcutsOpen] = useState(false);
    const appearance = colorSchemeSetting.useValue();
    const density = densitySetting.useValue();
    const language = interfaceLanguageSetting.useValue();
    // The docs can show several shells on one page, so the shortcut only works in a prototype
    useKeyboardShortcut("?", () => setShortcutsOpen(true), { enabled: prototype != null });
    const accountPageId = prototype != null ? session?.accountPageId : undefined;

    function navigate(pageId: string) {
        setOpen(false);
        prototype?.navigate(pageId);
    }

    function submenuProps(submenu: Submenu) {
        return {
            open: openSubmenu === submenu,
            onOpenChange: (nextOpen: boolean) => setOpenSubmenu(nextOpen ? submenu : null),
        };
    }

    const appearanceOption = appearanceOptions.find((option) => option.value === appearance) ?? appearanceOptions[0];
    const densityOption = densityOptions.find((option) => option.value === density) ?? densityOptions[1];

    return (
        <>
            <UserMenu
                name={session?.userName ?? "Max Mustermann"}
                role={session?.userRole ?? "Editor"}
                open={open}
                onOpenChange={setOpen}
                onLogout={() => setOpen(false)}
                footer={
                    <>
                        <span>Version {appVersion.version}</span>
                        {accountPageId != null && (
                            <>
                                <span aria-hidden="true">·</span>
                                <Link
                                    href={`#${accountPageId}/about`}
                                    onClick={(event) => {
                                        event.preventDefault();
                                        navigate(`${accountPageId}/about`);
                                    }}
                                >
                                    About & licenses
                                </Link>
                            </>
                        )}
                    </>
                }
            >
                {accountPageId != null && <MenuItem label="Your account" icon={<Icon name="user" />} onClick={() => navigate(accountPageId)} />}
                <MenuLinkItem
                    label={`Profile at ${identityProvider.label}`}
                    icon={<Icon name="external-link" />}
                    href={identityProvider.href}
                    target="_blank"
                    rel="noreferrer"
                />
                <MenuSeparator />
                <MenuSubmenu
                    label={`Appearance: ${appearanceOption.label}`}
                    icon={<Icon name={appearanceOption.icon} />}
                    {...submenuProps("appearance")}
                >
                    <MenuRadioGroup value={appearance} onChange={(value) => storeOption(appearanceOptions, value, colorSchemeSetting.storeForFrame)}>
                        {appearanceOptions.map((option) => (
                            <MenuRadioItem
                                key={option.value}
                                closeOnClick={false}
                                value={option.value}
                                label={option.label}
                                icon={<Icon name={option.icon} />}
                            />
                        ))}
                    </MenuRadioGroup>
                </MenuSubmenu>
                <MenuSubmenu label={`Density: ${densityOption.label}`} icon={<Icon name={densityOption.icon} />} {...submenuProps("density")}>
                    <MenuRadioGroup value={density} onChange={(value) => storeOption(densityOptions, value, densitySetting.storeForFrame)}>
                        {densityOptions.map((option) => (
                            <MenuRadioItem
                                key={option.value}
                                closeOnClick={false}
                                value={option.value}
                                label={option.label}
                                icon={<Icon name={option.icon} />}
                            />
                        ))}
                    </MenuRadioGroup>
                </MenuSubmenu>
                <MenuSubmenu
                    label={`Language: ${interfaceLanguageSetting.options.find((option) => option.value === language)?.title ?? ""}`}
                    icon={<Icon name="globe" />}
                    {...submenuProps("language")}
                >
                    <MenuRadioGroup value={language} onChange={(value) => interfaceLanguageSetting.store(value)}>
                        {interfaceLanguageSetting.options.map((option) => (
                            <MenuRadioItem key={option.value} closeOnClick={false} value={option.value} label={option.title} />
                        ))}
                    </MenuRadioGroup>
                </MenuSubmenu>
                {accountPageId != null && session?.userMenuLinks != null && session.userMenuLinks.length > 0 && (
                    <>
                        <MenuSeparator />
                        {session.userMenuLinks.map((link) => (
                            <MenuItem key={link.pageId} label={link.label} icon={<Icon name={link.icon} />} onClick={() => navigate(link.pageId)} />
                        ))}
                    </>
                )}
                <MenuSeparator />
                <MenuItem
                    label="Keyboard shortcuts"
                    icon={<Icon name="keyboard" />}
                    keyboardShortcut="?"
                    onClick={() => {
                        setOpen(false);
                        setShortcutsOpen(true);
                    }}
                />
                <MenuLinkItem label="Documentation" icon={<Icon name="book" />} href={documentationHref} target="_blank" rel="noreferrer" />
            </UserMenu>
            <KeyboardShortcutsDialog
                open={shortcutsOpen}
                onOpenChange={setShortcutsOpen}
                onShowAll={
                    accountPageId != null
                        ? () => {
                              setShortcutsOpen(false);
                              navigate(`${accountPageId}/shortcuts`);
                          }
                        : undefined
                }
            />
        </>
    );
}
