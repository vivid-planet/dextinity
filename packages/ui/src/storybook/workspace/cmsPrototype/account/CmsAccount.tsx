import { Avatar } from "../../../../components/avatar/Avatar";
import { KeyboardShortcutList } from "../../../../components/keyboardShortcutList/KeyboardShortcutList";
import { KeyValueList } from "../../../../components/keyValueList/KeyValueList";
import { Link } from "../../../../components/link/Link";
import { PageHeader } from "../../../../components/pageHeader/PageHeader";
import { Panel } from "../../../../components/panel/Panel";
import { Tabs } from "../../../../components/tabs/Tabs";
import { PageTypeShell } from "../../../pageTypes/PageTypeShell";
import { usePrototypeNavigation } from "../../../pageTypes/prototypeNavigation";
import { appVersion, documentationHref, identityProvider, keyboardShortcutGroups } from "../../../pageTypes/userSettings";
import { UserRoleChips } from "../users/CmsUsers";
import { useCmsUsers } from "../users/CmsUsersContext";
import { currentUserId } from "../users/usersData";
import styles from "./account.module.scss";
import { AccountActivity } from "./AccountActivity";
import { openSourceLicenses } from "./accountData";
import { AccountNotifications } from "./AccountNotifications";
import { AccountPreferences } from "./AccountPreferences";
import { McpConnections } from "./McpConnections";
import { SignInSessions } from "./SignInSessions";

export const accountSections = [
    { value: "profile", label: "Profile" },
    { value: "preferences", label: "Preferences" },
    { value: "notifications", label: "Notifications" },
    { value: "activity", label: "Activity" },
    { value: "connections", label: "Connections" },
    { value: "shortcuts", label: "Keyboard shortcuts" },
    { value: "about", label: "About" },
] as const;

export type AccountSection = (typeof accountSections)[number]["value"];

function Profile() {
    const { users, impersonatedUser } = useCmsUsers();
    const user = impersonatedUser ?? users.find((candidate) => candidate.id === currentUserId) ?? users[0];
    return (
        <div className={styles.sections}>
            <div className={styles.columns}>
                <Panel
                    title="Profile"
                    description={`Comes from ${identityProvider.label}, where you change it.`}
                    actions={
                        <Link href={identityProvider.href} target="_blank" rel="noreferrer">
                            Edit at {identityProvider.label}
                        </Link>
                    }
                >
                    <div className={styles.profile}>
                        <Avatar name={user.name} size="large" />
                        <KeyValueList
                            className={styles.grow}
                            items={[
                                { key: "Name", value: user.name },
                                { key: "E-mail", value: user.email },
                                { key: "Sign-in", value: user.source === "entra" ? "Single sign-on with Microsoft" : "Password and passkey" },
                                { key: "Last sign-in", value: user.lastSignIn ?? "Never" },
                            ]}
                        />
                    </div>
                </Panel>
                <Panel title="Your roles" description="Set by an administrator. They decide what you can see and change.">
                    <UserRoleChips user={user} />
                </Panel>
            </div>
            <SignInSessions />
        </div>
    );
}

function Shortcuts() {
    return (
        <div className={styles.shortcutColumns}>
            {keyboardShortcutGroups.map((group) => (
                <Panel key={group.label} title={group.label}>
                    <KeyboardShortcutList keyboardShortcuts={group.keyboardShortcuts} />
                </Panel>
            ))}
        </div>
    );
}

function About() {
    return (
        <div className={styles.columns}>
            <Panel title="Dextinity CMS">
                <KeyValueList
                    items={[
                        { key: "Version", value: appVersion.version },
                        { key: "Released", value: appVersion.date },
                        { key: "Run by", value: "Pixelwerk GmbH" },
                        {
                            key: "Help",
                            value: (
                                <Link href={documentationHref} target="_blank" rel="noreferrer">
                                    Documentation
                                </Link>
                            ),
                        },
                    ]}
                />
                <p className={styles.muted}>© 2026 Dextinity. All rights reserved.</p>
            </Panel>
            <Panel title="Open source" description="Dextinity is built on these projects, among others.">
                <KeyValueList items={openSourceLicenses.map((entry) => ({ key: entry.name, value: entry.license }))} />
            </Panel>
        </div>
    );
}

const sectionContent: Record<AccountSection, () => React.JSX.Element> = {
    profile: Profile,
    preferences: AccountPreferences,
    notifications: AccountNotifications,
    activity: AccountActivity,
    connections: McpConnections,
    shortcuts: Shortcuts,
    about: About,
};

/**
 * The user's own page: who they are (from the identity provider), their preferences, their connections, and the app's shortcuts and
 * version. The user menu is the quick way to it; each section has its own address, so the menu can link straight to one.
 */
export function CmsAccount({ section }: { section: AccountSection }) {
    const prototype = usePrototypeNavigation();
    const { users, impersonatedUser } = useCmsUsers();
    const user = impersonatedUser ?? users.find((candidate) => candidate.id === currentUserId) ?? users[0];
    const Content = sectionContent[section];
    return (
        <PageTypeShell currentId="account">
            <div className={styles.page}>
                <PageHeader title="Your account" subtitle={user.email} />
                <Tabs
                    aria-label="Account"
                    value={section}
                    onChange={(value) => prototype?.navigate(value === "profile" ? "account" : `account/${value}`)}
                    items={accountSections.map((item) => ({
                        value: item.value,
                        label: item.label,
                        href: item.value === "profile" ? "#account" : `#account/${item.value}`,
                        panel:
                            item.value === section ? (
                                <div className={styles.tabPanel}>
                                    <Content />
                                </div>
                            ) : undefined,
                    }))}
                />
            </div>
        </PageTypeShell>
    );
}
