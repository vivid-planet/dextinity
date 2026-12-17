// Session storage, so that a reload or a navigation keeps the conversation, but a new tab starts with a new chat.
const storageKey = "dextinity.aiMode.conversation";

type StoredConversation = { userId: string; conversationId: string };

function isStoredConversation(value: unknown): value is StoredConversation {
    return (
        typeof value === "object" &&
        value !== null &&
        typeof (value as StoredConversation).userId === "string" &&
        typeof (value as StoredConversation).conversationId === "string"
    );
}

let isPageLoadChecked = false;

// A tab opened from another one, e.g. with `window.open`, starts with a copy of the other tab's session storage. Only a
// reload or a return with the browser's history keeps the conversation, not a new page load.
function forgetConversationOfOpener() {
    if (isPageLoadChecked) {
        return;
    }
    isPageLoadChecked = true;

    const [navigation] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    if (navigation?.type === "navigate") {
        forgetStoredConversation();
    }
}

/** The conversation the chat had open for the user, to open it again when the chat mounts. */
export function getStoredConversationId(userId: string): string | undefined {
    forgetConversationOfOpener();
    try {
        const stored: unknown = JSON.parse(window.sessionStorage.getItem(storageKey) ?? "null");
        // Another user may have been logged in before in the same tab.
        return isStoredConversation(stored) && stored.userId === userId ? stored.conversationId : undefined;
    } catch {
        return undefined;
    }
}

/** `null` while the open conversation isn't stored in the AI Hub, e.g. a new chat before its first answer. */
export function storeConversationId(userId: string, conversationId: string | null): void {
    try {
        if (conversationId === null) {
            window.sessionStorage.removeItem(storageKey);
        } else {
            window.sessionStorage.setItem(storageKey, JSON.stringify({ userId, conversationId } satisfies StoredConversation));
        }
    } catch {
        // Without session storage, e.g. when the browser blocks it, the chat starts with a new conversation every time.
    }
}

export function forgetStoredConversation(): void {
    try {
        window.sessionStorage.removeItem(storageKey);
    } catch {
        // See storeConversationId.
    }
}
