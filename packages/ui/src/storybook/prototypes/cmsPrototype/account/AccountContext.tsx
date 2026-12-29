import { createContext, type Dispatch, type PropsWithChildren, type SetStateAction, useContext, useState } from "react";

import { initialMcpConnections, initialSessions, type NotificationChannel, notificationEvents } from "./accountData";

export type NotificationDigest = "immediately" | "daily" | "weekly";

interface CmsAccountState {
    /** The channels per event, by the event's id. */
    notificationChoices: Record<string, Record<NotificationChannel, boolean>>;
    setNotificationChoices: Dispatch<SetStateAction<CmsAccountState["notificationChoices"]>>;
    notificationDigest: NotificationDigest;
    setNotificationDigest: (digest: NotificationDigest) => void;
    sessions: typeof initialSessions;
    setSessions: Dispatch<SetStateAction<typeof initialSessions>>;
    mcpConnections: typeof initialMcpConnections;
    setMcpConnections: Dispatch<SetStateAction<typeof initialMcpConnections>>;
}

const CmsAccountContext = createContext<CmsAccountState | null>(null);

/** Keeps what the user changed on their account page while moving between its tabs and the other pages. */
export function CmsAccountProvider({ children }: PropsWithChildren) {
    const [notificationChoices, setNotificationChoices] = useState<CmsAccountState["notificationChoices"]>(() =>
        Object.fromEntries(notificationEvents.map((event) => [event.id, event.defaults])),
    );
    const [notificationDigest, setNotificationDigest] = useState<NotificationDigest>("daily");
    const [sessions, setSessions] = useState(initialSessions);
    const [mcpConnections, setMcpConnections] = useState(initialMcpConnections);
    return (
        <CmsAccountContext.Provider
            value={{
                notificationChoices,
                setNotificationChoices,
                notificationDigest,
                setNotificationDigest,
                sessions,
                setSessions,
                mcpConnections,
                setMcpConnections,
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
