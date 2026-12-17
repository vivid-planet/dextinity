import { afterEach, describe, expect, it, vi } from "vitest";

async function loadStorageAfterPageLoad(type: NavigationTimingType) {
    vi.resetModules();
    vi.spyOn(performance, "getEntriesByType").mockReturnValue([{ type } as PerformanceNavigationTiming]);
    return import("./aiModeConversationStorage");
}

describe("aiModeConversationStorage", () => {
    afterEach(() => {
        sessionStorage.clear();
        vi.restoreAllMocks();
    });

    it("keeps the conversation when the page is reloaded", async () => {
        (await loadStorageAfterPageLoad("navigate")).storeConversationId("user-1", "conversation-1");

        const { getStoredConversationId } = await loadStorageAfterPageLoad("reload");

        expect(getStoredConversationId("user-1")).toBe("conversation-1");
    });

    it("forgets the conversation of the tab a new tab was opened from", async () => {
        (await loadStorageAfterPageLoad("navigate")).storeConversationId("user-1", "conversation-1");

        const { getStoredConversationId } = await loadStorageAfterPageLoad("navigate");

        expect(getStoredConversationId("user-1")).toBeUndefined();
    });

    it("keeps a conversation stored after the page loaded", async () => {
        const { getStoredConversationId, storeConversationId } = await loadStorageAfterPageLoad("navigate");
        getStoredConversationId("user-1");

        storeConversationId("user-1", "conversation-1");

        expect(getStoredConversationId("user-1")).toBe("conversation-1");
    });
});
