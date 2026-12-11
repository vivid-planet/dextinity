import { Avatar } from "../../../../components/avatar/Avatar";
import { Icon } from "../../../../components/icon/Icon";
import { KeyboardShortcutList } from "../../../../components/keyboardShortcutList/KeyboardShortcutList";
import { KeyValueList } from "../../../../components/keyValueList/KeyValueList";
import { Link } from "../../../../components/link/Link";
import { PageHeader } from "../../../../components/pageHeader/PageHeader";
import { Panel } from "../../../../components/panel/Panel";
import { RadioGroup } from "../../../../components/radioGroup/RadioGroup";
import { Select } from "../../../../components/select/Select";
import { Tabs } from "../../../../components/tabs/Tabs";
import { PageTypeShell } from "../../../pageTypes/PageTypeShell";
import { usePrototypeNavigation } from "../../../pageTypes/prototypeNavigation";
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
} from "../../../pageTypes/userSettings";
import { UserRoleChips } from "../users/CmsUsers";
import { useCmsUsers } from "../users/CmsUsersContext";
import { currentUserId } from "../users/usersData";
import styles from "./account.module.scss";
import { openSourceLicenses } from "./accountData";
import { McpConnections } from "./McpConnections";

export const accountSections = [
    { value: "profile", label: "Profile" },
    { value: "preferences", label: "Preferences" },
    { value: "connections", label: "Connections" },
    { value: "shortcuts", label: "Keyboard shortcuts" },
    { value: "about", label: "About" },
] as const;

export type AccountSection = (typeof accountSections)[number]["value"];

const appearanceDescriptions: Record<string, string> = {
    light: "Bright surfaces for daylight.",
    dark: "Easy on the eyes in dim light.",
    "high-contrast": "Strong lines and text.",
    system: "Follows your device: dark at night.",
};

const densityDescriptions: Record<string, string> = {
    comfortable: "More room, larger targets for touch.",
    standard: "Balanced for most work.",
    compact: "More rows on the screen.",
};

function Profile() {
    const { users, impersonatedUser } = useCmsUsers();
    const user = impersonatedUser ?? users.find((candidate) => candidate.id === currentUserId) ?? users[0];
    return (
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
    );
}

function Preferences() {
    const appearance = colorSchemeSetting.useValue();
    const density = densitySetting.useValue();
    const language = interfaceLanguageSetting.useValue();
    return (
        <div className={styles.sections}>
            <Panel title="Appearance" description="Applies right away, also in the user menu.">
                <RadioGroup
                    name="appearance"
                    variant="card"
                    orientation="horizontal"
                    value={appearance}
                    onChange={(value) => colorSchemeSetting.storeForFrame(value)}
                    options={appearanceOptions.map((option) => ({
                        value: option.value,
                        label: (
                            <span className={styles.optionLabel}>
                                <Icon name={option.icon} /> {option.label}
                            </span>
                        ),
                        description: appearanceDescriptions[option.value],
                    }))}
                />
            </Panel>
            <Panel title="Density" description="How much fits on the screen.">
                <RadioGroup
                    name="density"
                    variant="card"
                    orientation="horizontal"
                    value={density}
                    onChange={(value) => densitySetting.storeForFrame(value)}
                    options={densityOptions.map((option) => ({
                        value: option.value,
                        label: (
                            <span className={styles.optionLabel}>
                                <Icon name={option.icon} /> {option.label}
                            </span>
                        ),
                        description: densityDescriptions[option.value],
                    }))}
                />
            </Panel>
            <Panel title="Language" description="The language of the CMS itself. The language of the content is set by the scope.">
                <div className={styles.narrow}>
                    <Select
                        name="interface-language"
                        aria-label="Language of the CMS"
                        value={language}
                        onChange={(value) => interfaceLanguageSetting.store(value)}
                        options={interfaceLanguageSetting.options.map((option) => ({ value: option.value, label: option.title }))}
                    />
                </div>
            </Panel>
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
    preferences: Preferences,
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
