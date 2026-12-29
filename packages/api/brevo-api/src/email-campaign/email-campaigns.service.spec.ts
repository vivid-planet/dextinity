import { describe, expect, it, vi } from "vitest";

import type { EmailCampaignScopeInterface } from "../types.js";
import { EmailCampaignsService } from "./email-campaigns.service.js";
import type { EmailCampaignInterface } from "./entities/email-campaign-entity.factory.js";
import { INTERRUPTED_SEND_TIMEOUT_MS } from "./scheduled-sending-state.js";
import { SendingState } from "./sending-state.enum.js";

class BrevoEmailCampaign {}

vi.mock("@dextinity/cms-api", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@dextinity/cms-api")>()),
    resolveEntityClass: () => BrevoEmailCampaign,
}));

const scope = {} as EmailCampaignScopeInterface;

function createCampaign({ scheduledAt }: { scheduledAt: Date }): EmailCampaignInterface {
    return { id: "campaign-1", sendingState: SendingState.SCHEDULED, scheduledAt } as EmailCampaignInterface;
}

function createService() {
    const entityManager = { flush: vi.fn(), nativeUpdate: vi.fn(), refresh: vi.fn() };
    const service = new EmailCampaignsService({} as never, {} as never, {} as never, entityManager as never, {} as never, {} as never);
    return { service, entityManager };
}

describe("EmailCampaignsService", () => {
    describe("loadEmailCampaignSendingStatesForEmailCampaigns", () => {
        it("stores a changed sending state without a flush, which would log it in the action log", async () => {
            const { service, entityManager } = createService();
            const campaign = createCampaign({ scheduledAt: new Date(Date.now() - INTERRUPTED_SEND_TIMEOUT_MS - 1000) });

            await service.loadEmailCampaignSendingStatesForEmailCampaigns([campaign], scope);

            expect(entityManager.nativeUpdate).toHaveBeenCalledWith(
                BrevoEmailCampaign,
                { id: "campaign-1", sendingState: SendingState.SCHEDULED },
                { sendingState: SendingState.FAILED },
            );
            expect(entityManager.refresh).toHaveBeenCalledWith(campaign);
            expect(entityManager.flush).not.toHaveBeenCalled();
        });

        it("stores nothing when the sending state is unchanged", async () => {
            const { service, entityManager } = createService();
            const campaign = createCampaign({ scheduledAt: new Date(Date.now() - 1000) });

            await service.loadEmailCampaignSendingStatesForEmailCampaigns([campaign], scope);

            expect(entityManager.nativeUpdate).not.toHaveBeenCalled();
            expect(entityManager.flush).not.toHaveBeenCalled();
        });
    });
});
