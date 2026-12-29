import { createContext, type Dispatch, type PropsWithChildren, type SetStateAction, useContext, useState } from "react";

import { useCmsAccess } from "../users/CmsAccessContext";
import {
    initialMcpConnections,
    initialSessions,
    type McpConnection,
    type NotificationChannel,
    notificationEvents,
    type SignInSession,
} from "./accountData";

export type NotificationDigest = "immediately" | "daily" | "weekly";

interface AccountSettings {
    /** The channels per event, by the event's id. */
    notificationChoices: Record<string, Record<NotificationChannel, boolean>>;
    notificationDigest: NotificationDigest;
    sessions: SignInSession[];
    mcpConnections: McpConnection[];
}

interface CmsAccountState extends AccountSettings {
    setNotificationChoices: Dispatch<SetStateAction<AccountSettings["notificationChoices"]>>;
    setNotificationDigest: Dispatch<SetStateAction<NotificationDigest>>;
    setSessions: Dispatch<SetStateAction<SignInSession[]>>;
    setMcpConnections: Dispatch<SetStateAction<McpConnection[]>>;
}

const initialSettings: AccountSettings = {
    notificationChoices: Object.fromEntries(notificationEvents.map((event) => [event.id, event.defaults])),
    notificationDigest: "daily",
    sessions: initialSessions,
    mcpConnections: initialMcpConnections,
};

const CmsAccountContext = createContext<CmsAccountState | null>(null);

/**
 * Keeps what the user changed on their account page while moving between its tabs and the other pages. Each user has their own, so that
 * a change made while viewing the CMS as someone doesn't end up in the account of the signed-in user.
 */
export function CmsAccountProvider({ children }: PropsWithChildren) {
    const { user } = useCmsAccess();
    const [settingsByUser, setSettingsByUser] = useState<Record<string, AccountSettings>>({});

    function createSetter<Key extends keyof AccountSettings>(key: Key): Dispatch<SetStateAction<AccountSettings[Key]>> {
        return (action) =>
            setSettingsByUser((current) => {
                const settings = current[user.id] ?? initialSettings;
                return { ...current, [user.id]: { ...settings, [key]: typeof action === "function" ? action(settings[key]) : action } };
            });
    }

    return (
        <CmsAccountContext.Provider
            value={{
                ...(settingsByUser[user.id] ?? initialSettings),
                setNotificationChoices: createSetter("notificationChoices"),
                setNotificationDigest: createSetter("notificationDigest"),
                setSessions: createSetter("sessions"),
                setMcpConnections: createSetter("mcpConnections"),
            }}
        >
            {children}
        </CmsAccountContext.Provider>
    );
}

export function useCmsAccount() {
    const account = useContext(CmsAccountContext);
    if (account == null) {
        throw new Error("useCmsAccount needs a CmsAccountProvider around it.");
    }
    return account;
}
