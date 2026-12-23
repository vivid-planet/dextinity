import type { AiModeToolsetOptions } from "@dextinity/cms-admin";
import { act, fireEvent, render, screen } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { IntlProvider } from "react-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { EditWelcomeEmailPage } from "./EditWelcomeEmailPage";

const scope = { domain: "main", language: "en" };

const { aiModeToolset, saveWelcomeEmail } = vi.hoisted(() => ({
    aiModeToolset: { current: null as AiModeToolsetOptions | null },
    saveWelcomeEmail: vi.fn(),
}));

vi.mock("@dextinity/cms-admin", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@dextinity/cms-admin")>()),
    useAiModeToolset: (toolset: AiModeToolsetOptions | null) => {
        aiModeToolset.current = toolset;
    },
    useContentScope: () => ({ scope }),
    useContentScopeConfig: () => undefined,
    useSiteConfig: () => ({ blockPreviewBaseUrl: "" }),
    useBlockContext: () => ({}),
    useBlocksConfig: () => ({}),
    useSaveConflictQuery: () => ({ checkForConflicts: async () => false, dialogs: null }),
    BlockPreviewWithTabs: () => null,
    ContentScopeIndicator: () => null,
}));

vi.mock("@dextinity/admin", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@dextinity/admin")>()),
    Stack: ({ children }: PropsWithChildren) => <>{children}</>,
    StackToolbar: ({ children }: PropsWithChildren) => <>{children}</>,
    MainContent: ({ children }: PropsWithChildren) => <>{children}</>,
    useCurrentRouteMatch: () => undefined,
    useSnackbarApi: () => ({ showSnackbar: vi.fn() }),
    SaveButton: ({ disabled, onClick }: { disabled: boolean; onClick: () => void }) => (
        <button disabled={disabled} onClick={onClick}>
            Save
        </button>
    ),
}));

const savedContent = { blocks: [{ key: "divider", visible: true, type: "divider", props: {} }] };

// Stable across renders, as Apollo's result is, because the page loads its state whenever the data changes.
const welcomeEmailQueryResult = {
    data: { welcomeEmail: { id: "welcome-email-id", content: savedContent, scope, updatedAt: "2026-01-01T00:00:00.000Z" } },
    refetch: vi.fn(),
    loading: false,
};

vi.mock("@apollo/client/react", () => ({
    useQuery: () => welcomeEmailQueryResult,
    useMutation: () => [saveWelcomeEmail, { loading: false, error: undefined }],
}));

const callTool = (name: string, args: Record<string, unknown> = {}) => {
    const tool = aiModeToolset.current?.tools?.find((candidate) => candidate.name === name);
    if (!tool) {
        throw new Error(`No tool "${name}"`);
    }
    return tool.handler(args, { clearTextSelection: vi.fn(), waitForOpenedPage: vi.fn() });
};

const renderEditWelcomeEmailPage = () =>
    render(
        <IntlProvider locale="en">
            <EditWelcomeEmailPage />
        </IntlProvider>,
    );

describe("EditWelcomeEmailPage", () => {
    beforeEach(() => {
        saveWelcomeEmail.mockClear();
    });

    it("reports the email's blocks with the routes the edit tool takes", () => {
        renderEditWelcomeEmailPage();

        expect(aiModeToolset.current?.context).toEqual({ hasChanges: false });
        expect(callTool("get_welcome_email_state")).toMatchObject({
            hasChanges: false,
            content: { blocks: [{ key: "divider", type: "divider", route: "content/divider" }] },
        });
    });

    it("marks the tool's edits as unsaved changes, which the user saves", async () => {
        renderEditWelcomeEmailPage();

        await act(async () => {
            await callTool("edit_welcome_email_blocks", { operations: [{ operation: "hide", route: "content/divider" }] });
        });

        expect(aiModeToolset.current?.context).toEqual({ hasChanges: true });

        await act(async () => {
            fireEvent.click(screen.getByRole("button", { name: "Save" }));
        });

        expect(saveWelcomeEmail).toHaveBeenCalledWith({
            variables: { input: { content: { blocks: [{ key: "divider", visible: false, type: "divider", props: {} }] } }, scope },
        });
    });
});
